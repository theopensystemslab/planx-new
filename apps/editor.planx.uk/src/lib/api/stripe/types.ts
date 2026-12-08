/**
 * - `active` - can take payments
 * - `incomplete` - the council still needs to give Stripe some details
 * - `pending` - details submitted, Stripe is verifying them
 * - `unavailable` - the account was deleted, or its access to PlanX revoked
 */
export type StripeAccountStatus =
  "active" | "incomplete" | "pending" | "unavailable";

/**
 * - `custom` - set for this account, by the council or (for colours) by PlanX from the team theme
 * - `default` - inherited when the account was created - the PlanX logo, or Stripe's default colours
 * - `missing` - not set
 */
export type StripeBrandingItemStatus = "custom" | "default" | "missing";

export interface StripeBrandingColour {
  status: StripeBrandingItemStatus;
  value: string | null;
}

/**
 * Branding shown on Stripe Checkout and Stripe's emails to payers
 */
export interface StripeAccountBranding {
  logo: StripeBrandingItemStatus;
  icon: StripeBrandingItemStatus;
  primaryColour: StripeBrandingColour;
  secondaryColour: StripeBrandingColour;
}

export interface StripeConnectStatus {
  connected: boolean;
  accountId: string | null;
  /** null if no account is connected */
  accountStatus: StripeAccountStatus | null;
  branding: StripeAccountBranding | null;
  mode: "test" | "live";
  govPayConfigured: boolean;
}

export interface CreateStripeCheckoutSession {
  teamSlug: string;
  sessionId: string;
  flowId: string;
  metadata: Record<string, string>;
}

export interface StripeCheckoutSession {
  url: string | null;
}

export interface StripeCheckoutSessionStatus {
  status: "complete" | "expired" | "open" | null;
  paymentStatus: "paid" | "unpaid" | "no_payment_required";
  paymentIntentId: string | null;
}

export interface FulfilPaymentRequestResult {
  paymentStatus: "paid" | "pending";
  paymentIntentId: string | null;
}

/**
 * Values that the API Stripe Connect callback can redirect back with via the `stripeError` search param
 * `string & {}` keeps these as autocomplete hints without excluding other error codes Stripe may send
 */
export const STRIPE_CONNECT_ERRORS = [
  "invalid_state",
  "access_denied",
  "missing_code",
  "connect_failed",
  "onboarding_incomplete",
] as const;

export type StripeConnectError =
  (typeof STRIPE_CONNECT_ERRORS)[number] | (string & {});

export type StripeConnectResult =
  { type: "success" } | { type: "error"; message: StripeConnectError };

export type MigrationBlockerReason =
  "stripePaymentsNotEnabled" | "stripeNotConnected" | "activeGovpaySessions";

export interface MigrationBlocker {
  reason: MigrationBlockerReason;
  /** conditional because it will only show for activeGovpaySessions */
  count?: number;
}

export interface StripeCanMigrate {
  canMigrate: boolean;
  blockers: MigrationBlocker[];
}

export interface StripeRevertResult {
  paymentProvider: "govpay";
}
