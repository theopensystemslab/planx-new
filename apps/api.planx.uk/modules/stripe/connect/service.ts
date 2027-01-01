import type { Team } from "@opensystemslab/planx-core/types";
import { getUnixTime } from "date-fns";
import { gql } from "graphql-request";
import Stripe from "stripe";

import { $api } from "../../../client/index.js";
import { ServerError } from "../../../errors/index.js";
import { sendSlackMessage } from "../../slack/utils.js";
import { stripe } from "../client.js";
import { getAccountBranding, type StripeAccountBranding } from "./branding.js";
import type { StripeAccountStatus } from "./types.js";

export const getCallbackUrl = (): string =>
  `${process.env.API_URL_EXT}/stripe/connect/callback`;

export const getTeamBySlug = async (teamSlug: string): Promise<Team> => {
  const team = await $api.team.getBySlug(teamSlug);
  if (!team) {
    throw new ServerError({
      status: 404,
      message: `Team not found: ${teamSlug}`,
    });
  }
  return team;
};

/**
 * Build the Stripe OAuth URL for a Standard Connect account
 * The council logs into their own Stripe account here and approves access
 * Docs: https://docs.stripe.com/connect/oauth-standard-accounts
 */
export const buildAuthoriseUrl = (state: string): string => {
  const clientId = process.env.STRIPE_CONNECT_CLIENT_ID;
  if (!clientId) {
    throw new ServerError({
      status: 500,
      message: "STRIPE_CONNECT_CLIENT_ID is not configured",
    });
  }

  return stripe.oauth.authorizeUrl({
    response_type: "code",
    client_id: clientId,
    scope: "read_write",
    redirect_uri: getCallbackUrl(),
    state,
    stripe_landing: "login",
  });
};

/**
 * Who is creating the test account - Stripe requires declarations to record where they were made from
 */
export interface TestAccountAttestation {
  ip: string;
  userAgent?: string;
}

/**
 * Staging (test mode) only - create a Stripe account for the team, prefilled with Stripe's test data,
 * so the user only needs to confirm the details during onboarding rather than type them all in
 *
 * The account belongs to whichever Stripe user signs in or signs up during onboarding (via an account link),
 * so it appears in their own Stripe dashboard afterwards
 *
 * Prefill must happen before the first account link is created, as Stripe then locks identity information
 * Docs: https://docs.stripe.com/connect/hosted-onboarding
 * Test values: https://docs.stripe.com/connect/testing
 *
 * A custom name can be passed (e.g. Worthing) otherwise the team name will be used
 */
export const createPrefilledTestAccount = async (
  team: Team,
  attestation: TestAccountAttestation,
  accountName?: string,
): Promise<string> => {
  const name = `${accountName ?? team.name} (test mode)`;
  const url = team.settings?.homepage || "https://www.planx.uk";
  const phone = "+447400123456";
  const email = "stripe-test-representative@planx.uk";
  const address = {
    line1: "address_full_match",
    city: "London",
    postal_code: "SW1A 1AA",
  };

  const account = await stripe.accounts.create({
    // Equivalent to a Standard account - full Stripe dashboard access, Stripe collects requirements
    controller: {
      stripe_dashboard: { type: "full" },
      fees: { payer: "account" },
      losses: { payments: "stripe" },
      requirement_collection: "stripe",
    },
    // Setting country and requesting capabilities up front lets onboarding skip the business location/type step
    country: "GB",
    capabilities: {
      card_payments: { requested: true },
      transfers: { requested: true },
      bacs_debit_payments: { requested: true },
    },
    business_type: "company",
    business_profile: {
      name,
      url,
      product_description: "Planning application and service fees",
      mcc: "9399", // Government services
      // Public details shown to customers
      support_phone: phone,
      support_email: email,
      support_url: url,
    },
    company: {
      name,
      // None of the GB company structures fit a council, this is just the closest for test data
      structure: "public_corporation",
      // For GB companies, Stripe stores the Companies House registration number (CRN) as `tax_id`
      tax_id: "12345678",
      phone,
      address,
      directors_provided: true,
      executives_provided: true,
      owners_provided: true,
    },
    external_account: {
      object: "bank_account",
      country: "GB",
      currency: "gbp",
      routing_number: "108800",
      account_number: "00012345",
    },
    metadata: {
      planxTeamId: String(team.id),
      planxTeamSlug: team.slug,
      ...(accountName && { planxStripeAccountName: accountName }),
    },
  });

  await stripe.accounts.createPerson(account.id, {
    first_name: "Test",
    last_name: "Representative",
    dob: { day: 1, month: 1, year: 1901 },
    email,
    phone,
    address,
    relationship: {
      representative: true,
      director: true,
      executive: true,
      title: "Head of Planning",
    },
    // Simulates identity and proof of address checks passing
    verification: {
      document: { front: "file_identity_document_success" },
      additional_document: { front: "file_identity_document_success" },
    },
  });

  // Simulates the representative signing the directorship and representative declarations
  const declaration = {
    date: getUnixTime(new Date()),
    ip: attestation.ip,
    user_agent: attestation.userAgent,
  };

  // Stripe only accepts declarations on account updates, not creation - and they should follow the director being added
  await stripe.accounts.update(account.id, {
    company: {
      directorship_declaration: declaration,
      representative_declaration: declaration,
    },
  });

  return account.id;
};

