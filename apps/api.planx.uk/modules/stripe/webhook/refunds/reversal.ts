import type Stripe from "stripe";

import { stripe } from "../../client.js";
import { alertPlanX, formatPence, getStripeId } from "../../helpers.js";
import { getSessionForPayment } from "../ownership/service.js";
import { insertTransferReversal } from "./queries.js";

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
 * Records the reversal as a payment refund with status 'awaiting_refund',
 *
 * alerts PlanX to refund the payer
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
    const isRecorded = await insertTransferReversal({
      session,
      paymentIntentId: paymentIntent.id,
      transferReversalId: reversal.id,
      amount: reversal.amount,
    });

    if (!isRecorded) {
      console.info(
        `Ignoring transfer reversal ${reversal.id} for PaymentIntent ${paymentIntent.id}: already recorded`,
      );
      continue;
    }

    await alertPlanX(
      [
        `:leftwards_arrow_with_hook: *Council refunded a Stripe payment - refund the payer* [${session.teamSlug}]`,
        `Council: ${session.teamName}`,
        `Service: ${session.flowName}`,
        `Session: ${session.sessionId}`,
        `Returned to PlanX: ${formatPence(reversal.amount)} of ${formatPence(paymentIntent.amount)}`,
        `Payment: ${paymentIntent.id}`,
        `Transfer reversal: ${reversal.id}`,
        "The payer has not been refunded yet. Refund the payment in the Stripe Dashboard.",
      ].join("\n"),
    );
  }
}
