import type { EmailTemplate } from "./index.js";

type PaymentFailedVariables = {
  serviceName: string;
  councilName: string;
  sessionId: string;
  address: string;
  paymentReference: string;
  amount: string;
  paymentMethod: string;
  councilLogo: string;
  councilPrimaryColour: string;
};

/**
 * Sent to the payer whose delayed payment (e.g. Bacs) failed, with a link to pay again
 */
export type DelayedPaymentFailedPayerTemplate = EmailTemplate<
  "delayed-payment-failed-payer",
  PaymentFailedVariables & {
    payLink: string;
    payByDate: string;
  }
>;

/**
 * Sent to the payer whose delayed payment (e.g. Bacs) failed after the window to pay closed
 * The application has expired, so they can't pay again
 */
export type DelayedPaymentFailedExpiredPayerTemplate = EmailTemplate<
  "delayed-payment-failed-expired-payer",
  PaymentFailedVariables
>;
