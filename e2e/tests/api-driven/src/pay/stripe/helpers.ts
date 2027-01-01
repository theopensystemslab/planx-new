import assert from "node:assert";
import { isDeepStrictEqual } from "node:util";

import { formatStripeMetadata } from "@opensystemslab/planx-core";
import type {
  FeeBreakdown,
  PaymentMetadata,
} from "@opensystemslab/planx-core/types";
import axios from "axios";
import { gql } from "graphql-tag";
import type Stripe from "stripe";

import { poll } from "../../../../shared/poll.js";
import { getStripeTestClient } from "../../../../shared/stripe/client.js";
import { getCheckoutSessionId } from "../../../../shared/stripe/completeCheckoutSession.js";
import { $admin } from "../../client.js";
import {
  createFlow,
  createTeam,
  createUser,
  TEST_EMAIL,
} from "../../globalHelpers.js";
import { buildJWT } from "../../jwt.js";
import type { CustomWorld } from "./steps.js";

const TEAM_SLUG = "e2e-stripe";

const DEFAULT_METADATA = {
  flow: "stripe-split-test",
  source: "PlanX",
  paidViaInviteToPay: "false",
};

/**
 * Session passports for each fee shape
 */
const feePassports = {
  // Statutory fees are never VAT-able, only the service charge is
  "a statutory fee": {
    "application.fee.calculated": 258,
    "application.fee.serviceCharge": 40,
    "application.fee.serviceCharge.VAT": 8,
    "application.fee.payable": 306,
    "application.fee.payable.VAT": 8,
  },
  // Discretionary fees (e.g. pre-application advice) carry VAT on the council's fee too
  "a discretionary fee": {
    "application.fee.calculated": 400,
    "application.fee.calculated.VAT": 80,
    "application.fee.serviceCharge": 40,
    "application.fee.serviceCharge.VAT": 8,
    "application.fee.payable": 528,
    "application.fee.payable.VAT": 88,
  },
  "a Fast Track fee": {
    "application.fee.calculated": 258,
    "application.fee.fastTrack": 150,
    "application.fee.fastTrack.VAT": 30,
    "application.fee.serviceCharge": 40,
    "application.fee.serviceCharge.VAT": 8,
    "application.fee.payable": 486,
    "application.fee.payable.VAT": 38,
  },
  "a reduced fee": {
    "application.fee.calculated": 258,
    "application.fee.reduction.alternative": ["true"],
    "application.fee.serviceCharge": 40,
    "application.fee.serviceCharge.VAT": 8,
    "application.fee.payable": 177,
    "application.fee.payable.VAT": 8,
  },
  "a householder fee": {
    "application.fee.calculated": 528,
    "application.fee.serviceCharge": 40,
    "application.fee.serviceCharge.VAT": 8,
    "application.fee.payable": 576,
    "application.fee.payable.VAT": 8,
  },
  "a fee of £600": {
    "application.fee.calculated": 552,
    "application.fee.serviceCharge": 40,
    "application.fee.serviceCharge.VAT": 8,
    "application.fee.payable": 600,
    "application.fee.payable.VAT": 8,
  },
};

export type FeeCase = keyof typeof feePassports;

export function toFeeCase(fee: string): FeeCase {
  assert(fee in feePassports, `No fee passport for "${fee}"`);
  return fee as FeeCase;
}

export function getConnectedAccountId(): string {
  const accountId = process.env.STRIPE_CONNECT_ACCOUNT_ID_E2E;
  assert(accountId, "STRIPE_CONNECT_ACCOUNT_ID_E2E must be set");
  return accountId;
}

export async function setupTeam() {
  const teamId = await createTeam({
    name: "E2E Stripe Test Team",
    slug: TEAM_SLUG,
  });
  const userId = await createUser();
  return { teamId, userId };
}

