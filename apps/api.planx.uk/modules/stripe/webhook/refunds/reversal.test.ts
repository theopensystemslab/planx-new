import Stripe from "stripe";
import supertest from "supertest";

import app from "../../../../server.js";
import { queryMock } from "../../../../tests/graphqlQueryMock.js";
import * as slackUtils from "../../../slack/utils.js";
import { stripe } from "../../client.js";
import { STRIPE_WEBHOOK_ENDPOINT } from "../../routes.js";
import {
  expandedCharge,
  FLOW_ID,
  FLOW_NAME,
  mockSessionLookup,
  paymentIntent,
  TEAM_NAME,
  TEAM_SLUG,
  transfer,
} from "../test/mocks.js";
import { sign } from "../test/utils.js";

const SESSION_ID = paymentIntent.metadata.sessionId;
const REVERSAL_ID = "trr_test_123";
const REFUND_ID = "re_test_123";

const councilReversal = (overrides: Record<string, unknown> = {}) => ({
  id: REVERSAL_ID,
  object: "transfer_reversal",
  amount: 14000,
  destination_payment_refund: "pyr_test_123",
  source_refund: null,
  transfer: transfer.id,
  ...overrides,
});

const transferReversedEvent = (
  reversals: Record<string, unknown>[] = [councilReversal()],
  transferOverrides: Record<string, unknown> = {},
) =>
  sign({
    id: "evt_transfer_reversed",
    type: "transfer.reversed",
    data: {
      object: {
        ...transfer,
        reversals: { object: "list", data: reversals, has_more: false },
        ...transferOverrides,
      },
    },
  });

const post = ({ payload, signature }: { payload: string; signature: string }) =>
  supertest(app)
    .post(STRIPE_WEBHOOK_ENDPOINT)
    .set("Content-Type", "application/json")
    .set("stripe-signature", signature)
    .send(payload);

const mockCharge = (payment_intent: unknown = paymentIntent) =>
  vi.spyOn(stripe.charges, "retrieve").mockResolvedValue({
    ...expandedCharge,
    payment_intent,
  } as unknown as Stripe.Response<Stripe.Charge>);

const mockGraphQL = (name: string, data: Record<string, unknown>) =>
  queryMock.mockQuery({ name, matchOnVariables: false, data });

const mockReversalInsert = (affectedRows = 1) =>
  mockGraphQL("InsertTransferReversal", {
    insert_payment_refunds: { affected_rows: affectedRows },
  });

const mockReversalRecorded = (isRecorded = false) =>
  mockGraphQL("GetPaymentRefundByTransferReversal", {
    refunds: isRecorded ? [{ id: "0b6f1c2e-8a4d-4b8e-9a52-6c3b1f0d7e21" }] : [],
  });

const refund = (overrides: Record<string, unknown> = {}) => ({
  id: REFUND_ID,
  object: "refund",
  amount: 14000,
  status: "succeeded",
  payment_intent: paymentIntent.id,
  metadata: { transferReversalId: REVERSAL_ID, sessionId: SESSION_ID },
  ...overrides,
});

const mockExistingRefunds = (refunds: Record<string, unknown>[] = []) =>
  vi.spyOn(stripe.refunds, "list").mockResolvedValue({
    object: "list",
    data: refunds,
    has_more: false,
  } as unknown as Stripe.Response<Stripe.ApiList<Stripe.Refund>>);

const mockRefundCreate = (overrides: Record<string, unknown> = {}) =>
  vi
    .spyOn(stripe.refunds, "create")
    .mockResolvedValue(
      refund(overrides) as unknown as Stripe.Response<Stripe.Refund>,
    );

const graphQLCalls = (name: string) =>
  queryMock.getCalls().filter((call) => call.id === name);

const slackText = () =>
  vi
    .mocked(slackUtils.sendSlackMessage)
    .mock.calls.map(([message]) => (message as { text: string }).text);

