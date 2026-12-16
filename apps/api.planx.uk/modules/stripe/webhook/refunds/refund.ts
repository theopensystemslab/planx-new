import type Stripe from "stripe";

import { stripe } from "../../client.js";
import { type RefundStatus, refundStatusSchema } from "./types.js";

export interface PayerRefund {
  id: string;
  amount: number;
  status: RefundStatus;
}

/**
 * Refund the payer - sends the same amount that the associated reversal sent
 *
 * The council's reversal only covers what was transferred to them, so PlanX's application fee
 * (e.g. the service charge) is not refunded
 *
 * Safe to repeat for the same reversal: an existing refund for it is reused, and the idempotency key
 * covers two deliveries of the event at the same moment
 *
 * @docs https://docs.stripe.com/connect/destination-charges#issue-refunds
 */
export async function refundPayerForReversal({
  paymentIntentId,
  sessionId,
  reversal,
}: {
  paymentIntentId: string;
  sessionId: string;
  reversal: Stripe.TransferReversal;
}): Promise<PayerRefund> {
  let refund = await findRefundForReversal(paymentIntentId, reversal.id);

  if (!refund) {
    refund = await stripe.refunds.create(
      {
        payment_intent: paymentIntentId,
        amount: reversal.amount,
        metadata: { transferReversalId: reversal.id, sessionId },
      },
      { idempotencyKey: `refund-for-reversal-${reversal.id}` },
    );
  }

  return {
    id: refund.id,
    amount: refund.amount,
    status: refundStatusSchema.parse(refund.status),
  };
}

/**
 * A refund made for this reversal on an earlier delivery of the event, which wasn't recorded
 */
async function findRefundForReversal(
  paymentIntentId: string,
  transferReversalId: string,
): Promise<Stripe.Refund | undefined> {
  const { data } = await stripe.refunds.list({
    payment_intent: paymentIntentId,
    limit: 100,
  });
  return data.find(
    ({ metadata }) => metadata?.transferReversalId === transferReversalId,
  );
}
