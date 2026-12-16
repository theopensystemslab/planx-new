import { z } from "zod";

/**
 * @docs https://docs.stripe.com/api/refunds/object#refund_object-status
 */
export const refundStatusSchema = z.enum([
  "pending",
  "requires_action",
  "succeeded",
  "failed",
  "canceled",
]);

export type RefundStatus = z.infer<typeof refundStatusSchema>;