beforeEach(() => {
  vi.stubEnv("APP_ENVIRONMENT", "production");
  mockSessionLookup();
  vi.spyOn(slackUtils, "sendSlackMessage").mockResolvedValue(undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("a council refunding a payment in their Stripe Dashboard (transfer.reversed)", () => {
  beforeEach(() => {
    mockCharge();
    mockReversalRecorded();
    mockReversalInsert();
    mockExistingRefunds();
    mockRefundCreate();
  });

  const ALERT_DETAILS = [
    `Council: ${TEAM_NAME}`,
    `Service: ${FLOW_NAME}`,
    `Session: ${SESSION_ID}`,
    "Returned to PlanX: £140.00 of £145.00",
    `Payment: ${paymentIntent.id}`,
    `Transfer reversal: ${REVERSAL_ID}`,
  ];

  it("refunds the payer the amount the council returned", async () => {
    await post(transferReversedEvent()).expect(200);

    expect(stripe.charges.retrieve).toHaveBeenCalledWith(
      transfer.source_transaction,
      { expand: ["payment_intent"] },
    );
    expect(stripe.refunds.create).toHaveBeenCalledWith(
      {
        payment_intent: paymentIntent.id,
        amount: 14000,
        metadata: { transferReversalId: REVERSAL_ID, sessionId: SESSION_ID },
      },
      { idempotencyKey: `refund-for-reversal-${REVERSAL_ID}` },
    );
  });

  it("records the reversal with the refund", async () => {
    await post(transferReversedEvent()).expect(200);

    expect(graphQLCalls("InsertTransferReversal")).toHaveLength(1);
    expect(graphQLCalls("InsertTransferReversal")[0].variables).toEqual({
      sessionId: SESSION_ID,
      flowId: FLOW_ID,
      teamSlug: TEAM_SLUG,
      paymentIntentId: paymentIntent.id,
      transferReversalId: REVERSAL_ID,
      amount: 14000,
      refundId: REFUND_ID,
      refundedAmount: 14000,
      status: "succeeded",
    });
  });

  it("records a refund which is still pending, e.g. Bacs Direct Debit", async () => {
    mockRefundCreate({ status: "pending" });

    await post(transferReversedEvent()).expect(200);

    expect(graphQLCalls("InsertTransferReversal")[0].variables).toMatchObject({
      status: "pending",
    });
  });

  it("alerts PlanX on Slack that the payer was refunded", async () => {
    await post(transferReversedEvent()).expect(200);

    expect(slackUtils.sendSlackMessage).toHaveBeenCalledWith(
      expect.objectContaining({ channel: "#planx-notifications-internal" }),
    );
    expect(slackText()).toEqual([
      [
        `:leftwards_arrow_with_hook: *Council refunded a Stripe payment - payer refunded automatically* [${TEAM_SLUG}]`,
        ...ALERT_DETAILS,
        `Refund: ${REFUND_ID} (£140.00, succeeded)`,
      ].join("\n"),
    ]);
  });

  it("reuses a refund already made for the reversal, which wasn't recorded", async () => {
    mockExistingRefunds([
      refund({ id: "re_other", metadata: {} }),
      refund({ id: "re_earlier" }),
    ]);

    await post(transferReversedEvent()).expect(200);

    expect(stripe.refunds.list).toHaveBeenCalledWith({
      payment_intent: paymentIntent.id,
      limit: 100,
    });
    expect(stripe.refunds.create).not.toHaveBeenCalled();
    expect(graphQLCalls("InsertTransferReversal")[0].variables).toMatchObject({
      refundId: "re_earlier",
    });
  });

  it("records the reversal as awaiting a refund, and alerts PlanX, when Stripe refuses the refund", async () => {
    vi.spyOn(stripe.refunds, "create").mockRejectedValue(
      new Stripe.errors.StripeInvalidRequestError({
        message: "Charge ch_test_123 has been disputed.",
      }),
    );

    await post(transferReversedEvent()).expect(200);

    expect(graphQLCalls("InsertTransferReversal")[0].variables).toMatchObject({
      refundId: null,
      refundedAmount: null,
      status: "awaiting_refund",
    });
    expect(slackText()).toEqual([
      [
        `:rotating_light: *Council refunded a Stripe payment - could not refund the payer* [${TEAM_SLUG}]`,
        ...ALERT_DETAILS,
        "Stripe error: Charge ch_test_123 has been disputed.",
        "The payer has not been refunded. Refund the payment in the Stripe Dashboard.",
      ].join("\n"),
    ]);
  });

  it("returns 500 for any other Stripe error, so Stripe redelivers the event", async () => {
    vi.spyOn(stripe.refunds, "create").mockRejectedValue(
      new Stripe.errors.StripeConnectionError({ message: "Network error" }),
    );

    await post(transferReversedEvent()).expect(500);

    expect(graphQLCalls("InsertTransferReversal")).toHaveLength(0);
    expect(slackUtils.sendSlackMessage).not.toHaveBeenCalled();
  });

  it("returns 500 when recording the refund fails, so Stripe redelivers the event", async () => {
    queryMock.mockQuery({
      name: "InsertTransferReversal",
      matchOnVariables: false,
      status: 500,
      data: {},
    });

    await post(transferReversedEvent()).expect(500);

    expect(slackUtils.sendSlackMessage).not.toHaveBeenCalled();
  });

  it("records each reversal of a partially refunded payment", async () => {
    await post(
      transferReversedEvent([
        councilReversal({ id: "trr_second", amount: 4000 }),
        councilReversal({ id: "trr_first", amount: 10000 }),
      ]),
    ).expect(200);

    expect(
      graphQLCalls("InsertTransferReversal").map(
        ({ variables }) => variables?.transferReversalId,
      ),
    ).toEqual(["trr_second", "trr_first"]);
    expect(
      vi
        .mocked(stripe.refunds.create)
        .mock.calls.map(([params]) => params?.amount),
    ).toEqual([4000, 10000]);
    expect(slackText()).toHaveLength(2);
  });

  it("does nothing when the reversal is already recorded, e.g. Stripe redelivered the event", async () => {
    mockReversalRecorded(true);

    await post(transferReversedEvent()).expect(200);

    expect(stripe.refunds.create).not.toHaveBeenCalled();
    expect(graphQLCalls("InsertTransferReversal")).toHaveLength(0);
    expect(slackUtils.sendSlackMessage).not.toHaveBeenCalled();
  });

  it("does not alert when another delivery of the event recorded it first", async () => {
    mockReversalInsert(0);

    await post(transferReversedEvent()).expect(200);

    expect(slackUtils.sendSlackMessage).not.toHaveBeenCalled();
  });

  it("ignores a reversal caused by PlanX refunding the payer", async () => {
    await post(
      transferReversedEvent([councilReversal({ source_refund: REFUND_ID })]),
    ).expect(200);

    expect(stripe.charges.retrieve).not.toHaveBeenCalled();
    expect(graphQLCalls("InsertTransferReversal")).toHaveLength(0);
    expect(slackUtils.sendSlackMessage).not.toHaveBeenCalled();
  });

  it("ignores a reversal not made from the council's destination payment", async () => {
    await post(
      transferReversedEvent([
        councilReversal({ destination_payment_refund: null }),
      ]),
    ).expect(200);

    expect(stripe.charges.retrieve).not.toHaveBeenCalled();
    expect(graphQLCalls("InsertTransferReversal")).toHaveLength(0);
  });

  it("ignores a transfer which isn't from a payment", async () => {
    await post(
      transferReversedEvent(undefined, { source_transaction: null }),
    ).expect(200);

    expect(stripe.charges.retrieve).not.toHaveBeenCalled();
    expect(graphQLCalls("InsertTransferReversal")).toHaveLength(0);
  });

  it("ignores a reversal for a payment created by another environment", async () => {
    mockCharge({
      ...paymentIntent,
      metadata: {
        ...paymentIntent.metadata,
        origin: "https://api.another.example.com",
      },
    });

    await post(transferReversedEvent()).expect(200);

    expect(stripe.refunds.create).not.toHaveBeenCalled();
    expect(graphQLCalls("InsertTransferReversal")).toHaveLength(0);
    expect(slackUtils.sendSlackMessage).not.toHaveBeenCalled();
  });

  it("returns 500 when the charge has no PaymentIntent, so Stripe redelivers the event", async () => {
    mockCharge(null);

    await post(transferReversedEvent()).expect(500);

    expect(stripe.refunds.create).not.toHaveBeenCalled();
    expect(graphQLCalls("InsertTransferReversal")).toHaveLength(0);
  });

  it("only logs the alert outside production", async () => {
    vi.stubEnv("APP_ENVIRONMENT", "staging");

    await post(transferReversedEvent()).expect(200);

    expect(graphQLCalls("InsertTransferReversal")).toHaveLength(1);
    expect(slackUtils.sendSlackMessage).not.toHaveBeenCalled();
  });
});
