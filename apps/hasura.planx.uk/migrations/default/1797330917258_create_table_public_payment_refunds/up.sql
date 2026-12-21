CREATE TABLE "public"."payment_refunds" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "stripe_payment_intent_id" TEXT NOT NULL,
  "session_id" UUID NOT NULL,
  "flow_id" UUID NOT NULL,
  "team_slug" TEXT NOT NULL,
  "stripe_transfer_reversal_id" TEXT NULL,
  "reversed_amount" INTEGER NULL,
  "stripe_refund_id" TEXT NULL,
  "refunded_amount" INTEGER NULL,
  "status" TEXT NOT NULL,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY ("id"),
  UNIQUE ("stripe_transfer_reversal_id"),
  UNIQUE ("stripe_refund_id"),
  CHECK ("status" IN ('awaiting_refund', 'pending', 'requires_action', 'succeeded', 'failed', 'canceled')),
  CHECK ("stripe_transfer_reversal_id" IS NOT NULL OR "stripe_refund_id" IS NOT NULL),
  CHECK (("stripe_transfer_reversal_id" IS NULL) = ("reversed_amount" IS NULL)),
  CHECK (("stripe_refund_id" IS NULL) = ("refunded_amount" IS NULL)),
  CHECK (("status" = 'awaiting_refund') = ("stripe_refund_id" IS NULL))
);

CREATE INDEX "payment_refunds_stripe_payment_intent_id_idx" ON "public"."payment_refunds" ("stripe_payment_intent_id");
CREATE INDEX "payment_refunds_session_id_idx" ON "public"."payment_refunds" ("session_id");

CREATE TRIGGER "set_public_payment_refunds_updated_at"
BEFORE UPDATE ON "public"."payment_refunds"
FOR EACH ROW
EXECUTE PROCEDURE "public"."set_current_timestamp_updated_at"();

COMMENT ON TABLE "public"."payment_refunds" IS E'Refunds of Stripe payments. A council refunding the destination payment in their Stripe Dashboard only reverses the transfer back to PlanX, so a row starts as awaiting_refund until PlanX refunds the payer';