export async function connectStripeAccount(teamId: number) {
  await $admin.client.request(
    gql`
      mutation SetupStripeE2E($teamId: Int!, $stripeAccountId: String!) {
        insert_team_stripe_accounts_one(
          object: {
            team_id: $teamId
            staging_stripe_account_id: $stripeAccountId
          }
          on_conflict: {
            constraint: team_stripe_accounts_team_id_name_key
            update_columns: [staging_stripe_account_id]
          }
        ) {
          id
        }
        update_team_settings(
          where: { team_id: { _eq: $teamId } }
          _set: { payment_provider: "stripe" }
        ) {
          affected_rows
        }
      }
    `,
    { teamId, stripeAccountId: getConnectedAccountId() },
  );
}

export async function buildSessionWithFees({
  teamId,
  userId,
  feeCase,
}: {
  teamId: number;
  userId: number;
  feeCase: FeeCase;
}) {
  const flowId = await createFlow({
    teamId,
    userId,
    slug: "stripe-split-test",
    name: "Stripe split test",
  });
  const sessionId = await createSessionWithFees({ flowId, feeCase });
  return { flowId, sessionId };
}

export function createSessionWithFees({
  flowId,
  feeCase,
}: {
  flowId: string;
  feeCase: FeeCase;
}): Promise<string> {
  return $admin.session.create({
    flowId,
    data: { breadcrumbs: {}, passport: { data: feePassports[feeCase] } },
    email: TEST_EMAIL,
  });
}

/**
 * Create a Checkout Session via the PlanX API
 */
export async function createCheckoutSession({
  flowId,
  sessionId,
  metadata,
}: {
  flowId: string;
  sessionId: string;
  metadata?: Record<string, string>;
}): Promise<string> {
  const { data } = await axios.post<{ url: string }>(
    `${process.env.API_URL_EXT}/stripe/checkout-session/${TEAM_SLUG}`,
    {
      sessionId,
      flowId,
      metadata: { ...DEFAULT_METADATA, ...metadata },
    },
  );

  return getCheckoutSessionId(data.url);
}

export interface ValidateSessionResponse {
  message: string;
  changesFound: boolean | null;
  reconciledSessionData: Record<string, unknown>;
}

/**
 * Called when an applicant returns to their saved session via a "Resume" link
 */
export async function validateSession(
  sessionId: string,
): Promise<ValidateSessionResponse> {
  const { data } = await axios.post<ValidateSessionResponse>(
    `${process.env.API_URL_EXT}/validate-session`,
    { payload: { sessionId, email: TEST_EMAIL } },
  );
  return data;
}

export function resolvePayComponentMetadata({
  metadata,
  feeCase,
}: {
  metadata: PaymentMetadata[];
  feeCase: FeeCase;
}): Record<string, string> {
  return formatStripeMetadata({
    metadata,
    userPassport: { data: feePassports[feeCase] },
    paidViaInviteToPay: false,
  });
}

export function getExpectedPaymentMetadata({
  sessionId,
}: {
  sessionId: string;
}): Record<string, string> {
  return {
    ...DEFAULT_METADATA,
    sessionId,
    origin: process.env.API_URL_EXT!,
  };
}

/**
 * The payment transferred to the council's connected account
 * Follow the PaymentIntent -> charge -> transfer -> destination payment thread
 */
async function getDestinationPayment(
  paymentIntentId: string,
): Promise<Stripe.Charge | undefined> {
  const stripe = getStripeTestClient();

  const { latest_charge } = await stripe.paymentIntents.retrieve(
    paymentIntentId,
    { expand: ["latest_charge.transfer"] },
  );
  if (!latest_charge || typeof latest_charge === "string") return;

  const { transfer } = latest_charge;
  if (!transfer || typeof transfer === "string") return;

  const destinationPaymentId =
    typeof transfer.destination_payment === "string"
      ? transfer.destination_payment
      : transfer.destination_payment?.id;
  if (!destinationPaymentId) return;

  return stripe.charges.retrieve(
    destinationPaymentId,
    {},
    { stripeAccount: getConnectedAccountId() },
  );
}

