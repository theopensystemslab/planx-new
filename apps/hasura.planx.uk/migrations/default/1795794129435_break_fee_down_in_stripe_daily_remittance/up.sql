DROP VIEW "public"."stripe_daily_remittance";

CREATE OR REPLACE VIEW "public"."stripe_daily_transactions" AS 
 SELECT t.slug AS team_slug,
    f.slug AS flow_slug,
    ps.session_id,
    ps.stripe_payment_id AS payment_id,
    ps.stripe_event_id AS event_id,
    ps.amount AS amount_in_pence,
    ps.fee_breakdown,
    ps.payment_method,
    ps.stripe_metadata AS metadata,
    ps.created_at AS paid_at
   FROM ((payment_status ps
     JOIN flows f ON ((ps.flow_id = f.id)))
     JOIN teams t ON ((f.team_id = t.id)))
  WHERE ((ps.stripe_payment_id IS NOT NULL) AND (ps.stripe_status = 'succeeded'::text) AND (date_trunc('day'::text, ps.created_at, 'Europe/London'::text) = date_trunc('day'::text, (now() - '1 day'::interval), 'Europe/London'::text)))
  ORDER BY t.slug, f.slug, ps.created_at DESC;