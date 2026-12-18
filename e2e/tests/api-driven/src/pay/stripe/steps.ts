import { strict as assert } from "node:assert";

import {
  After,
  type DataTable,
  Given,
  Then,
  When,
  World,
} from "@cucumber/cucumber";
import type { PaymentMetadata } from "@opensystemslab/planx-core/types";
import type Stripe from "stripe";

import { getStripeTestClient } from "../../../../shared/stripe/client.js";
import { completeStripeCheckoutSession } from "../../../../shared/stripe/completeCheckoutSession.js";
import { TEST_EMAIL } from "../../globalHelpers.js";
import {
  addTeamEditor,
  buildSessionWithFees,
  cleanup,
  type ConnectStatusResponse,
  connectStripeAccount,
  createCheckoutSession,
  type FeeCase,
  getConnectedAccountId,
  getConnectStatus,
  getExpectedPaymentMetadata,
  getInvoiceYear,
  getTeamInvoiceReference,
  resolvePayComponentMetadata,
  setupTeam,
  toFeeCase,
  validateSession,
  type ValidateSessionResponse,
  waitForDestinationPaymentMetadata,
  waitForPaymentInvoice,
  waitForStripeAuditTrail,
  waitForStripePaymentStatus,
} from "./helpers.js";

export class CustomWorld extends World {
  teamId!: number;
  userId!: number;
  flowId?: string;
  sessionId?: string;
  feeCase?: FeeCase;
  checkoutSessionId?: string;
  paymentIntent?: Stripe.PaymentIntent;
  validateSessionResponse?: ValidateSessionResponse;
  payComponentMetadata?: PaymentMetadata[];
  connectStatus?: ConnectStatusResponse;
}

After("@stripe", async function (this: CustomWorld) {
  await cleanup(this);
});

Given(
  "a team on Stripe with a connected account",
  async function (this: CustomWorld) {
    const { teamId, userId } = await setupTeam();
    this.teamId = teamId;
    this.userId = userId;

    await connectStripeAccount(teamId);
  },
);

Given(
  "a session with {string}",
  async function (this: CustomWorld, fee: string) {
    this.feeCase = toFeeCase(fee);
    const { flowId, sessionId } = await buildSessionWithFees({
      teamId: this.teamId,
      userId: this.userId,
      feeCase: this.feeCase,
    });
    this.flowId = flowId;
    this.sessionId = sessionId;
  },
);

Given(
  "the Pay component has metadata:",
  function (this: CustomWorld, table: DataTable) {
    this.payComponentMetadata = table.hashes().map(({ key, value, type }) => ({
      key,
      value,
      type: type as PaymentMetadata["type"],
    }));
  },
);

When(
  "the applicant pays via Stripe Checkout",
  { timeout: 30 * 1000 },
  async function (this: CustomWorld) {
    this.checkoutSessionId = await createCheckoutSession({
      flowId: this.flowId!,
      sessionId: this.sessionId!,
      metadata:
        this.payComponentMetadata &&
        resolvePayComponentMetadata({
          metadata: this.payComponentMetadata,
          feeCase: this.feeCase!,
        }),
    });
    this.paymentIntent = await completeStripeCheckoutSession(
      this.checkoutSessionId,
    );
  },
);

When(
  "the applicant pays via Stripe Checkout with a declined card",
  { timeout: 30 * 1000 },
  async function (this: CustomWorld) {
    this.checkoutSessionId = await createCheckoutSession({
      flowId: this.flowId!,
      sessionId: this.sessionId!,
    });
    this.paymentIntent = await completeStripeCheckoutSession(
      this.checkoutSessionId,
      "declined",
    );
  },
);

When(
  "the applicant leaves Stripe Checkout without paying",
  async function (this: CustomWorld) {
    this.checkoutSessionId = await createCheckoutSession({
      flowId: this.flowId!,
      sessionId: this.sessionId!,
    });
  },
);

When(
  "the applicant starts a Stripe Checkout",
  async function (this: CustomWorld) {
    this.checkoutSessionId = await createCheckoutSession({
      flowId: this.flowId!,
      sessionId: this.sessionId!,
    });
  },
);

When(
  "the applicant returns to their saved session",
  async function (this: CustomWorld) {
    this.validateSessionResponse = await validateSession(this.sessionId!);
  },
);

When(
  "the applicant retries with a valid card",
  { timeout: 30 * 1000 },
  async function (this: CustomWorld) {
    this.paymentIntent = await completeStripeCheckoutSession(
      this.checkoutSessionId!,
    );
  },
);

Then(
  "the payment is a destination charge to the council's connected account",
  function (this: CustomWorld) {
    const { status, on_behalf_of, transfer_data, metadata } =
      this.paymentIntent!;

    assert.equal(status, "succeeded");
    assert.equal(on_behalf_of, getConnectedAccountId());
    assert.equal(transfer_data?.destination, getConnectedAccountId());
    assert.equal(metadata.sessionId, this.sessionId);
  },
);