/**
 * Metadata is copied onto the destination payment by the transfer.created webhook
 * We have to poll for this as a simple query will not work here
 */
export async function waitForDestinationPaymentMetadata(
  paymentIntentId: string,
): Promise<Stripe.Metadata> {
  const destinationPayment = await poll({
    fetch: () => getDestinationPayment(paymentIntentId),
    until: (payment) => Boolean(payment?.metadata.sessionId),
    describeTimeout: (payment) => {
      const found = payment
        ? `destination payment ${payment.id} with metadata ${JSON.stringify(payment.metadata)}`
        : "no destination payment";
      return `No metadata on the destination payment for PaymentIntent ${paymentIntentId} (found: ${found})`;
    },
  });
  return destinationPayment!.metadata;
}

export interface StripePaymentStatus {
  stripeStatus: string;
  stripePaymentId: string;
  amount: number;
  feeBreakdown: FeeBreakdown | null;
  metadata: Record<string, string> | null;
}

export async function getStripePaymentStatuses(
  sessionId: string,
): Promise<StripePaymentStatus[]> {
  const { paymentStatuses } = await $admin.client.request<{
    paymentStatuses: StripePaymentStatus[];
  }>(
    gql`
      query GetStripePaymentStatuses($sessionId: uuid!) {
        paymentStatuses: payment_status(
          where: {
            session_id: { _eq: $sessionId }
            stripe_status: { _is_null: false }
          }
        ) {
          stripeStatus: stripe_status
          stripePaymentId: stripe_payment_id
          amount
          feeBreakdown: fee_breakdown
          metadata: stripe_metadata
        }
      }
    `,
    { sessionId },
  );
  return paymentStatuses;
}

/**
 * Payment statuses are written by Stripe webhooks, so arrive after the payment completes
 * We have to poll for these, a simple query will not work
 */
export async function waitForStripePaymentStatus({
  sessionId,
  stripeStatus,
}: {
  sessionId: string;
  stripeStatus: string;
}): Promise<StripePaymentStatus> {
  const findMatch = (rows: StripePaymentStatus[]) =>
    rows.find((row) => row.stripeStatus === stripeStatus);

  const rows = await poll({
    fetch: () => getStripePaymentStatuses(sessionId),
    until: (rows) => Boolean(findMatch(rows)),
    describeTimeout: (rows) => {
      const found = rows.map((row) => row.stripeStatus).join(", ") || "none";
      return `No "${stripeStatus}" payment status for session ${sessionId} (found: ${found})`;
    },
  });
  return findMatch(rows)!;
}

const toAuditTrail = (rows: StripePaymentStatus[]): Record<string, string> =>
  Object.fromEntries(
    rows.map(({ stripeStatus, stripePaymentId }) => [
      stripeStatus,
      stripePaymentId,
    ]),
  );

/**
 * Wait until a session's Stripe payment statuses exactly match the expected audit trail
 *
 * Order is ignored, as Stripe does not guarantee webhook delivery order
 * Docs: https://docs.stripe.com/webhooks#event-ordering
 */
export async function waitForStripeAuditTrail({
  sessionId,
  expected,
}: {
  sessionId: string;
  expected: Record<string, string>;
}): Promise<void> {
  await poll({
    fetch: () => getStripePaymentStatuses(sessionId),
    until: (rows) =>
      // Checking the length catches duplicate rows
      rows.length === Object.keys(expected).length &&
      isDeepStrictEqual(toAuditTrail(rows), expected),
    describeTimeout: (rows) =>
      `Payment status audit trail for session ${sessionId} did not match.\n` +
      `Expected: ${JSON.stringify(expected)}\n` +
      `Found (${rows.length} rows): ${JSON.stringify(toAuditTrail(rows))}`,
  });
}

export interface PaymentInvoice {
  kind: "payer_invoice" | "council_invoice";
  invoiceNumber: string;
  issuedAt: string;
}

