import type { APIError } from "../client";
import apiClient from "../client";
import type {
  CreateStripeCheckoutSession,
  FulfilPaymentRequestResult,
  StripeCanMigrate,
  StripeCheckoutSession,
  StripeCheckoutSessionStatus,
  StripeConnectStatus,
  StripeRevertResult,
} from "./types";

export const getStripeConnectStatus = async (
  teamSlug: string,
): Promise<StripeConnectStatus> => {
  const { data } = await apiClient.get<StripeConnectStatus>(
    `/stripe/connect/${teamSlug}/status`,
  );

  return data;
};

export const createStripeCheckoutSession = async ({
  teamSlug,
  ...body
}: CreateStripeCheckoutSession): Promise<StripeCheckoutSession> => {
  const { data } = await apiClient.post<StripeCheckoutSession>(
    `/stripe/checkout-session/${teamSlug}`,
    body,
  );

  return data;
};

export const getStripeCheckoutSessionStatus = async ({
  teamSlug,
  checkoutSessionId,
}: {
  teamSlug: string;
  checkoutSessionId: string;
}): Promise<StripeCheckoutSessionStatus> => {
  const { data } = await apiClient.get<StripeCheckoutSessionStatus>(
    `/stripe/checkout-session/${teamSlug}/${checkoutSessionId}`,
  );

  return data;
};

/**
 * Invite to pay: create the payer's Checkout Session from the payment request
 */
export const createPaymentRequestCheckoutSession = async (
  paymentRequestId: string,
): Promise<StripeCheckoutSession> => {
  const { data } = await apiClient.post<StripeCheckoutSession>(
    `/stripe/payment-request/${paymentRequestId}/checkout-session`,
  );

  return data;
};

/**
 * Invite to pay: fulfil the payment request, and report its payment
 * The API finds the request's Checkout Session - e.g. one just completed, or a Bacs payment which is still processing
 */
export const fulfilPaymentRequest = async (
  paymentRequestId: string,
): Promise<FulfilPaymentRequestResult> => {
  const { data } = await apiClient.post<FulfilPaymentRequestResult>(
    `/stripe/payment-request/${paymentRequestId}/fulfil`,
  );

  return data;
};

export const migrateToStripe = async (
  teamSlug: string,
): Promise<StripeCanMigrate> => {
  try {
    const { data } = await apiClient.post<StripeCanMigrate>(
      `/stripe/migrate/${teamSlug}`,
    );
    return data;
  } catch (err) {
    const apiError = err as APIError<StripeCanMigrate>;
    if (apiError.statusCode === 409 && apiError.data) {
      return apiError.data;
    }
    throw err;
  }
};

export const revertToGovPay = async (teamSlug: string) => {
  const { data } = await apiClient.post<StripeRevertResult>(
    `/stripe/revert/${teamSlug}`,
  );
  return data;
};
