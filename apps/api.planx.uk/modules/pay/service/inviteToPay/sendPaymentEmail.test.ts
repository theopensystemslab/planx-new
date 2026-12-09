import type Stripe from "stripe";
import supertest from "supertest";

import app from "../../../../server.js";
import { queryMock } from "../../../../tests/graphqlQueryMock.js";
import {
  validatePaymentRequestNotFoundQueryMock,
  validatePaymentRequestQueryMock,
} from "../../../../tests/mocks/inviteToPayMocks.js";
import { mockInitiatedCheckoutSessions } from "../../../stripe/checkout/test/mocks.js";
import { stripe } from "../../../stripe/client.js";

const TEST_PAYMENT_REQUEST_ID = "09655c28-3f34-4619-9385-cd57312acc44";

describe("Send email endpoint for invite to pay templates", () => {
  beforeEach(() => {
    queryMock.reset();
    queryMock.mockQuery(validatePaymentRequestQueryMock);
    queryMock.mockQuery(validatePaymentRequestNotFoundQueryMock);
    mockInitiatedCheckoutSessions();
  });

  describe("All invite to pay templates require authorisation", () => {
    const templates = [
      "invite-to-pay",
      "invite-to-pay-agent",
      "payment-reminder",
      "payment-reminder-agent",
      "payment-expiry",
      "payment-expiry-agent",
    ];

    for (const template of templates) {
      describe(`${template} Template`, () => {
        it("returns 401 UNAUTHORIZED if no auth header is provided", async () => {
          const data = {
            payload: {
              paymentRequestId: TEST_PAYMENT_REQUEST_ID,
            },
          };
          await supertest(app)
            .post(`/send-email/${template}`)
            .send(data)
            .expect(401);
        });

        it("returns 401 UNAUTHORIZED if no incorrect auth header is provided", async () => {
          const data = {
            payload: {
              paymentRequestId: TEST_PAYMENT_REQUEST_ID,
            },
          };
          await supertest(app)
            .post(`/send-email/${template}`)
            .set("Authorization", "invalid-api-key")
            .send(data)
            .expect(401);
        });

        it(`returns 200 OK if the correct headers are used`, async () => {
          const data = {
            payload: {
              paymentRequestId: TEST_PAYMENT_REQUEST_ID,
            },
          };
          await supertest(app)
            .post(`/send-email/${template}`)
            .set("Authorization", "testtesttest")
            .send(data)
            .expect(200);
        });
      });
    }
  });

  describe("'Invite to pay' templates", () => {
    const templates = ["invite-to-pay", "invite-to-pay-agent"];

    for (const template of templates) {
      describe(`${template} Template`, () => {
        it("throws an error if required data is missing", async () => {
          const missingPaymentRequestId = {
            payload: {},
          };

          await supertest(app)
            .post(`/send-email/${template}`)
            .set("Authorization", "testtesttest")
            .send(missingPaymentRequestId)
            .expect(400)
            .then((response) => {
              expect(response.body.issues).toContainEqual(
                expect.objectContaining({
                  path: ["body", "payload", "paymentRequestId"],
                  code: "invalid_type",
                }),
              );
            });
        });

        it("sends a Notify email for a valid payment request id", async () => {
          const data = {
            payload: {
              paymentRequestId: TEST_PAYMENT_REQUEST_ID,
            },
          };

          await supertest(app)
            .post(`/send-email/${template}`)
            .set("Authorization", "testtesttest")
            .send(data)
            .expect(200)
            .then((response) => {
              expect(response.body).toEqual({ message: "Success" });
            });
        });

        it("throws an error for an invalid payment request id", async () => {
          const data = {
            payload: {
              paymentRequestId: "123-wrong-456",
            },
          };

          await supertest(app)
            .post(`/send-email/${template}`)
            .set("Authorization", "testtesttest")
            .send(data)
            .expect(500)
            .then((response) => {
              expect(response.body).toHaveProperty("error");
            });
        });
      });
    }
  });

  describe("'Payment Expiry' templates", () => {
    const templates = ["payment-expiry", "payment-expiry-agent"];

    for (const template of templates) {
      describe(`${template} Template`, () => {
        it.todo(
          "soft deletes the payment_request when a payment expiry email is sent",
        );
      });
    }
  });

  describe("While a delayed payment (e.g. Bacs) is processing", () => {
    const CHECKOUT_SESSION_ID = "cs_test_bacs";

    const mockCheckoutSession = (paymentIntentStatus: string) =>
      vi.spyOn(stripe.checkout.sessions, "retrieve").mockResolvedValue({
        id: CHECKOUT_SESSION_ID,
        status: "complete",
        payment_status: "unpaid",
        payment_intent: { id: "pi_test_bacs", status: paymentIntentStatus },
      } as unknown as Stripe.Response<Stripe.Checkout.Session>);

    const postEmail = (template: string) =>
      supertest(app)
        .post(`/send-email/${template}`)
        .set("Authorization", "testtesttest")
        .send({ payload: { paymentRequestId: TEST_PAYMENT_REQUEST_ID } });

    beforeEach(() => {
      mockInitiatedCheckoutSessions([CHECKOUT_SESSION_ID]);
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    const skippedTemplates = [
      "payment-reminder",
      "payment-reminder-agent",
      "payment-expiry",
      "payment-expiry-agent",
      "general-payment-reminder",
      "general-payment-reminder-agent",
      "general-payment-expiry",
      "general-payment-expiry-agent",
    ];

    for (const template of skippedTemplates) {
      it(`skips the "${template}" email`, async () => {
        mockCheckoutSession("processing");

        const response = await postEmail(template).expect(200);

        expect(response.body.message).toMatch(
          /Skipping .* paid or processing payment/,
        );
        expect(stripe.checkout.sessions.retrieve).toHaveBeenCalledWith(
          CHECKOUT_SESSION_ID,
          { expand: ["payment_intent"] },
        );
      });
    }

    it("sends a reminder once the delayed payment has failed, so the payee can pay again", async () => {
      mockCheckoutSession("requires_payment_method");

      const response = await postEmail("payment-reminder").expect(200);

      expect(response.body).toEqual({ message: "Success" });
    });

    it("sends the invitation without checking Stripe", async () => {
      const retrieve = vi.spyOn(stripe.checkout.sessions, "retrieve");

      const response = await postEmail("invite-to-pay").expect(200);

      expect(response.body).toEqual({ message: "Success" });
      expect(retrieve).not.toHaveBeenCalled();
    });
  });
});