/**
 * Single-use link to Stripe-hosted onboarding for an account
 * Link expiry sends the user to `refresh_url`, which starts the connect flow again and resumes the same account
 * A named account's name is passed on the URL
 * Docs: https://docs.stripe.com/api/account_links/create
 */
export const createOnboardingLink = async (
  accountId: string,
  teamSlug: string,
  accountName?: string,
): Promise<string> => {
  const connectUrl = `${process.env.API_URL_EXT}/stripe/connect/${teamSlug}`;
  const query = accountName
    ? `?${new URLSearchParams({ account: accountName })}`
    : "";

  const { url } = await stripe.accountLinks.create({
    account: accountId,
    type: "account_onboarding",
    refresh_url: `${connectUrl}${query}`,
    return_url: `${connectUrl}/return${query}`,
  });
  return url;
};

/**
 * Check if Stripe rejected the request (e.g. the account was deleted)
 */
export const isInvalidRequestError = (error: unknown): boolean =>
  error instanceof Stripe.errors.StripeInvalidRequestError;

/**
 * Confirm a stored account is still connected to our platform, and able to take payments
 *
 * This serves as an extra step to ensure that a payment can proceed, and we're not paying out to an unknown account
 *
 * Stripe refuses to retrieve an account which isn't connected to the platform (e.g. access was revoked)
 * Docs: https://docs.stripe.com/api/accounts/retrieve
 */
export const getPaymentCapabilities = async (
  accountId: string,
): Promise<Stripe.Account.Capabilities | null> => {
  try {
    const account = await stripe.accounts.retrieve(accountId);
    if (!account.charges_enabled) return null;

    return account.capabilities ?? {};
  } catch (error) {
    if (
      isInvalidRequestError(error) ||
      error instanceof Stripe.errors.StripePermissionError
    ) {
      return null;
    }
    throw error;
  }
};

/**
 * Retrieve a connected account, or null if it was deleted or its access to the platform revoked
 */
const retrieveConnectedAccount = async (
  accountId: string,
): Promise<Stripe.Account | null> => {
  try {
    return await stripe.accounts.retrieve(accountId);
  } catch (error) {
    if (
      isInvalidRequestError(error) ||
      error instanceof Stripe.errors.StripePermissionError
    ) {
      return null;
    }
    throw error;
  }
};

/**
 * How far a connected account is through Stripe onboarding and verification
 * An account can be connected (e.g. created during OAuth) before the council has given Stripe their details
 */
const deriveAccountStatus = (account: Stripe.Account): StripeAccountStatus => {
  if (account.charges_enabled) return "active";

  const outstanding = [
    ...(account.requirements?.currently_due ?? []),
    ...(account.requirements?.past_due ?? []),
  ];
  if (!account.details_submitted || outstanding.length) return "incomplete";

  // Details are submitted and nothing is due - Stripe is still verifying them
  return "pending";
};

