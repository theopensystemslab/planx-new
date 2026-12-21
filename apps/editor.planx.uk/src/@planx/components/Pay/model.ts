import { formatPaymentMetadata } from "@opensystemslab/planx-core";
import type {
  GovUKCreatePaymentPayload,
  Passport as IPassport,
  PaymentMetadata,
} from "@opensystemslab/planx-core/types";
import { richText } from "lib/yupExtensions";
import { useStore } from "pages/FlowEditor/lib/store";
import type { Passport } from "types";
import { ApplicationPath } from "types";
import { array, boolean, mixed, object, string } from "yup";

import { type BaseNodeData, parseBaseNodeData } from "../shared";
import type { FieldValidationSchema } from "../shared/Schema/model";

export const PAY_FN = "application.fee.payable" as const;
export const EXTERNAL_PAY_PASSPORT_KEY =
  "application.fee.reference.external" as const;
export const EXTERNAL_PAY_DEFAULT_REFERENCE = "External payment" as const;

export interface Pay extends BaseNodeData {
  title: string;
  bannerTitle?: string;
  description?: string;
  color?: string;
  fn: typeof PAY_FN;
  instructionsTitle?: string;
  instructionsDescription?: string;
  hidePay?: boolean;
  externalPay?: boolean;
  requireExternalReference?: boolean;
  allowInviteToPay?: boolean;
  govPayMetadata: PaymentMetadata[];
}

/**
 * Convert a passport amount in pounds (123.45) to an integer in pence (12345)
 *
 * Rounds rather than truncates, as floating point means some values land just
 * under a whole penny (e.g. 300.15 * 100 = 30014.999...)
 */
export const toPence = (decimal: number) => Math.round(decimal * 100);
export const toDecimal = (pence: number) => pence / 100;

export const formattedPriceWithCurrencySymbol = (
  amount: number,
  currency = "GBP",
) =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency,
  }).format(amount);

export const createPayload = (
  fee: number,
  reference: string,
  metadata: PaymentMetadata[],
  passport: Passport,
): GovUKCreatePaymentPayload => ({
  amount: toPence(fee),
  reference,
  description: "New application",
  return_url: getReturnURL(reference),
  metadata: formatPaymentMetadata({
    metadata,
    userPassport: passport as IPassport,
    paidViaInviteToPay: false,
  }),
});

/**
 * For Save & Return, include sessionId and email as query params so the session can be picked up
 */
const getReturnURL = (sessionId: string): string => {
  const isSaveReturn =
    useStore.getState().path === ApplicationPath.SaveAndReturn;
  if (isSaveReturn) {
    const email = useStore.getState().saveToEmail!;
    const params = new URLSearchParams({ sessionId, email });
    return `${window.location.href.split("?")[0]}?${params}`;
  }
  return window.location.href;
};

export const GOV_UK_PAY_URL = `${import.meta.env.VITE_APP_API_URL}/pay`;

export const REQUIRED_PAYMENT_METADATA = [
  "flow",
  "source",
  "paidViaInviteToPay",
];

/**
 * Keys set by PlanX on Stripe payments, which the API relies on to link a payment back
 * to its session (or for ITP its payment request)
 */
export const RESERVED_PAYMENT_METADATA = [
  "sessionId",
  "origin",
  "paymentRequestId",
];

/**
 * Validation rules for both GovPay and Stripe metadata
 *
 * Rules set out here -
 * GovPay - https://docs.payments.service.gov.uk/reporting/#add-more-information-to-a-payment-39-custom-metadata-39-or-39-reporting-columns-39
 * Stripe - https://docs.stripe.com/metadata
 *
 * @TODO Once migration to Stripe is completed, we can loosen these rules to only validate against Stripe requirements
 */
export const paymentMetadataSchema = array(
  object({
    key: string()
      .required("Key is a required field")
      .max(30, "Key length cannot exceed 30 characters"),
    value: string()
      .required("Value is a required field")
      .test({
        name: "max-length",
        message: "Value length cannot exceed 100 characters",
        test: (value, context) => {
          if (!value) return true;
          // No limit to dynamic passport variable length, this is checked and truncated at runtime
          const type = context.parent.type;
          if (type === "data") return true;
          // Static strings must be 100 characters or less
          return value.length <= 100;
        },
      })
      .test({
        name: "no-brackets",
        message: "Static values cannot contain [ or ] characters",
        test: (value, context) => {
          if (!value) return true;
          const type = context.parent.type;
          if (type !== "static") return true;
          return !/[[\]]/.test(value);
        },
      }),
    type: mixed()
      .oneOf(["data", "static"])
      .required("Type is a required field"),
  }),
)
  .max(15, "A maximum of 15 fields can be set as metadata")
  .test({
    name: "unique-keys",
    message: "Keys must be unique",
    test: (metadata) => {
      if (!metadata) return false;

      const keys = metadata.map((item) => item.key);
      const numKeys = keys?.length;
      const numUniqueKeys = new Set(keys).size;

      return numKeys === numUniqueKeys;
    },
  })
  .test({
    name: "required-keys",
    message: `Keys ${new Intl.ListFormat("en-GB", {
      style: "long",
      type: "conjunction",
    }).format(REQUIRED_PAYMENT_METADATA)} must be present`,
    test: (metadata) => {
      if (!metadata) return false;

      const keys = metadata.map((item) => item.key);
      const allRequiredKeysPresent = REQUIRED_PAYMENT_METADATA.every(
        (requiredKey) => keys.includes(requiredKey),
      );
      return allRequiredKeysPresent;
    },
  })
  .test({
    name: "reserved-keys",
    message: `Keys ${new Intl.ListFormat("en-GB", {
      style: "long",
      type: "conjunction",
    }).format(
      RESERVED_PAYMENT_METADATA,
    )} are reserved by PlanX and cannot be used`,
    test: (metadata) => {
      if (!metadata) return false;

      const keys = metadata.map((item) => item.key);
      return !RESERVED_PAYMENT_METADATA.some((reservedKey) =>
        keys.includes(reservedKey),
      );
    },
  });

