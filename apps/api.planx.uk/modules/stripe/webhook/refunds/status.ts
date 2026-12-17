import type Stripe from "stripe";

import { reportError } from "../../../pay/helpers.js";
import { stripe } from "../../client.js";
import { alertPlanX, formatPence } from "../../helpers.js";
import { getRecordedRefund, updateRefundStatus } from "./queries.js";
import { refundStatusSchema } from "./types.js";

/**
 * Called when a refund has been updated (refund.updated) e.g. a Bacs refund has succeeded or failed
 *
 * Alerts PlanX if the refund has failed or been cancelled, as the payer has not been refunded
 *
 * @docs https://docs.stripe.com/refunds#refund-statuses
 */
export async function recordRefundStatus({
  id: refundId,
}: Stripe.Refund): Promise<void> {
  const recorded = await getRecordedRefund(refundId);
  if (!recorded) {
    console.info(`Ignoring refund ${refundId}: not recorded by PlanX`);
    return;
  }

  // Events can arrive out of order, so re-fetch the refund for its latest status
  const refund = await stripe.refunds.retrieve(refundId);

  const status = refundStatusSchema.safeParse(refund.status);
  if (!status.success) {
    return reportError({
      error: `Could not record status of Stripe refund ${refundId}: unknown status ${refund.status}`,
      context: { refundId, status: refund.status },
    });
  }

  if (recorded.status === status.data) {
    console.info(
      `Ignoring refund ${refundId}: already recorded as ${status.data}`,
    );
    return;
  }

  await updateRefundStatus(recorded.id, status.data);

  if (status.data === "failed" || status.data === "canceled") {
    await alertPlanX(
      [
        `:rotating_light: *Stripe refund ${status.data} - payer not refunded* [${recorded.teamSlug}]`,
        `Session: ${recorded.sessionId}`,
        `Amount: ${formatPence(refund.amount)}`,
        `Reason: ${refund.failure_reason ?? "unknown"}`,
        `Payment: ${recorded.paymentIntentId}`,
        `Refund: ${refundId}`,
        "The refunded amount has been returned to PlanX's balance. Refund the payer another way.",
      ].join("\n"),
    );
  }
}
