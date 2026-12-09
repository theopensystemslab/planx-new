import { formatRawProjectTypes } from "@opensystemslab/planx-core";
import type { PaymentRequest, Team } from "@opensystemslab/planx-core/types";
import { gql } from "graphql-request";

import type { GovNotifyEmailTemplate } from "../../../../lib/notify/index.js";
import {
  getClientForTemplate,
  resolveNotifyTemplate,
  sendEmail,
} from "../../../../lib/notify/index.js";
import type { Template } from "../../../../lib/notify/templates/index.js";
import {
  calculateExpiryDate,
  getServiceLink,
} from "../../../saveAndReturn/service/utils.js";
import { findPaidOrProcessingCheckoutSession } from "../../../stripe/checkout/service.js";

interface SessionDetails {
  email: string;
  flow: {
    slug: string;
    name: string;
    email_template: GovNotifyEmailTemplate;
    team: Team;
  };
}

interface ValidatePaymentRequest {
  query: PaymentRequest & { session: SessionDetails };
}

const sendSinglePaymentEmail = async ({
  template,
  paymentRequestId,
}: {
  template: Template;
  paymentRequestId: string;
}) => {
  try {
    const { session, paymentRequest } = await validatePaymentRequest(
      paymentRequestId,
      template,
    );

    const isSkipped = await isSkippedForPaymentInProgress(
      template,
      paymentRequest.sessionId,
    );
    if (isSkipped) {
      return {
        message: `Skipping "${template}" email: payment request ${paymentRequestId} has a paid or processing payment`,
      };
    }

    const config = getInviteToPayNotifyConfig(session, paymentRequest);
    const recipient = template.includes("-agent")
      ? session.email
      : paymentRequest.payeeEmail;
    const resolvedTemplate = resolveNotifyTemplate(
      template,
      session.flow.email_template,
    );
    return await sendEmail(resolvedTemplate, recipient, config);
  } catch (error) {
    throw Error((error as Error).message);
  }
};

/**
 * "Pay by" and "expired" emails don't apply while a delayed payment (e.g. Bacs) is processing
 * A skipped email is not rescheduled - if the payment fails, the payee is emailed a link to pay again
 */
const PROCESSING_SKIPPED_TEMPLATES: readonly Template[] = [
  "payment-reminder",
  "payment-reminder-agent",
  "payment-expiry",
  "payment-expiry-agent",
  "general-payment-reminder",
  "general-payment-reminder-agent",
  "general-payment-expiry",
  "general-payment-expiry-agent",
];

/**
 * A payment is in progress if Stripe has a completed Checkout Session for this session, which hasn't failed (i.e. pending async payment)
 */
const isSkippedForPaymentInProgress = async (
  template: Template,
  sessionId: string,
): Promise<boolean> => {
  if (!PROCESSING_SKIPPED_TEMPLATES.includes(template)) return false;

  const checkoutSession = await findPaidOrProcessingCheckoutSession(sessionId);
  return Boolean(checkoutSession);
};

const validatePaymentRequest = async (
  paymentRequestId: string,
  template: Template,
): Promise<{ session: SessionDetails; paymentRequest: PaymentRequest }> => {
  try {
    const query = gql`
      query ValidatePaymentRequest($paymentRequestId: uuid!) {
        query: payment_requests_by_pk(id: $paymentRequestId) {
          id
          payeeEmail: payee_email
          payeeName: payee_name
          sessionId: session_id
          sessionPreviewData: session_preview_data
          createdAt: created_at
          applicantName: applicant_name
          paidAt: paid_at
          paymentAmount: payment_amount
          session {
            email
            flow {
              slug
              name
              email_template
              team {
                id
                name
                slug
                domain
                settings: team_settings {
                  boundaryUrl: boundary_url
                  boundaryBBox: boundary_bbox
                  homepage
                  helpEmail: help_email
                  helpPhone: help_phone
                  helpOpeningHours: help_opening_hours
                  emailReplyToId: email_reply_to_id
                  boundaryBBox: boundary_bbox
                }
              }
            }
          }
        }
      }
    `;
    const client = getClientForTemplate(template);
    const headers = { "x-hasura-payment-request-id": paymentRequestId };
    const {
      query: { session, ...paymentRequest },
    } = await client.request<ValidatePaymentRequest>(
      query,
      { paymentRequestId },
      headers,
    );

    if (!paymentRequest)
      throw Error(`Unable to find payment request: ${paymentRequestId}`);
    if (paymentRequest?.paidAt)
      throw Error(`Invalid payment request, already paid`);

    return { session, paymentRequest };
  } catch (error) {
    throw Error(
      `Unable to validate payment request. ${(error as Error).message}`,
    );
  }
};

const getInviteToPayNotifyConfig = (
  session: SessionDetails,
  paymentRequest: PaymentRequest,
) => {
  const flow = session.flow;
  const { settings } = session.flow.team;

  return {
    emailReplyToId: settings.emailReplyToId,
    sanitiseContentFor: ["address", "agentName", "payeeName"],
    personalisation: {
      helpEmail: settings.helpEmail,
      helpPhone: settings.helpPhone,
      helpOpeningHours: settings.helpOpeningHours,
      sessionId: paymentRequest.sessionId,
      paymentRequestId: paymentRequest.id,
      payeeEmail: paymentRequest.payeeEmail,
      payeeName: paymentRequest.payeeName,
      agentName: paymentRequest.applicantName,
      address: (
        paymentRequest.sessionPreviewData?._address as Record<"title", string>
      ).title,
      fee: getFee(paymentRequest),
      projectType:
        formatRawProjectTypes(
          paymentRequest.sessionPreviewData?.[
            "proposal.projectType"
          ] as string[],
        ) || "Project type not submitted",
      serviceName: session.flow.name,
      serviceLink: getServiceLink(flow.team, flow.slug),
      expiryDate: calculateExpiryDate(paymentRequest.createdAt),
      paymentLink: getPaymentLink({
        flow: session.flow,
        team: flow.team,
        paymentRequest,
      }),
    },
  };
};

const getFee = (paymentRequest: PaymentRequest) => {
  const toPounds = (pence: number) => pence / 100;
  const fee = toPounds(paymentRequest.paymentAmount).toLocaleString("en-GB", {
    style: "currency",
    currency: "GBP",
  });
  return fee;
};

interface PaymentLinkArgs {
  flow: {
    slug: string;
  };
  team: {
    domain?: string | null;
    slug: string;
  };
  paymentRequest: {
    id: string;
  };
}

export const getPaymentLink = ({
  flow,
  team,
  paymentRequest,
}: PaymentLinkArgs) => {
  // Use custom domain if available or fall back to PlanX URL
  const serviceURL = team.domain
    ? `https://${team.domain}/${flow.slug}`
    : `${process.env.EDITOR_URL_EXT}/${team.slug}/${flow.slug}`;
  return `${serviceURL}/pay?paymentRequestId=${paymentRequest.id}`;
};

export { sendSinglePaymentEmail };
