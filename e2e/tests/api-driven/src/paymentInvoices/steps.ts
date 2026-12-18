import { strict as assert } from "node:assert";

import type { DataTable } from "@cucumber/cucumber";
import { After, Before, Given, Then, When, World } from "@cucumber/cucumber";

import type { InvoiceKind } from "./helpers.js";
import {
  cleanup,
  getInvoiceNumbers,
  reserveInvoice,
  setupTeam,
} from "./helpers.js";

export class CustomWorld extends World {
  teamId!: number;
  teamIds!: number[];
  invoiceNumbers!: (string | null)[];
}

Before<CustomWorld>("@payment-invoices", function () {
  this.teamIds = [];
  this.invoiceNumbers = [];
});

After<CustomWorld>("@payment-invoices", async function () {
  await cleanup(this.teamIds);
});

Given<CustomWorld>(
  "a team with slug {string} and reference code {string}",
  async function (slug: string, referenceCode: string) {
    this.teamId = await setupTeam({ slug, referenceCode });
    this.teamIds.push(this.teamId);
  },
);

Given<CustomWorld>(
  "a team with slug {string} and no reference code",
  async function (slug: string) {
    this.teamId = await setupTeam({ slug });
    this.teamIds.push(this.teamId);
  },
);

When<CustomWorld>(
  "the team invoices these payments:",
  async function (table: DataTable) {
    for (const { payment, kind } of table.hashes()) {
      const invoiceNumber = await reserveInvoice({
        teamId: this.teamId,
        kind: kind as InvoiceKind,
        stripePaymentIntentId: payment,
      });
      this.invoiceNumbers.push(invoiceNumber);
    }
  },
);

Then<CustomWorld>("the invoice numbers are:", function (table: DataTable) {
  // An empty cell means the payment was already invoiced, so no invoice was created
  const expected = table.hashes().map((row) => row["invoice number"] || null);
  assert.deepEqual(this.invoiceNumbers, expected);
});

Then<CustomWorld>(
  "payment {string} has one {string}, numbered {string}",
  async function (payment: string, kind: string, invoiceNumber: string) {
    const invoiceNumbers = await getInvoiceNumbers(
      payment,
      kind as InvoiceKind,
    );
    assert.deepEqual(invoiceNumbers, [invoiceNumber]);
  },
);
