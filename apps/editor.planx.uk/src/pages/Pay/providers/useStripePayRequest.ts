import {
  getStripeCheckoutURL,
  isAlreadyPaidError,
  isNoPaymentMethodError,
} from "@planx/components/Pay/Public/providers/stripeCheckout";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  createPaymentRequestCheckoutSession,
  fulfilPaymentRequest,
} from "lib/api/stripe/requests";
import { useRef } from "react";
import { z } from "zod";

import type { PaymentRequestState } from "./types";

const NOT_COMPLETED_WARNING =
  "Your payment wasn't completed. You can try again when you're ready.";

const NOT_CONFIRMED_WARNING =
  "We could not confirm your payment. If you have already paid, checking again will confirm your payment.";

const isNotPaidError = (error: unknown) =>
  z
    .object({
      statusCode: z.union([z.literal(400), z.literal(404), z.literal(409)]),
    })
    .safeParse(error).success;

/**
 * Stripe returns the payer to /pay with either `stripeSessionId` (success URL) or `cancelled` (cancel URL)
 *
 * Without either, the payer may have paid already - a delayed payment (e.g. Bacs Direct Debit) can take days to be taken
 */
export function useStripePayRequest({
  paymentRequestId,
  stripeSessionId,
  cancelled,
}: {
  paymentRequestId: string;
  stripeSessionId?: string;
  cancelled?: boolean;
}): PaymentRequestState {
  const checkout = useMutation({
    mutationFn: async () => {
      const { url } =
        await createPaymentRequestCheckoutSession(paymentRequestId);
      return getStripeCheckoutURL(url);
    },
    onSuccess: (url) => window.location.assign(url),
    throwOnError: (error) =>
      !isNoPaymentMethodError(error) && !isAlreadyPaidError(error),
  });

  // Fulfilment is idempotent, so it's read like a query - it reports whether the payer has paid
  // The API finds the request's Checkout Session, so stripeSessionId only changes what the page says
  const fulfilment = useQuery({
    queryKey: ["fulfilPaymentRequest", paymentRequestId],
    queryFn: () => fulfilPaymentRequest(paymentRequestId),
    enabled: !cancelled,
    retry: false,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });

  // Only create one Checkout Session per page load, so a double click can't create two
  const hasStartedCheckout = useRef(false);
  const startCheckout = () => {
    if (hasStartedCheckout.current) return;
    hasStartedCheckout.current = true;
    checkout.mutate();
  };

  const payNow = (warning?: string): PaymentRequestState => ({
    status: "ready",
    buttonTitle: "Pay now",
    onPay: startCheckout,
    warning,
  });

  if (checkout.isError) {
    return isAlreadyPaidError(checkout.error)
      ? { status: "pending", reference: null }
      : { status: "no_payment_method" };
  }

  // Hide the Pay button from the click until the redirect
  if (checkout.isPending || checkout.isSuccess) {
    return { status: "loading", text: "Connecting to the payment page" };
  }

  if (cancelled) return payNow(NOT_COMPLETED_WARNING);

  if (fulfilment.isSuccess) {
    return {
      status: fulfilment.data.paymentStatus,
      reference: fulfilment.data.paymentIntentId,
    };
  }

  if (fulfilment.isError && !fulfilment.isFetching) {
    if (!stripeSessionId) return payNow();

    return isNotPaidError(fulfilment.error)
      ? payNow(NOT_COMPLETED_WARNING)
      : {
          status: "ready",
          buttonTitle: "Check payment status",
          onPay: () => fulfilment.refetch(),
          warning: NOT_CONFIRMED_WARNING,
        };
  }

  return {
    status: "loading",
    text: stripeSessionId
      ? "Confirming your payment"
      : "Checking for a payment",
  };
}