export const validationSchema = object({
  title: string().trim().required("Enter a title"),
  bannerTitle: string().trim().required("Enter a banner title"),
  description: richText().required("Enter a description"),
  fn: string().oneOf([PAY_FN]).default(PAY_FN).required(),
  instructionsTitle: string().trim().required("Enter an instructions title"),
  instructionsDescription: richText().required(
    "Enter an instructions description",
  ),
  hidePay: boolean().test({
    name: "notHidePayAndExternalPay",
    message: "Cannot hide the pay buttons when collecting external payments",
    test: (value, { parent }) => !(value && parent.externalPay),
  }),
  externalPay: boolean().test({
    name: "notExternalPayAndITP",
    message: "Cannot collect external payment using invite to pay",
    test: (value, { parent }) => !(value && parent.allowInviteToPay),
  }),
  allowInviteToPay: boolean().test({
    name: "notInviteToPayAndHidePay",
    message: "Cannot both allow invite to pay and hide the pay buttons",
    test: (value, { parent }) => !(value && parent.hidePay),
  }),
  govPayMetadata: paymentMetadataSchema,
});

export type PayMode = "planx" | "external" | "informationOnly";

export const PAY_MODE_OPTIONS: {
  value: PayMode;
  title: string;
  description: string;
}[] = [
  {
    value: "planx",
    title: "Within Plan✕",
    description: "Applicants pay before sending their form",
  },
  {
    value: "external",
    title: "Through your own payment system",
    description:
      "Applicants are sent to your payment page. Manual payment reconciliation applies",
  },
  {
    value: "informationOnly",
    title: "Show fee only",
    description: "Applicants see the fee breakdown but aren't asked to pay",
  },
];

export const getPayMode = ({
  hidePay,
  externalPay,
}: Pick<Pay, "hidePay" | "externalPay">): PayMode => {
  if (hidePay) return "informationOnly";
  if (externalPay) return "external";
  return "planx";
};

export const getDefaultContent = (): Pay => ({
  title: "Pay",
  bannerTitle: "The fee is",
  fn: PAY_FN,
  description: `<p>The fee covers the cost of processing your form.\
    <a href="https://www.gov.uk/guidance/fees-for-planning-applications" target="_self">Find out more about how planning fees are calculated</a> (opens in new tab).</p>`,
  instructionsTitle: "How to pay",
  instructionsDescription: `<p>You can pay online.</p>\
    <p>Your form will be sent after you have paid the fee. \
    Wait until you see a form sent message before closing your browser.</p>`,
  hidePay: false,
  externalPay: false,
  requireExternalReference: false,
  allowInviteToPay: true,
  govPayMetadata: [
    {
      key: "flow",
      value: useStore.getState().flowName,
      type: "static",
    },
    {
      key: "source",
      value: "PlanX",
      type: "static",
    },
    {
      key: "paidViaInviteToPay",
      value: "paidViaInviteToPay",
      type: "data",
    },
  ],
});

export const parsePay = (data?: Record<string, any>): Pay => ({
  ...getDefaultContent(),
  ...parseBaseNodeData(data),
  ...data,
});

export type UserData = string;

export const externalPayPublicValidationSchema = ({
  data,
  required,
}: FieldValidationSchema<Pay>) =>
  string()
    .when([], {
      is: () => required,
      then: string().required("Enter your reference number before continuing"),
      otherwise: string().notRequired(),
    })
    .test({
      name: "acceptable length",
      message:
        "Enter a reference number that is at least three characters long",
      test: (value?: string) => {
        if (!value || value.trim().length < 3) {
          return true;
        }
        return false;
      },
    });

export const publicValidationSchema = (args: FieldValidationSchema<Pay>) =>
  object({
    value: externalPayPublicValidationSchema(args),
  });
