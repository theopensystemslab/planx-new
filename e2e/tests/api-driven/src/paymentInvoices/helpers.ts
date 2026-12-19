import axios from "axios";
import { gql } from "graphql-tag";

import { $admin, targetURL } from "../client.js";
import { createTeam } from "../globalHelpers.js";

export const TEAM_SLUG = "e2e-payment-invoices";
export const REFERENCE_CODE = "E2EPI";
export const TEAM_WITHOUT_REFERENCE_CODE_SLUG = "e2e-payment-invoices-no-ref";

export type InvoiceKind = "payer_invoice" | "council_invoice";

/**
 * Keeps a static year on the invoice numbers
 */
const ISSUED_AT = "2026-06-15T12:00:00.000Z";

const INVOICE_NUMBER_PREFIXES = [
  REFERENCE_CODE,
  TEAM_WITHOUT_REFERENCE_CODE_SLUG.toUpperCase(),
].flatMap((reference) => [
  `PX-2026-INV-${reference}`,
  `OSL-2026-INV-${reference}`,
]);

export async function setupTeam({
  slug,
  referenceCode,
}: {
  slug: string;
  referenceCode?: string;
}) {
  return createTeam({
    name: `Team ${slug}`,
    slug,
    settings: { homepage: "http://www.planx.uk", referenceCode },
  });
}

/**
 * Record an invoice as the API does - a retry for the same payment and kind does nothing
 *
 * Returns the new invoice number, or null if the payment was already invoiced
 */
export async function reserveInvoice({
  teamId,
  kind,
  stripePaymentIntentId,
}: {
  teamId: number;
  kind: InvoiceKind;
  stripePaymentIntentId: string;
}): Promise<string | null> {
  const { reserved } = await $admin.client.request<{
    reserved: { invoiceNumber: string } | null;
  }>(
    gql`
      mutation ReservePaymentInvoiceE2E(
        $invoice: payment_invoices_insert_input!
      ) {
        reserved: insert_payment_invoices_one(
          object: $invoice
          on_conflict: {
            constraint: payment_invoices_stripe_payment_intent_id_kind_key
            update_columns: []
          }
        ) {
          invoiceNumber: invoice_number
        }
      }
    `,
    {
      invoice: {
        kind,
        stripe_payment_intent_id: stripePaymentIntentId,
        session_id: crypto.randomUUID(),
        flow_id: crypto.randomUUID(),
        team_id: teamId,
        issued_at: ISSUED_AT,
        net: 100,
        vat: 20,
        total: 120,
      },
    },
  );
  return reserved?.invoiceNumber ?? null;
}

export async function getInvoiceNumbers(
  stripePaymentIntentId: string,
  kind: InvoiceKind,
): Promise<string[]> {
  const { invoices } = await $admin.client.request<{
    invoices: { invoiceNumber: string }[];
  }>(
    gql`
      query GetPaymentInvoicesE2E(
        $stripePaymentIntentId: String!
        $kind: String!
      ) {
        invoices: payment_invoices(
          where: {
            stripe_payment_intent_id: { _eq: $stripePaymentIntentId }
            kind: { _eq: $kind }
          }
        ) {
          invoiceNumber: invoice_number
        }
      }
    `,
    { stripePaymentIntentId, kind },
  );
  return invoices.map(({ invoiceNumber }) => invoiceNumber);
}

export async function cleanup(teamIds: number[]) {
  // Invoices must outlive their team, so payment_invoices blocks deleting it - remove any created by the tests first
  await $admin.client.request(
    gql`
      mutation DeletePaymentInvoicesE2E($teamIds: [Int!]!) {
        delete_payment_invoices(where: { team_id: { _in: $teamIds } }) {
          affected_rows
        }
      }
    `,
    { teamIds },
  );
  for (const teamId of teamIds) {
    await $admin.team._destroy(teamId);
  }
  await resetInvoiceNumberSequences();
}

/**
 * Restart the tests' invoice numbering at 1, so each scenario sees the numbers a new team would
 *
 * Docs: https://hasura.io/docs/2.0/api-reference/schema-api/run-sql/
 */
async function resetInvoiceNumberSequences() {
  const prefixes = INVOICE_NUMBER_PREFIXES.map((prefix) => `'${prefix}'`);
  await axios.post(
    targetURL.replace("/v1/graphql", "/v2/query"),
    {
      type: "run_sql",
      args: {
        sql: `DELETE FROM invoice_number_sequences WHERE prefix IN (${prefixes.join(", ")})`,
      },
    },
    {
      headers: {
        "x-hasura-admin-secret": process.env.HASURA_GRAPHQL_ADMIN_SECRET!,
      },
    },
  );
}
