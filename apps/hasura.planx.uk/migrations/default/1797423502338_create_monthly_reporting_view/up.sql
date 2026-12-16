CREATE VIEW "public"."stripe_monthly_reporting" AS 
    SELECT
        t.name AS team,
        pi.invoice_number,
        pi.issued_at AS date,
        pi.net AS cost_pence
    FROM payment_invoices AS pi
    JOIN teams AS t
        ON t.id = pi.team_id
    WHERE pi.kind = 'council_invoice'
        AND pi.issued_at >= date_trunc('month', CURRENT_DATE) - INTERVAL '1 month'
        AND pi.issued_at <  date_trunc('month', CURRENT_DATE);
