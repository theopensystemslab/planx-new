import Stripe from "stripe";

import { stripe } from "../../client.js";
import { alertPlanX, formatPence, getStripeId } from "../../helpers.js";
import type { PaymentSession } from "../ownership/service.js";
import { getSessionForPayment } from "../ownership/service.js";
import {
  insertTransferReversal,
  isTransferReversalRecorded,
} from "./queries.js";
import { type PayerRefund, refundPayerForReversal } from "./refund.js";

/**
 * A council refunding the destination payment (py_) in their Stripe Dashboard
 * only reverses the transfer back to PlanX - the payer is not refunded
 *
 * A reversal made with a refund (source_refund) comes from PlanX refunding the payer, so is ignored
 */
const isCouncilReversal = (reversal: Stripe.TransferReversal): boolean =>
  Boolean(reversal.destination_payment_refund) && !reversal.source_refund;

/**
 * Called when a transfer to a council has been reversed (transfer.reversed)
 *
 * Refunds the payer the amount the council returned, records the reversal with the refund,
 * and alerts PlanX
 *
 * If Stripe refuses the refund (e.g. the payment is disputed), records the reversal as 'awaiting_refund'
 * and alerts PlanX to refund the payer by hand
 *
 * @docs https://docs.stripe.com/connect/destination-charges#issue-refunds
 */
export async function recordTransferReversals(
  transfer: Stripe.Transfer,
): Promise<void> {
  const { id: transferId } = transfer;

  // The transfer object includes the 10 most recent reversals so this will find it unless the council did something very weird
  const councilReversals = transfer.reversals.data.filter(isCouncilReversal);
  if (!councilReversals.length) {
    console.log(`Ignoring transfer ${transferId}: no reversals by the council`);
    return;
  }

  const chargeId = getStripeId(transfer.source_transaction);
  if (!chargeId) {
    // Not a destination charge (e.g. a manual transfer)
    console.log(`Ignoring transfer ${transferId} with no source_transaction`);
    return;
  }

  // Webhook payloads aren't expanded, so we must re-fetch the associated PaymentIntent
  const charge = await stripe.charges.retrieve(chargeId, {
    expand: ["payment_intent"],
  });
  const paymentIntent = charge.payment_intent;

  // Should not happen - every PlanX payment has a PaymentIntent
  if (!paymentIntent || typeof paymentIntent === "string") {
    throw new Error(
      `Stripe charge ${chargeId} for transfer ${transferId} has no PaymentIntent`,
    );
  }

  const session = await getSessionForPayment(
    paymentIntent,
    "transfer.reversed",
  );
  if (!session) return;

  for (const reversal of councilReversals) {
    if (await isTransferReversalRecorded(reversal.id)) {
      console.info(
        `Ignoring transfer reversal ${reversal.id} for PaymentIntent ${paymentIntent.id}: already recorded`,
      );
      continue;
    }

    const refund = await tryRefundPayer(paymentIntent.id, session, reversal);

    const isRecorded = await insertTransferReversal({
      session,
      paymentIntentId: paymentIntent.id,
      transferReversalId: reversal.id,
      amount: reversal.amount,
      refund: refund.isRefunded ? refund.refund : null,
    });
    // Another delivery of the event recorded it first, and has alerted PlanX
    if (!isRecorded) continue;

    const details = [
      `Council: ${session.teamName}`,
      `Service: ${session.flowName}`,
      `Session: ${session.sessionId}`,
      `Returned to PlanX: ${formatPence(reversal.amount)} of ${formatPence(paymentIntent.amount)}`,
      `Payment: ${paymentIntent.id}`,
      `Transfer reversal: ${reversal.id}`,
    ];

    await alertPlanX(
      (refund.isRefunded
        ? [
            `:leftwards_arrow_with_hook: *Council refunded a Stripe payment - payer refunded automatically* [${session.teamSlug}]`,
            ...details,
            `Refund: ${refund.refund.id} (${formatPence(refund.refund.amount)}, ${refund.refund.status})`,
          ]
        : [
            `:rotating_light: *Council refunded a Stripe payment - could not refund the payer* [${session.teamSlug}]`,
            ...details,
            `Stripe error: ${refund.error}`,
            "The payer has not been refunded. Refund the payment in the Stripe Dashboard.",
          ]
      ).join("\n"),
    );
  }
}

/**
 * Stripe refusing the refund won't change on a retry, so isn't thrown
 * Any other error is thrown, so Stripe redelivers the event
 */
async function tryRefundPayer(
  paymentIntentId: string,
  session: PaymentSession,
  reversal: Stripe.TransferReversal,
): Promise<
  | { isRefunded: true; refund: PayerRefund }
  | { isRefunded: false; error: string }
> {
  try {
    const refund = await refundPayerForReversal({
      paymentIntentId,
      sessionId: session.sessionId,
      reversal,
    });
    return { isRefunded: true, refund };
  } catch (error) {
    if (error instanceof Stripe.errors.StripeInvalidRequestError) {
      return { isRefunded: false, error: error.message };
    }
    throw error;
  }
}
