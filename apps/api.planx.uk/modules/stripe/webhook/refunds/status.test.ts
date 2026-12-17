import type Stripe from "stripe";
import supertest from "supertest";

import app from "../../../../server.js";
import { queryMock } from "../../../../tests/graphqlQueryMock.js";
import * as slackUtils from "../../../slack/utils.js";
import { stripe } from "../../client.js";
import { STRIPE_WEBHOOK_ENDPOINT } from "../../routes.js";
import { paymentIntent, TEAM_SLUG } from "../test/mocks.js";
import { sign } from "../test/utils.js";

const SESSION_ID = paymentIntent.metadata.sessionId;
const REFUND_ID = "re_test_123";
const ROW_ID = "0b6f1c2e-8a4d-4b8e-9a52-6c3b1f0d7e21";

const refund = (overrides: Record<string, unknown> = {}) => ({
  id: REFUND_ID,
  object: "refund",
  amount: 14000,
  status: "succeeded",
  payment_intent: paymentIntent.id,
  failure_reason: null,
  ...overrides,
});

// The event status is deliberately stale - the handler re-fetches the refund
const refundUpdatedEvent = () =>
  sign({
    id: "evt_refund_updated",
    type: "refund.updated",
    data: { object: refund({ status: "pending" }) },
  });

const post = ({ payload, signature }: { payload: string; signature: string }) =>
  supertest(app)
    .post(STRIPE_WEBHOOK_ENDPOINT)
    .set("Content-Type", "application/json")
    .set("stripe-signature", signature)
    .send(payload);

const mockRefund = (overrides: Record<string, unknown> = {}) =>
  vi
    .spyOn(stripe.refunds, "retrieve")
    .mockResolvedValue(
      refund(overrides) as unknown as Stripe.Response<Stripe.Refund>,
    );

const mockRecordedRefund = (status: string | null = "pending") =>
  queryMock.mockQuery({
    name: "GetPaymentRefundByStripeRefund",
    matchOnVariables: false,
    data: {
      refunds: status
        ? [
            {
              id: ROW_ID,
              status,
              sessionId: SESSION_ID,
              teamSlug: TEAM_SLUG,
              paymentIntentId: paymentIntent.id,
            },
          ]
        : [],
    },
  });

const mockStatusUpdate = () =>
  queryMock.mockQuery({
    name: "UpdatePaymentRefundStatus",
    matchOnVariables: false,
    data: { update_payment_refunds_by_pk: { id: ROW_ID } },
  });

const graphQLCalls = (name: string) =>
  queryMock.getCalls().filter((call) => call.id === name);

const slackText = () =>
  vi
    .mocked(slackUtils.sendSlackMessage)
    .mock.calls.map(([message]) => (message as { text: string }).text);

describe("a refund changing status (refund.updated)", () => {
  beforeEach(() => {
    vi.stubEnv("APP_ENVIRONMENT", "production");
    vi.spyOn(slackUtils, "sendSlackMessage").mockResolvedValue(undefined);
    mockRecordedRefund();
    mockStatusUpdate();
    mockRefund();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("records the latest status of a refund PlanX recorded", async () => {
    await post(refundUpdatedEvent()).expect(200);

    expect(graphQLCalls("GetPaymentRefundByStripeRefund")[0].variables).toEqual(
      { refundId: REFUND_ID },
    );
    expect(stripe.refunds.retrieve).toHaveBeenCalledWith(REFUND_ID);
    expect(graphQLCalls("UpdatePaymentRefundStatus")[0].variables).toEqual({
      id: ROW_ID,
      status: "succeeded",
    });
    expect(slackUtils.sendSlackMessage).not.toHaveBeenCalled();
  });

  it("ignores a refund PlanX hasn't recorded", async () => {
    mockRecordedRefund(null);

    await post(refundUpdatedEvent()).expect(200);

    expect(stripe.refunds.retrieve).not.toHaveBeenCalled();
    expect(graphQLCalls("UpdatePaymentRefundStatus")).toHaveLength(0);
  });

  it("does nothing if the status is already recorded", async () => {
    mockRecordedRefund("succeeded");

    await post(refundUpdatedEvent()).expect(200);

    expect(graphQLCalls("UpdatePaymentRefundStatus")).toHaveLength(0);
    expect(slackUtils.sendSlackMessage).not.toHaveBeenCalled();
  });

  it.each(["failed", "canceled"])(
    "alerts PlanX on Slack when a refund has %s",
    async (status) => {
      mockRefund({ status, failure_reason: "lost_or_stolen_card" });

      await post(refundUpdatedEvent()).expect(200);

      expect(graphQLCalls("UpdatePaymentRefundStatus")[0].variables).toEqual({
        id: ROW_ID,
        status,
      });
      expect(slackUtils.sendSlackMessage).toHaveBeenCalledWith(
        expect.objectContaining({ channel: "#planx-notifications-internal" }),
      );
      expect(slackText()).toEqual([
        [
          `:rotating_light: *Stripe refund ${status} - payer not refunded* [${TEAM_SLUG}]`,
          `Session: ${SESSION_ID}`,
          "Amount: £140.00",
          "Reason: lost_or_stolen_card",
          `Payment: ${paymentIntent.id}`,
          `Refund: ${REFUND_ID}`,
          "The refunded amount has been returned to PlanX's balance. Refund the payer another way.",
        ].join("\n"),
      ]);
    },
  );

  it("does not alert again when a failure is redelivered", async () => {
    mockRecordedRefund("failed");
    mockRefund({ status: "failed" });

    await post(refundUpdatedEvent()).expect(200);

    expect(slackUtils.sendSlackMessage).not.toHaveBeenCalled();
  });

  it("only logs the alert outside production", async () => {
    vi.stubEnv("APP_ENVIRONMENT", "staging");
    mockRefund({ status: "failed" });

    await post(refundUpdatedEvent()).expect(200);

    expect(graphQLCalls("UpdatePaymentRefundStatus")).toHaveLength(1);
    expect(slackUtils.sendSlackMessage).not.toHaveBeenCalled();
  });

  it("returns 500 when retrieving the refund fails, so Stripe redelivers the event", async () => {
    vi.spyOn(stripe.refunds, "retrieve").mockRejectedValue(
      new Error("Stripe is unreachable"),
    );

    await post(refundUpdatedEvent()).expect(500);

    expect(graphQLCalls("UpdatePaymentRefundStatus")).toHaveLength(0);
  });
});
