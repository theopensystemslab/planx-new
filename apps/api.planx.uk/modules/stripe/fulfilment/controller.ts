import { ServerError } from "../../../errors/index.js";
import { fulfilPaymentRequestById } from "./service.js";
import type { FulfilPaymentRequestController } from "./types.js";

/**
 * Fulfil an ITP request from the payer's page, and report its payment
 *
 * @description The fast path for the payer's page - the webhook remains the guarantee
 * Called on return from Stripe Checkout, and whenever the payer opens the payment link - e.g. while a Bacs payment is processing
 *
 * @docs https://docs.stripe.com/checkout/fulfillment#create-payment-event-handler
 */
export const fulfilPaymentRequestController: FulfilPaymentRequestController =
  async (_req, res, next) => {
    const { paymentRequestId } = res.locals.parsedReq.params;

    try {
      const result = await fulfilPaymentRequestById(paymentRequestId);

      switch (result.status) {
        case "fulfilled":
        case "alreadyFulfilled":
          return res.json({
            paymentStatus: "paid",
            paymentIntentId: result.stripePaymentId,
          });
        // A delayed payment (e.g. Bacs) - the payer sees "payment processing" until it succeeds
        case "pending":
          return res.json({
            paymentStatus: "pending",
            paymentIntentId: result.stripePaymentId,
          });
        case "unpaid":
          return next({
            status: 409,
            message: `Payment request ${paymentRequestId} has not been paid`,
          });
        case "notFound":
          return next({
            status: 404,
            message: `Payment request ${paymentRequestId} not found`,
          });
        case "notPaymentRequest":
        case "foreign":
        case "mismatch":
          return next({
            status: 400,
            message: `The paid Checkout Session does not belong to payment request ${paymentRequestId} (${result.status})`,
          });
      }
    } catch (error) {
      return next(
        new ServerError({
          message: `Failed to fulfil payment request ${paymentRequestId}`,
          cause: error,
        }),
      );
    }
  };
