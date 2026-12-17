-- insert teams_settings overwriting conflicts
CREATE TEMPORARY TABLE sync_team_settings (
  id integer,
  team_id integer,
  reference_code text,
  homepage text,
  help_email text,
  help_phone text,
  help_opening_hours text,
  email_reply_to_id text,
  boundary_url text,
  boundary_bbox jsonb,
  has_article4_schema boolean,
  is_trial boolean,
  is_guidance_only boolean,
  contract text,
  production_payment_provider text
);

\copy sync_team_settings FROM '/tmp/team_settings.csv' WITH (FORMAT csv, DELIMITER ';');

INSERT INTO
  team_settings (
    id,
    team_id,
    reference_code,
    homepage,
    help_email,
    help_phone,
    help_opening_hours,
    email_reply_to_id,
    boundary_url,
    boundary_bbox,
    has_article4_schema,
    is_trial,
    is_guidance_only,
    contract,
    production_payment_provider
  )
SELECT
    id,
    team_id,
    reference_code,
    homepage,
    help_email,
    help_phone,
    help_opening_hours,
    email_reply_to_id,
    boundary_url,
    boundary_bbox,
    has_article4_schema,
    is_trial,
    is_guidance_only,
    contract,
    production_payment_provider
FROM
  sync_team_settings ON CONFLICT (id) DO
UPDATE
SET
    team_id = EXCLUDED.team_id,
    reference_code = EXCLUDED.reference_code,
    homepage = EXCLUDED.homepage,
    help_email = EXCLUDED.help_email,
    help_phone = EXCLUDED.help_phone,
    help_opening_hours = EXCLUDED.help_opening_hours,
    email_reply_to_id = EXCLUDED.email_reply_to_id,
    boundary_url = EXCLUDED.boundary_url,
    boundary_bbox = EXCLUDED.boundary_bbox,
    has_article4_schema = EXCLUDED.has_article4_schema,
    is_trial = EXCLUDED.is_trial,
    is_guidance_only = EXCLUDED.is_guidance_only,
    contract = EXCLUDED.contract,
    production_payment_provider = EXCLUDED.production_payment_provider;
SELECT
  setval('team_settings_id_seq', max(id))
FROM
  team_settings;