Then(
  "the applicant is charged {int} pence",
  function (this: CustomWorld, amount: number) {
    assert.equal(this.paymentIntent!.amount, amount);
  },
);

Then(
  "PlanX keeps {int} pence as the application fee",
  function (this: CustomWorld, applicationFee: number) {
    assert.equal(this.paymentIntent!.application_fee_amount, applicationFee);
  },
);

Then(
  "the payment status audit trail is:",
  { timeout: 30 * 1000 },
  async function (this: CustomWorld, table: DataTable) {
    const stripeIds: Record<string, string | undefined> = {
      "Checkout Session": this.checkoutSessionId,
      PaymentIntent: this.paymentIntent?.id,
    };

    const expected = Object.fromEntries(
      table.hashes().map(({ status, keyedBy }) => {
        const stripeId = stripeIds[keyedBy];
        assert.ok(stripeId, `No ${keyedBy} id for this scenario`);
        return [status, stripeId];
      }),
    );

    await waitForStripeAuditTrail({
      sessionId: this.sessionId!,
      expected,
    });
  },
);

Then(
  "the succeeded payment status records the amount, fee breakdown and metadata",
  { timeout: 30 * 1000 },
  async function (this: CustomWorld) {
    const { stripePaymentId, amount, feeBreakdown, metadata } =
      await waitForStripePaymentStatus({
        sessionId: this.sessionId!,
        stripeStatus: "succeeded",
      });

    assert.equal(stripePaymentId, this.paymentIntent!.id);
    assert.equal(amount, this.paymentIntent!.amount);
    assert.equal(
      feeBreakdown?.amount.payable,
      this.paymentIntent!.amount / 100,
    );
    assert.equal(metadata?.sessionId, this.sessionId);
  },
);

Then(
  "the payer is invoiced under the team's reference",
  { timeout: 30 * 1000 },
  async function (this: CustomWorld) {
    const payerInvoices = await waitForPaymentInvoice({
      paymentIntentId: this.paymentIntent!.id,
      kind: "payer_invoice",
    });
    assert.equal(payerInvoices.length, 1);

    const { invoiceNumber, issuedAt } = payerInvoices[0]!;
    const reference = await getTeamInvoiceReference(this.teamId);
    const expectedPrefix = `PX-${getInvoiceYear(issuedAt)}-INV-${reference}-`;

    assert.ok(
      invoiceNumber.startsWith(expectedPrefix),
      `Expected invoice number ${invoiceNumber} to start with ${expectedPrefix}`,
    );
  },
);

Given("I am an editor for the team", async function (this: CustomWorld) {
  await addTeamEditor({ userId: this.userId, teamId: this.teamId });
});

When(
  "I check the team's Stripe Connect status",
  async function (this: CustomWorld) {
    this.connectStatus = await getConnectStatus(TEST_EMAIL);
  },
);

Then(
  "the team's account is reported as connected",
  function (this: CustomWorld) {
    const { connected, accountId, accountStatus, mode } = this.connectStatus!;

    assert.equal(connected, true);
    assert.equal(accountId, getConnectedAccountId());
    assert.equal(accountStatus, "active");
    assert.equal(mode, "test");
  },
);

Then(
  "the status does not list the team's accounts",
  function (this: CustomWorld) {
    assert.equal("accounts" in this.connectStatus!, false);
  },
);

Then(
  "reconciliation is skipped as a payment has started",
  function (this: CustomWorld) {
    const { message, changesFound, reconciledSessionData } =
      this.validateSessionResponse!;

    assert.equal(message, "Payment process initiated, skipping reconciliation");
    assert.equal(changesFound, null);
    assert.deepEqual(reconciledSessionData, {
      id: this.sessionId,
      breadcrumbs: {},
    });
  },
);

Then(
  "the session is reconciled with no content changes",
  function (this: CustomWorld) {
    const { message, changesFound } = this.validateSessionResponse!;

    assert.equal(message, "No content changes since last save point");
    assert.equal(changesFound, false);
  },
);

Then(
  "the payment records the Pay component's metadata and the PlanX session",
  function (this: CustomWorld) {
    assert.deepEqual(
      this.paymentIntent!.metadata,
      getExpectedPaymentMetadata({ sessionId: this.sessionId! }),
    );
  },
);

Then(
  "the payment has {string} metadata of {string}",
  function (this: CustomWorld, key: string, value: string) {
    assert.equal(this.paymentIntent!.metadata[key], value);
  },
);

Then(
  "the council's payment has the same metadata",
  { timeout: 30 * 1000 },
  async function (this: CustomWorld) {
    const destinationMetadata = await waitForDestinationPaymentMetadata(
      this.paymentIntent!.id,
    );
    assert.deepEqual(destinationMetadata, this.paymentIntent!.metadata);
  },
);

Then(
  "the Checkout Session offers {string}",
  async function (this: CustomWorld, methods: string) {
    const { payment_method_types } =
      await getStripeTestClient().checkout.sessions.retrieve(
        this.checkoutSessionId!,
      );

    assert.deepEqual(
      [...payment_method_types].sort(),
      methods.split(", ").sort(),
    );
  },
);
