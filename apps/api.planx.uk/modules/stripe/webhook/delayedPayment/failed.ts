import { addDays, format } from "date-fns";
import { gql } from "graphql-request";
import type Stripe from "stripe";
import { z } from "zod";

import { $api } from "../../../../client/index.js";
import {
  getCouncilFromAddress,
  sendEmail,
} from "../../../../lib/resend/index.js";
import { reportError } from "../../../pay/helpers.js";
import {
  DAYS_UNTIL_EXPIRY,
  getResumeLink,
} from "../../../saveAndReturn/service/utils.js";
import { rescheduleSessionEmailEvents } from "../../../webhooks/service/lowcalSessionEvents/index.js";
import {
  getPaymentRequest,
  getPaymentRequestExpiry,
  hasPaymentRequestExpired,
} from "../../checkout/paymentRequest.js";
import { buildPaymentRequestReturnURL } from "../../checkout/returnURL.js";
import type { PaymentRequestRecord } from "../../checkout/types.js";
import { stripe } from "../../client.js";
import {
  formatPaymentMethod,
  formatPence,
  getDestinationAccountId,
  getStripeId,
} from "../../helpers.js";
import type { PaymentSession } from "../ownership/service.js";
import {
  formatSiteAddress,
  getCouncilEmailDetails,
} from "../paymentConfirmation/service.js";
import { getPaymentMethodType } from "../paymentStatus/service.js";

/**
 * Reserved metadata set by PlanX on every Checkout Session - paymentRequestId only for invite to pay
 */
const checkoutMetadataSchema = z.object({
  sessionId: z.uuid(),
  origin: z.string(),
  paymentRequestId: z.uuid().optional(),
});

interface FailedPaymentSession {
  email: string;
  createdAt: string;
  hasUserSaved: boolean;
  delayedPaymentStartedAt: string | null;
  submittedAt: string | null;
  deletedAt: string | null;
  passportData: PaymentSession["passportData"];
  flow: {
    slug: string;
    name: string;
    team: { name: string; slug: string; domain: string | null };
  };
}

const getFailedPaymentSession = async (
  sessionId: string,
): Promise<FailedPaymentSession | null> => {
  const { session } = await $api.client.request<{
    session: FailedPaymentSession | null;
  }>(
    gql`
      query GetFailedPaymentSession($sessionId: uuid!) {
        session: lowcal_sessions_by_pk(id: $sessionId) {
          email
          createdAt: created_at
          hasUserSaved: has_user_saved
          delayedPaymentStartedAt: delayed_payment_started_at
          submittedAt: submitted_at
          deletedAt: deleted_at
          passportData: data(path: "passport.data")
          flow {
            slug
            name
            team {
              name
              slug
              domain
            }
          }
        }
      }
    `,
    { sessionId },
  );

  return session;
};

/**
 * The method of the failed payment (e.g. "Bacs Direct Debit"), for the payer's email,
 * and the connected account it was paid to, for the council's details
 */
const getFailedPaymentDetails = async (
  stripePaymentId: string | null,
): Promise<{ paymentMethod: string; stripeAccountId: string | null }> => {
  if (!stripePaymentId) {
    return { paymentMethod: formatPaymentMethod(null), stripeAccountId: null };
  }

  const paymentIntent = await stripe.paymentIntents.retrieve(stripePaymentId);
  return {
    paymentMethod: formatPaymentMethod(
      await getPaymentMethodType(paymentIntent),
    ),
    stripeAccountId: getDestinationAccountId(paymentIntent),
  };
};

/**
 * Unlock a self-pay session after its delayed payment failed, so the applicant can resume it and pay again
 */
const unlockSession = async (sessionId: string): Promise<void> => {
  await $api.client.request(
    gql`
      mutation UnlockSessionAfterFailedPayment($sessionId: uuid!) {
        update_lowcal_sessions(
          where: {
            id: { _eq: $sessionId }
            locked_at: { _is_null: false }
            submitted_at: { _is_null: true }
            deleted_at: { _is_null: true }
          }
          _set: { locked_at: null }
        ) {
          affected_rows
        }
      }
    `,
    { sessionId },
  );
};

/**
 * A late delayed payment (e.g. a Bacs retry) can fail after the window to pay has closed
 */
const isWindowToPayClosed = (
  session: FailedPaymentSession,
  paymentRequest: PaymentRequestRecord | undefined,
): boolean => {
  const isSessionDeleted = Boolean(session.deletedAt);
  if (isSessionDeleted) return true;

  const isInviteToPay = paymentRequest !== undefined;
  if (!isInviteToPay) return false;

  const paymentRequestExpiry = getPaymentRequestExpiry(
    paymentRequest.createdAt,
  );
  return hasPaymentRequestExpired(paymentRequestExpiry, new Date());
};

interface FailedPayment {
  sessionId: string;
  session: FailedPaymentSession;
  paymentRequest: PaymentRequestRecord | undefined;
  stripePaymentId: string;
}

