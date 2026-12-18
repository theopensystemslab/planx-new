import type { PublicProps } from "@planx/components/shared/types";
import { makeData } from "@planx/components/shared/utils";
import { logger } from "airbrake";
import DelayedLoadingIndicator from "components/DelayedLoadingIndicator/DelayedLoadingIndicator";
import { usePaymentProvider } from "hooks/usePaymentProvider";
import type { PaymentProvider } from "pages/FlowEditor/components/Settings/Team/Payment/Provider";
import { useStore } from "pages/FlowEditor/lib/store";
import { useEffect, useReducer } from "react";

import {
  EXTERNAL_PAY_DEFAULT_REFERENCE,
  EXTERNAL_PAY_PASSPORT_KEY,
  type Pay,
} from "../model";
import Confirm from "./Confirm";
import { usePaymentFlow } from "./hooks/usePaymentFlow";
import PaymentProcessing from "./PaymentProcessing";
import { Action } from "./types";

export default Component;
export type Props = PublicProps<Pay>;

type ComponentState =
  | { status: "indeterminate"; displayText?: string }
  | { status: "no_payment_found" }
  | { status: "init" }
  | { status: "redirecting"; displayText?: string }
  | { status: "fetching_payment"; displayText?: string }
  | { status: "retry" }
  | { status: "status_unknown" }
  | { status: "success"; displayText?: string }
  | { status: "unsupported_team" }
  | { status: "undefined_fee" }
  | { status: "zero_fee" }
  | { status: "payment_pending"; displayText?: string }
  | { status: "payment_processing" }
  | { status: "payment_cancelled" }
  | { status: "no_payment_method" };

export const PAY_API_ERROR_UNSUPPORTED_TEAM =
  "Online payments are not enabled for";

export const PAY_ERROR_NO_PAYMENT_METHOD = "This fee cannot be paid online";

export const PAY_ERROR_NO_PAYMENT_METHOD_MESSAGE =
  "Contact your local planning authority to arrange payment.";

const reducer = (_state: ComponentState, action: Action): ComponentState => {
  switch (action) {
    case Action.NoFeeFound:
      return { status: "undefined_fee" };
    case Action.NoPaymentFound:
      return { status: "no_payment_found" };
    case Action.IncompletePaymentFound:
      return {
        status: "fetching_payment",
        displayText: "Loading payment information",
      };
    case Action.IncompletePaymentConfirmed:
      return { status: "retry" };
    case Action.PaymentStatusUnknown:
      return { status: "status_unknown" };
    case Action.StartNewPayment:
      return {
        status: "redirecting",
        displayText: "Connecting you to the payment page",
      };
    case Action.StartNewPaymentError:
      return { status: "unsupported_team" };
    case Action.ResumePayment:
      return {
        status: "redirecting",
        displayText: "Reconnecting to the payment page",
      };
    case Action.Success:
      return { status: "success", displayText: "Payment Successful" };
    case Action.ZeroFee:
      return { status: "zero_fee" };
    case Action.PaymentPending:
      return {
        status: "payment_pending",
        displayText: "Confirming your payment",
      };
    case Action.PaymentProcessing:
      return { status: "payment_processing" };
    case Action.PaymentCancelled:
      return { status: "payment_cancelled" };
    case Action.NoPaymentMethod:
      return { status: "no_payment_method" };
  }
};

function Component(props: Props) {
  const { paymentProvider, data, loading } = usePaymentProvider();

  if (loading && !data) return <DelayedLoadingIndicator text="Loading..." />;

  return <PayWithProvider {...props} paymentProvider={paymentProvider} />;
}

