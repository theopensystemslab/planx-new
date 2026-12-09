/**
 * STATUS: in development + not run against any environment yet
 *
 * One-off backfill of Stripe branding for accounts connected before PlanX started setting it on connect.
 * For every team with a connected Stripe account (in this environment's mode), this:
 *   - sets the brand/accent colours from the team theme, replacing Stripe's defaults only
 *   - removes the PlanX logo/icon copied from the platform when the account was created
 * Anything the council has set themselves in Stripe is left alone - see `getTeamBrandingUpdate`
 *
 * Run with (dry run by default - prints what would change):
 *   pnpm tsx scripts/backfillStripeBranding.ts
 *   pnpm tsx scripts/backfillStripeBranding.ts --apply
 *
 * APP_ENVIRONMENT picks the account ids (`production` -> production_stripe_account_id, otherwise staging),
 * and STRIPE_SECRET_KEY must be for the matching mode (live / test) - the script refuses to run otherwise.
 * Hasura is reached with the API role (HASURA_GRAPHQL_URL + JWT_SECRET), like the API itself.
 * Values already exported take precedence over the repo root `.env`. Locally:
 *   HASURA_GRAPHQL_URL=http://localhost:7100/v1/graphql pnpm tsx scripts/backfillStripeBranding.ts
 * For production:
 *   APP_ENVIRONMENT=production HASURA_GRAPHQL_URL=... JWT_SECRET=... STRIPE_SECRET_KEY=sk_live_... \
 *     pnpm tsx scripts/backfillStripeBranding.ts
 *
 * Safe to re-run: accounts already branded have nothing left to change.
 */
import { parseArgs } from "node:util";

import dotenv from "dotenv";

dotenv.config({ path: new URL("../../../.env", import.meta.url).pathname });

const { values: args } = parseArgs({
  options: { apply: { type: "boolean", default: false } },
});

interface ConnectedTeam {
  accountId: string;
  team: {
    slug: string;
    theme: { primaryColour: string; actionColour: string } | null;
  };
}

const backfill = async (apply: boolean) => {
  // dotenv doesn't expand `${...}`, which the root .env uses for local URLs
  if (process.env.HASURA_GRAPHQL_URL?.includes("${")) {
    throw new Error(
      "HASURA_GRAPHQL_URL isn't expanded - set it explicitly, e.g. HASURA_GRAPHQL_URL=http://localhost:7100/v1/graphql",
    );
  }

  // Imported after loading .env, as these read it when first imported
  const { gql } = await import("graphql-request");
  const { default: Stripe } = await import("stripe");
  const { $api } = await import("../client/index.js");
  const { stripe } = await import("../modules/stripe/client.js");
  const { getStripeMode } =
    await import("../modules/stripe/connect/service.js");
  const { getTeamBrandingUpdate } =
    await import("../modules/stripe/connect/teamBranding.js");

  const mode = getStripeMode();
  const isLiveKey = /^(sk|rk)_live_/.test(process.env.STRIPE_SECRET_KEY ?? "");
  if (isLiveKey !== (mode === "live")) {
    throw new Error(
      `STRIPE_SECRET_KEY is a ${isLiveKey ? "live" : "test"} key, but APP_ENVIRONMENT=${process.env.APP_ENVIRONMENT} uses ${mode} mode`,
    );
  }

  const column =
    mode === "live"
      ? "production_stripe_account_id"
      : "staging_stripe_account_id";

  console.log(
    `${apply ? "APPLYING" : "Dry run"} - ${mode} mode, ${column}, Hasura ${process.env.HASURA_GRAPHQL_URL}\n`,
  );

  const { connected } = await $api.client.request<{
    connected: ConnectedTeam[];
  }>(
    gql`
      query GetStripeConnectedTeams {
        connected: team_integrations(
          where: { ${column}: { _is_null: false } }
          order_by: { team: { slug: asc } }
        ) {
          accountId: ${column}
          team {
            slug
            theme {
              primaryColour: primary_colour
              actionColour: action_colour
            }
          }
        }
      }
    `,
  );

  const summary = { updated: 0, unchanged: 0, skipped: 0, failed: 0 };

  for (const { accountId, team } of connected) {
    const label = `${team.slug} (${accountId})`;
    try {
      const account = await stripe.accounts.retrieve(accountId);
      const branding = await getTeamBrandingUpdate(
        { theme: team.theme } as Parameters<typeof getTeamBrandingUpdate>[0],
        account,
      );

      if (!Object.keys(branding).length) {
        console.log(`  ${label}: nothing to change`);
        summary.unchanged++;
        continue;
      }

      console.log(`  ${label}: ${JSON.stringify(branding)}`);
      if (apply) {
        await stripe.accounts.update(accountId, { settings: { branding } });
      }
      summary.updated++;
    } catch (error) {
      // e.g. the account was deleted or disconnected from the platform
      if (
        error instanceof Stripe.errors.StripeInvalidRequestError ||
        error instanceof Stripe.errors.StripePermissionError
      ) {
        console.log(`  ${label}: skipped - ${error.message}`);
        summary.skipped++;
        continue;
      }
      console.error(`  ${label}: FAILED -`, error);
      summary.failed++;
    }
  }

  console.log(
    `\n${connected.length} connected accounts - ${apply ? "updated" : "to update"}: ${summary.updated}, unchanged: ${summary.unchanged}, skipped: ${summary.skipped}, failed: ${summary.failed}`,
  );
  if (!apply && summary.updated) console.log("Run with --apply to update");
};

backfill(args.apply).catch((error) => {
  console.error(error);
  process.exit(1);
});