const getFailedPayment = async (
  checkoutSession: Pick<Stripe.Checkout.Session, "metadata" | "payment_intent">,
): Promise<FailedPayment | null> => {
  const metadata = checkoutMetadataSchema.safeParse(checkoutSession.metadata);
  if (!metadata.success) return null;

  const { sessionId, origin, paymentRequestId } = metadata.data;

  // Non-prod environments share a Stripe sandbox
  // Only the environment which created the payment handles it
  if (origin !== process.env.API_URL_EXT) return null;

  const session = await getFailedPaymentSession(sessionId);
  if (!session) return null;

  const stripePaymentId = getStripeId(checkoutSession.payment_intent) ?? "";

  if (session.submittedAt) {
    console.info(
      `Delayed payment ${stripePaymentId} failed for session ${sessionId}, which has already been submitted`,
    );
    return null;
  }

  const paymentRequest = paymentRequestId
    ? await getPaymentRequest(paymentRequestId)
    : undefined;
  if (paymentRequest === null) return null;

  return { sessionId, session, paymentRequest, stripePaymentId };
};

interface PayAgain {
  payLink: string;
  payBy: Date;
}

/**
 *  Self-pay: unlock the session, so the applicant can resume it at Pay - 28 days from when the first delayed payment started
 *  Invite to pay: the session stays locked, and the invitee can pay again from the payment request until it expires
 */
const prepareToPayAgain = async (
  sessionId: string,
  session: FailedPaymentSession,
  paymentRequest: PaymentRequestRecord | undefined,
): Promise<PayAgain> => {
  if (paymentRequest) {
    return {
      payLink: buildPaymentRequestReturnURL(session.flow, paymentRequest.id),
      payBy: getPaymentRequestExpiry(paymentRequest.createdAt),
    };
  }

  const windowStart = new Date(
    session.delayedPaymentStartedAt ?? session.createdAt,
  );

  await unlockSession(sessionId);

  // Save & return emails now count down to the end of the window to pay, not 28 days from when the session was created
  if (session.hasUserSaved) {
    await rescheduleSessionEmailEvents({
      from: windowStart,
      payload: { sessionId, email: session.email },
    });
  }

  return {
    payLink: getResumeLink(
      { id: sessionId },
      session.flow.team,
      session.flow.slug,
    ),
    payBy: addDays(windowStart, DAYS_UNTIL_EXPIRY),
  };
};

const getPayAgain = async ({
  sessionId,
  session,
  paymentRequest,
  stripePaymentId,
}: FailedPayment): Promise<PayAgain | null> => {
  if (isWindowToPayClosed(session, paymentRequest)) {
    console.info(
      `Delayed payment ${stripePaymentId} failed for session ${sessionId} after the window to pay closed`,
    );
    return null;
  }

  return prepareToPayAgain(sessionId, session, paymentRequest);
};

const emailFailedPayer = async (
  checkoutSession: Pick<
    Stripe.Checkout.Session,
    "id" | "amount_total" | "customer_details"
  >,
  { sessionId, session, stripePaymentId }: FailedPayment,
  payAgain: PayAgain | null,
): Promise<void> => {
  const payerEmail = checkoutSession.customer_details?.email;
  if (!payerEmail) {
    return reportError({
      error:
        "Could not email the payer of a failed delayed payment: no payer email found on the Checkout Session",
      context: { checkoutSessionId: checkoutSession.id, sessionId },
    });
  }

  const { paymentMethod, stripeAccountId } =
    await getFailedPaymentDetails(stripePaymentId);
  const council = await getCouncilEmailDetails(
    session.flow.team.slug,
    stripeAccountId,
  );
  const councilName = council.accountName ?? session.flow.team.name;

  const variables = {
    serviceName: session.flow.name,
    councilName,
    sessionId,
    address: formatSiteAddress(session.passportData),
    paymentReference: stripePaymentId,
    amount: formatPence(checkoutSession.amount_total ?? 0),
    paymentMethod,
    councilLogo: council.logo ?? "",
    councilPrimaryColour: council.primaryColour ?? "",
  };

  const emailOptions = (template: string) => ({
    idempotencyKey: `${template}-${stripePaymentId || checkoutSession.id}`,
    from: getCouncilFromAddress(councilName),
    replyTo: council.helpEmail ?? undefined,
  });

  if (!payAgain) {
    await sendEmail(
      "delayed-payment-failed-expired-payer",
      payerEmail,
      variables,
      emailOptions("delayed-payment-failed-expired-payer"),
    );
    return;
  }

  await sendEmail(
    "delayed-payment-failed-payer",
    payerEmail,
    {
      ...variables,
      payLink: payAgain.payLink,
      payByDate: format(payAgain.payBy, "d MMMM yyyy"),
    },
    emailOptions("delayed-payment-failed-payer"),
  );
};

/**
 * A delayed payment (e.g. Bacs Direct Debit) has failed - nothing has been submitted, and the council isn't told
 * Let the payer pay again, and email them a link to do so (council branding)
 * If the window to pay has closed, email them that the application has expired instead
 *
 * Called from the checkout.session.async_payment_failed webhook, so it must be safe to re-run
 * Throws errors to make Stripe redeliver the event - the idempotency key stops a redelivery sending a duplicate email
 *
 * @docs https://docs.stripe.com/checkout/fulfillment#delayed-notification
 */
export async function handleDelayedPaymentFailed(
  checkoutSession: Pick<
    Stripe.Checkout.Session,
    "id" | "metadata" | "payment_intent" | "amount_total" | "customer_details"
  >,
): Promise<void> {
  const failedPayment = await getFailedPayment(checkoutSession);
  if (!failedPayment) return;

  const payAgain = await getPayAgain(failedPayment);
  await emailFailedPayer(checkoutSession, failedPayment, payAgain);
}