export const getAccountStatus = async (
  accountId: string,
): Promise<StripeAccountStatus> => {
  const account = await retrieveConnectedAccount(accountId);
  return account ? deriveAccountStatus(account) : "unavailable";
};

/**
 * Onboarding status and branding of a connected account
 */
export const getAccountOverview = async (
  accountId: string,
): Promise<{
  accountStatus: StripeAccountStatus;
  branding: StripeAccountBranding | null;
}> => {
  const account = await retrieveConnectedAccount(accountId);
  if (!account) return { accountStatus: "unavailable", branding: null };

  return {
    accountStatus: deriveAccountStatus(account),
    branding: await getAccountBranding(account),
  };
};

/**
 * Stripe redirects to the account link `return_url` whether or not onboarding was finished
 * `details_submitted` tells us if the user actually completed it
 */
export const isOnboardingComplete = async (
  accountId: string,
): Promise<boolean> => {
  const account = await stripe.accounts.retrieve(accountId);
  return account.details_submitted;
};

/**
 * After successful oAuth connect, Stripe returns an auth code,
 * which we can exchange for an oauth token,
 * which also contains the Stripe account ID of the connected account
 */
export const exchangeCodeForAccountId = async (
  code: string,
): Promise<string> => {
  let token: Stripe.OAuthToken;
  try {
    token = await stripe.oauth.token({
      grant_type: "authorization_code",
      code,
    });
  } catch (error) {
    const message =
      error instanceof Stripe.errors.StripeError
        ? error.message
        : "Unknown error";
    throw new ServerError({
      status: 502,
      message: `Stripe OAuth token exchange failed: ${message}`,
      cause: error,
    });
  }

  if (!token.stripe_user_id) {
    throw new ServerError({
      status: 502,
      message:
        "Stripe OAuth token exchange did not return a connected account id",
    });
  }

  return token.stripe_user_id;
};

// Staging uses Stripe test mode keys, production uses live mode keys
export const getStripeMode = (): "test" | "live" =>
  process.env.APP_ENVIRONMENT === "production" ? "live" : "test";

/**
 * `team_stripe_accounts` stores separate columns per environment
 */
export const stripeAccountIdColumn = () =>
  getStripeMode() === "live"
    ? "production_stripe_account_id"
    : "staging_stripe_account_id";

/**
 * Accounts are identified by their name, which defaults to the team name
 * Without a name, match all of the team's accounts (an empty comparison matches every row)
 */
const stripeAccountNameFilter = (name?: string) => (name ? { _eq: name } : {});

export const saveStripeAccountId = async (
  teamId: number,
  accountId: string,
  name?: string,
): Promise<void> => {
  const column = stripeAccountIdColumn();

  await $api.client.request(
    gql`
      mutation SaveStripeAccountId($teamId: Int!, $accountId: String!, $name: String) {
        insert_team_stripe_accounts_one(
          object: { team_id: $teamId, name: $name, ${column}: $accountId }
          on_conflict: {
            constraint: team_stripe_accounts_team_id_name_key
            update_columns: [${column}]
          }
        ) {
          id
        }
        # Automatically populate team_settings.provider if currently empty
        # Migrations from GovPay are not automatic, and must be triggered by and Editor
        update_team_settings(
          where: {
            team_id: { _eq: $teamId }
            payment_provider: { _is_null: true }
          }
          _set: { payment_provider: "stripe" }
        ) {
          affected_rows
        }
      }
    `,
    { teamId, accountId, name: name ?? null },
  );
};

export const getStripeAccountId = async (
  teamId: number,
  name?: string,
): Promise<string | null> => {
  const column = stripeAccountIdColumn();

  const { stripeAccounts } = await $api.client.request<{
    stripeAccounts: { accountId: string | null }[];
  }>(
    gql`
      query GetStripeAccountId($teamId: Int!, $name: String_comparison_exp!) {
        stripeAccounts: team_stripe_accounts(
          where: { team_id: { _eq: $teamId }, name: $name }
        ) {
          accountId: ${column}
        }
      }
    `,
    { teamId, name: stripeAccountNameFilter(name) },
  );

  // Without a name, only a team with a single account can be resolved
  if (stripeAccounts.length !== 1) return null;

  return stripeAccounts[0].accountId;
};