function PayWithProvider({
  paymentProvider,
  ...props
}: Props & { paymentProvider?: PaymentProvider }) {
  const [sessionId, passport] = useStore((state) => [
    state.sessionId,
    state.computePassport(),
  ]);

  const fee = props.fn ? Number(passport.data?.[props.fn]) : 0;

  const [state, dispatch] = useReducer(reducer, {
    status: "indeterminate",
    displayText: "Loading...",
  });

  const { actions, hasExistingPayment, existingPaymentStatus } = usePaymentFlow(
    props,
    dispatch,
    fee,
    paymentProvider,
  );

  // Whoever pays, the council cannot take this fee online
  const canInviteToPay =
    state.status !== "unsupported_team" && state.status !== "no_payment_method";

  const showPayOptions =
    props.allowInviteToPay && !props.hidePay && !props.externalPay;

  useEffect(() => {
    // Skip component when fee is negative
    // Log error silently - this was likely a content error that should be addressed
    if (fee < 0) {
      dispatch(Action.NoFeeFound);
      logger.notify(`Negative fee calculated for session ${sessionId}`);
      return;
    }

    // Do not contact payment provider at all if fee is 0, just show UI
    if (fee === 0) {
      dispatch(Action.ZeroFee);
      return;
    }

    // If props.fn is undefined, display & log an error
    if (isNaN(fee)) {
      dispatch(Action.NoFeeFound);
      logger.notify(`Unable to calculate fee for session ${sessionId}`);
      return;
    }

    if (!hasExistingPayment) {
      dispatch(Action.NoPaymentFound);
      return;
    }

    // Let the provider resolve the existing payment
    // GOV.UK Pay re-fetches status, Stripe confirms the returning checkout session
    actions.refetchPayment();
  }, []);

  const continueWithoutPaying = () => {
    props.handleSubmit && props.handleSubmit({ auto: false });
  };

  const continueWithExternalPayment = () => {
    // TODO also insert payment_status record / or insert to new external payments table?
    //   Something we can query in submissions log & service charges views & retain longer than passport!

    const externalReferenceNumber = EXTERNAL_PAY_DEFAULT_REFERENCE;

    props.handleSubmit &&
      props.handleSubmit({
        ...makeData(props, externalReferenceNumber, EXTERNAL_PAY_PASSPORT_KEY),
        auto: false,
      });
  };

  const onConfirm = () => {
    const shouldContinueWithoutPaying =
      fee === 0 || props.hidePay || state.status === "unsupported_team";
    const shouldContinueWithExternalPayment = props.externalPay && fee > 0;

    if (shouldContinueWithoutPaying) continueWithoutPaying();
    if (shouldContinueWithExternalPayment) continueWithExternalPayment();
    if (
      ["no_payment_found", "init", "payment_cancelled"].includes(state.status)
    )
      actions.startNewPayment();
    if (state.status === "retry") actions.resumeExistingPayment();
    if (state.status === "status_unknown") actions.refetchPayment();
  };

  const getButtonTitle = () => {
    switch (state.status) {
      case "retry":
        return "Retry payment";
      case "status_unknown":
        return "Check payment status";
      default:
        return "Pay now";
    }
  };

  // A delayed payment (e.g. Bacs) - the application is submitted by the API once the payment has been taken
  if (state.status === "payment_processing") return <PaymentProcessing />;

  return (
    <>
      {state.status === "no_payment_found" ||
      state.status === "init" ||
      state.status === "retry" ||
      state.status === "status_unknown" ||
      state.status === "unsupported_team" ||
      state.status === "undefined_fee" ||
      state.status === "zero_fee" ||
      state.status === "payment_cancelled" ||
      state.status === "no_payment_method" ? (
        <Confirm
          {...props}
          fee={fee}
          onConfirm={onConfirm}
          buttonTitle={getButtonTitle()}
          warning={
            (state.status === "status_unknown" &&
              "We could not check the status of your payment. If you have already paid, checking again will confirm your payment.") ||
            (state.status === "payment_cancelled" &&
              "Your payment wasn't completed. You can try again when you're ready.") ||
            undefined
          }
          error={
            (state.status === "unsupported_team" &&
              "Online payments are not enabled for this local authority") ||
            (state.status === "undefined_fee" &&
              "We are unable to calculate your fee right now") ||
            (state.status === "no_payment_method" &&
              PAY_ERROR_NO_PAYMENT_METHOD) ||
            undefined
          }
          showInviteToPay={showPayOptions && canInviteToPay}
          paymentStatus={existingPaymentStatus}
        />
      ) : (
        <DelayedLoadingIndicator text={state.displayText || state.status} />
      )}
    </>
  );
}