export async function getPaymentInvoices(
  paymentIntentId: string,
): Promise<PaymentInvoice[]> {
  const { invoices } = await $admin.client.request<{
    invoices: PaymentInvoice[];
  }>(
    gql`
      query GetPaymentInvoices($paymentIntentId: String!) {
        invoices: payment_invoices(
          where: { stripe_payment_intent_id: { _eq: $paymentIntentId } }
        ) {
          kind
          invoiceNumber: invoice_number
          issuedAt: issued_at
        }
      }
    `,
    { paymentIntentId },
  );
  return invoices;
}

/**
 * Invoices are created by the payment_status event trigger after the payment succeeds
 * We have to poll for these, a simple query will not work
 */
export async function waitForPaymentInvoice({
  paymentIntentId,
  kind,
}: {
  paymentIntentId: string;
  kind: PaymentInvoice["kind"];
}): Promise<PaymentInvoice[]> {
  const ofKind = (rows: PaymentInvoice[]) =>
    rows.filter((row) => row.kind === kind);

  const rows = await poll({
    fetch: () => getPaymentInvoices(paymentIntentId),
    until: (rows) => ofKind(rows).length > 0,
    describeTimeout: (rows) => {
      const found = rows.map((row) => row.kind).join(", ") || "none";
      return `No ${kind} for PaymentIntent ${paymentIntentId} (found: ${found})`;
    },
  });
  return ofKind(rows);
}

/**
 * The reference an invoice is numbered under, as set_payment_invoice_number resolves it for the team's main account
 */
export async function getTeamInvoiceReference(teamId: number): Promise<string> {
  const { team } = await $admin.client.request<{
    team: { slug: string; settings: { referenceCode: string | null } | null };
  }>(
    gql`
      query GetTeamInvoiceReference($teamId: Int!) {
        team: teams_by_pk(id: $teamId) {
          slug
          settings: team_settings {
            referenceCode: reference_code
          }
        }
      }
    `,
    { teamId },
  );
  return team.settings?.referenceCode?.trim() || team.slug.toUpperCase();
}

/**
 * Invoice numbers use the year the payment succeeded, in UK time
 */
export const getInvoiceYear = (issuedAt: string): string =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    year: "numeric",
  }).format(new Date(issuedAt));

export async function addTeamEditor({
  userId,
  teamId,
}: {
  userId: number;
  teamId: number;
}) {
  await $admin.team.addMember({ userId, teamId, role: "teamEditor" });
}

export interface ConnectStatusResponse {
  connected: boolean;
  accountId: string | null;
  accountStatus: string | null;
  mode: "test" | "live";
  accounts?: unknown[];
}

/**
 * Called by the Editor's team payments settings page
 */
export async function getConnectStatus(
  email: string,
): Promise<ConnectStatusResponse> {
  const jwt = await buildJWT(email);
  assert(jwt, `Unable to generate JWT for ${email}`);

  const { data } = await axios.get<ConnectStatusResponse>(
    `${process.env.API_URL_EXT}/stripe/connect/${TEAM_SLUG}/status`,
    { headers: { Authorization: `Bearer ${jwt}` } },
  );
  return data;
}

export async function cleanup({
  teamId,
  userId,
  flowId,
  sessionId,
}: CustomWorld) {
  if (sessionId) await $admin.session._destroy(sessionId);
  if (flowId) await $admin.flow._destroy(flowId);
  // Team membership would block deleting the user or team
  if (userId && teamId) await $admin.team.removeMember({ userId, teamId });
  if (userId) await $admin.user._destroy(userId);
  if (teamId) {
    // Invoices must outlive their team, so payment_invoices blocks deleting it - remove any created by the tests first
    await $admin.client.request(
      gql`
        mutation DeleteTeamPaymentInvoices($teamId: Int!) {
          delete_payment_invoices(where: { team_id: { _eq: $teamId } }) {
            affected_rows
          }
        }
      `,
      { teamId },
    );
    await $admin.team._destroy(teamId);
  }
}
