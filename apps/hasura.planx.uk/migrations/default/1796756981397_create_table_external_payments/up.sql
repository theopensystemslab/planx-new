CREATE TABLE "public"."external_payments" (
    "session_id" uuid NOT NULL, 
    "payment_id" text NOT NULL, 
    "flow_id" uuid NOT NULL, 
    "team_slug" text NOT NULL, 
    "amount" integer NOT NULL,
    "fee_breakdown" jsonb,
    "metadata" jsonb,
    "created_at" timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE "public"."external_payments" ADD constraint "external_payments_session_id_key" UNIQUE ("session_id");
COMMENT ON TABLE "public"."external_payments" IS E'Persistent record of payments collected outside of PlanX, all optimistically "successful" status';
