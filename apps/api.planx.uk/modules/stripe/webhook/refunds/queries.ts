import { gql } from "graphql-request";

import { $api } from "../../../../client/index.js";
import type { PaymentSession } from "../ownership/service.js";
import type { RefundStatus } from "./types.js";

type SessionIds = Pick<PaymentSession, "sessionId" | "flowId" | "teamSlug">;

export async function isTransferReversalRecorded(
  transferReversalId: string,
): Promise<boolean> {
  const { refunds } = await $api.client.request<{
    refunds: { id: string }[];
  }>(
    gql`
      query GetPaymentRefundByTransferReversal($transferReversalId: String!) {
        refunds: payment_refunds(
          where: { stripe_transfer_reversal_id: { _eq: $transferReversalId } }
        ) {
          id
        }
      }
    `,
    { transferReversalId },
  );

  return refunds.length > 0;
}

/**
 * Record a reversal by the council, with the refund to the payer if PlanX has made one
 * Without a refund, the reversal is awaiting a refund
 *
 * Returns false if the reversal had already been recorded (e.g. another delivery of the event got there first)
 */
export async function insertTransferReversal({
  session: { sessionId, flowId, teamSlug },
  paymentIntentId,
  transferReversalId,
  amount,
  refund,
}: {
  session: SessionIds;
  paymentIntentId: string;
  transferReversalId: string;
  amount: number;
  refund: { id: string; amount: number; status: RefundStatus } | null;
}): Promise<boolean> {
  const {
    insert_payment_refunds: { affected_rows },
  } = await $api.client.request<{
    insert_payment_refunds: { affected_rows: number };
  }>(
    gql`
      mutation InsertTransferReversal(
        $sessionId: uuid!
        $flowId: uuid!
        $teamSlug: String!
        $paymentIntentId: String!
        $transferReversalId: String!
        $amount: Int!
        $refundId: String
        $refundedAmount: Int
        $status: String!
      ) {
        insert_payment_refunds(
          objects: {
            session_id: $sessionId
            flow_id: $flowId
            team_slug: $teamSlug
            stripe_payment_intent_id: $paymentIntentId
            stripe_transfer_reversal_id: $transferReversalId
            reversed_amount: $amount
            stripe_refund_id: $refundId
            refunded_amount: $refundedAmount
            status: $status
          }
          on_conflict: {
            constraint: payment_refunds_stripe_transfer_reversal_id_key
            update_columns: []
          }
        ) {
          affected_rows
        }
      }
    `,
    {
      sessionId,
      flowId,
      teamSlug,
      paymentIntentId,
      transferReversalId,
      amount,
      refundId: refund?.id ?? null,
      refundedAmount: refund?.amount ?? null,
      status: refund?.status ?? "awaiting_refund",
    },
  );

  return affected_rows > 0;
}
