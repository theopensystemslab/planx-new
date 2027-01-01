import type { Team } from "@opensystemslab/planx-core/types";
import { z } from "zod";

import type { ValidatedRequestHandler } from "../../../shared/middleware/validate.js";
import type { StripeAccountBranding } from "./branding.js";

export const connectSchema = z.object({
  params: z.object({
    teamSlug: z.string(),
  }),
});

export type TeamLocals = { team: Team };

export const stripeConnectSessionStateSchema = z.object({
  teamId: z.number(),
  teamSlug: z.string(),
  nonce: z.string(),
});

export type StripeConnectSessionState = z.infer<
  typeof stripeConnectSessionStateSchema
>;

/**
 * Staging only - an account created for the team which hasn't finished Stripe onboarding yet
 * Only saved to `team_stripe_accounts` once onboarding is complete
 */
export const stripeOnboardingSessionStateSchema = z.object({
  teamId: z.number(),
  accountId: z.string(),
});

export type StripeOnboardingSessionState = z.infer<
  typeof stripeOnboardingSessionStateSchema
>;

export type InitiateConnectController = ValidatedRequestHandler<
  typeof connectSchema,
  never,
  TeamLocals
>;

export type OnboardingReturnController = ValidatedRequestHandler<
  typeof connectSchema,
  never,
  TeamLocals
>;

export type ConnectStatusController = ValidatedRequestHandler<
  typeof connectSchema,
  ConnectStatusResponse,
  TeamLocals
>;

/**
 * - `active` - can take payments
 * - `incomplete` - the council still needs to give Stripe some details
 * - `pending` - details submitted, Stripe is verifying them
 * - `unavailable` - the account was deleted, or its access to the platform revoked
 */
export type StripeAccountStatus =
  "active" | "incomplete" | "pending" | "unavailable";

export interface ConnectStatusResponse {
  connected: boolean;
  accountId: string | null;
  /** null if no account is connected */
  accountStatus: StripeAccountStatus | null;
  branding: StripeAccountBranding | null;
  mode: "test" | "live";
  govPayConfigured: boolean;
}

export const connectCallbackSchema = z.object({
  query: z.object({
    code: z.string().optional(),
    state: z.string().optional(),
    error: z.string().optional(),
  }),
});

export type ConnectCallbackController = ValidatedRequestHandler<
  typeof connectCallbackSchema,
  never
>;
