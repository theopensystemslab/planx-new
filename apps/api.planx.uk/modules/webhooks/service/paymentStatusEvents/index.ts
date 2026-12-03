import { reportError } from "../../../pay/helpers.js";
import { stripe } from "../../../stripe/client.js";
import { alertPlanX } from "../../../stripe/helpers.js";
import { getSessionForPayment } from "../../../stripe/webhook/ownership/service.js";
import { sendPaymentConfirmationEmails } from "../../../stripe/webhook/paymentConfirmation/service.js";
import { createInvoices } from "../../../stripe/webhook/vatInvoice/service.js";
import type { DeliveryInfo } from "./schema.js";

/**
 * Side effects of a PaymentIntent recorded as succeeded in payment_status - for Bacs, once it has cleared
 *  1. Create and store the VAT documents
 *  2. Email the payer and the council, attaching the documents
 *
 * The event trigger only carries the payment_status row, so we re-fetch the PaymentIntent from Stripe
 * Throws errors to make Hasura retry the event - each step is safe to retry
 */
export const handlePaymentSucceeded = async (
  paymentIntentId: string,
  paymentMethod: string | null,
): Promise<void> => {
  const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

  const paymentSession = await getSessionForPayment(paymentIntent, "succeeded");
  if (!paymentSession) return;

  await createInvoices(paymentIntent, paymentSession);
  await sendPaymentConfirmationEmails(
    paymentIntent,
    paymentSession,
    paymentMethod,
  );
};

/**
 * Hasura won't retry the event again - on failure, alert PlanX and return 200 so the event is marked as delivered
 */
export const isFinalAttempt = ({
  currentRetry,
  maxRetries,
}: DeliveryInfo): boolean => currentRetry >= maxRetries;

/**
 * Hasura has used up its retries - report the error and alert PlanX, so the payment can be followed up manually
 */
export const alertPaymentSucceededFailed = async (
  paymentIntentId: string,
  error: unknown,
): Promise<void> => {
  reportError({ error, context: { paymentIntentId } });

  await alertPlanX(
    `:warning: Could not create VAT documents or send payment emails for Stripe payment *${paymentIntentId}* - Hasura has stopped retrying. Needs following up manually.`,
  );
};

/**
 * Hasura has used up its retries - report the error and alert PlanX, so the paid application can be submitted by hand
 */
export const alertDelayedPaymentSubmitFailed = async ({
  sessionId,
  teamSlug,
  paymentIntentId,
  error,
}: {
  sessionId: string;
  teamSlug: string;
  paymentIntentId: string;
  error: unknown;
}): Promise<void> => {
  reportError({ error, context: { sessionId, paymentIntentId } });

  await alertPlanX(
    [
      `:warning: *Delayed payment succeeded, but the application could not be submitted* [${teamSlug}]`,
      "Hasura has stopped retrying. The application has not been submitted - needs submitting by hand.",
      `Session: ${sessionId}`,
      `Payment: ${paymentIntentId}`,
      `Error: ${String(error)}`,
    ].join("\n"),
  );
};