/**
 * Whether platform admins have allowed the team to connect multiple Stripe accounts
 */
export const isMultipleStripeAccountsEnabled = async (
  teamId: number,
): Promise<boolean> => {
  const { teamSettings } = await $api.client.request<{
    teamSettings: { multipleStripeAccountsEnabled: boolean }[];
  }>(
    gql`
      query IsMultipleStripeAccountsEnabled($teamId: Int!) {
        teamSettings: team_settings(where: { team_id: { _eq: $teamId } }) {
          multipleStripeAccountsEnabled: multiple_stripe_accounts_enabled
        }
      }
    `,
    { teamId },
  );

  return Boolean(teamSettings[0]?.multipleStripeAccountsEnabled);
};

export interface StripeAccount {
  name: string;
  /** null if the account hasn't been connected in this environment */
  accountId: string | null;
}

export interface StripeAccountWithInvoiceDetails extends StripeAccount {
  /** only set when using named accounts, null if team invoice details are used */
  invoiceDetailsId: number | null;
}

/**
 * All of the team's accounts, sorted by name, with their account id for the current environment
 */
export const getStripeAccounts = async (
  teamId: number,
): Promise<StripeAccountWithInvoiceDetails[]> => {
  const column = stripeAccountIdColumn();

  const { stripeAccounts } = await $api.client.request<{
    stripeAccounts: (StripeAccount & {
      invoiceDetails: { id: number } | null;
    })[];
  }>(
    gql`
      query GetStripeAccounts($teamId: Int!) {
        stripeAccounts: team_stripe_accounts(
          where: { team_id: { _eq: $teamId } }
          order_by: { name: asc }
        ) {
          name
          accountId: ${column}
          invoiceDetails: invoice_details {
            id
          }
        }
      }
    `,
    { teamId },
  );

  return stripeAccounts.map(({ name, accountId, invoiceDetails }) => ({
    name,
    accountId,
    invoiceDetailsId: invoiceDetails?.id ?? null,
  }));
};

const govPaySecretColumn = () =>
  getStripeMode() === "live"
    ? "production_govpay_secret"
    : "staging_govpay_secret";

/**
 * Check whether the team was using GovPay before Stripe (i.e. do they have the secret configured)
 */
export const hasGovPayConfigured = async (teamId: number): Promise<boolean> => {
  const column = govPaySecretColumn();

  const { teamIntegrations } = await $api.client.request<{
    teamIntegrations: { id: number }[];
  }>(
    gql`
      query HasGovPayConfigured($teamId: Int!) {
        teamIntegrations: team_integrations(
          where: {
            team_id: { _eq: $teamId }
            ${column}: { _is_null: false }
          }
        ) {
          id
        }
      }
    `,
    { teamId },
  );

  return teamIntegrations.length > 0;
};

export const postStripeConnectedToSlack = async (
  teamSlug: string,
  accountId: string,
  accountName?: string,
): Promise<void> => {
  const environment = process.env.APP_ENVIRONMENT;
  if (environment !== "production" && environment !== "staging") return;

  try {
    // OAuth can connect a newly created account before the council has given Stripe their details
    const accountStatus = await getAccountStatus(accountId);
    const progress =
      accountStatus === "incomplete"
        ? "started but not finished onboarding"
        : "completed onboarding";

    const account = accountName
      ? `*${accountName}* Stripe account`
      : "Stripe account";

    await sendSlackMessage(
      `:link: *${teamSlug}* has connected their ${account} in *${getStripeMode()}* mode and ${progress} - \`${accountId}\``,
    );
  } catch (error) {
    console.error(
      "Failed to post Stripe connected notification to Slack",
      error,
    );
  }
};
