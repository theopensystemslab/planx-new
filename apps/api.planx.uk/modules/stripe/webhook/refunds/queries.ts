import { gql } from "graphql-request";

import { $api } from "../../../../client/index.js";
import type { PaymentSession } from "../ownership/service.js";

type SessionIds = Pick<PaymentSession, "sessionId" | "flowId" | "teamSlug">;

/**
 * Returns false if the reversal had already been recorded (e.g. Stripe redelivered the event)
 */
export async function insertTransferReversal({
  session: { sessionId, flowId, teamSlug },
  paymentIntentId,
  transferReversalId,
  amount,
}: {
  session: SessionIds;
  paymentIntentId: string;
  transferReversalId: string;
  amount: number;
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
      ) {
        insert_payment_refunds(
          objects: {
            session_id: $sessionId
            flow_id: $flowId
            team_slug: $teamSlug
            stripe_payment_intent_id: $paymentIntentId
            stripe_transfer_reversal_id: $transferReversalId
            reversed_amount: $amount
            status: "awaiting_refund"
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
    },
  );

  return affected_rows > 0;
}
