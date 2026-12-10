import Stripe from "stripe";

import { stripe } from "../client.js";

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
 * Branding shown on Stripe Checkout and Stripe's emails to payers (e.g. Bacs Direct Debit confirmations)
 */
export interface StripeAccountBranding {
  logo: StripeBrandingItemStatus;
  icon: StripeBrandingItemStatus;
  primaryColour: StripeBrandingColour;
  secondaryColour: StripeBrandingColour;
}

/**
 * Colours Stripe gives new accounts, which the council (or PlanX) hasn't changed
 */
export const STRIPE_DEFAULT_COLOURS = {
  primary: "#525f7f",
  secondary: "#0074d4",
} as const;

export const getColourBranding = (
  value: string | null | undefined,
  stripeDefault: string,
): StripeBrandingColour => {
  if (!value) return { status: "missing", value: null };
  return {
    status:
      value.toLowerCase() === stripeDefault.toLowerCase()
        ? "default"
        : "custom",
    value,
  };
};

/**
 * Accounts created through PlanX inherit a copy of the platform's branding (the PlanX logo)
 * That file belongs to the platform, so it can't be found on the connected account - unlike one the council uploaded themselves
 */
const getImageBrandingStatus = async (
  accountId: string,
  file: string | Stripe.File | null | undefined,
): Promise<StripeBrandingItemStatus> => {
  if (!file) return "missing";

  const fileId = typeof file === "string" ? file : file.id;
  try {
    await stripe.files.retrieve(fileId, undefined, {
      stripeAccount: accountId,
    });
    return "custom";
  } catch (error) {
    if (error instanceof Stripe.errors.StripeInvalidRequestError) {
      return "default";
    }
    throw error;
  }
};

/**
 * Which branding items are set on a connected account
 * Councils set their own logo and icon in the Stripe dashboard, as Stripe doesn't accept SVGs or small images
 */
export const getAccountBranding = async (
  account: Stripe.Account,
): Promise<StripeAccountBranding> => {
  const branding = account.settings?.branding;
  const [logo, icon] = await Promise.all([
    getImageBrandingStatus(account.id, branding?.logo),
    getImageBrandingStatus(account.id, branding?.icon),
  ]);

  return {
    logo,
    icon,
    primaryColour: getColourBranding(
      branding?.primary_color,
      STRIPE_DEFAULT_COLOURS.primary,
    ),
    secondaryColour: getColourBranding(
      branding?.secondary_color,
      STRIPE_DEFAULT_COLOURS.secondary,
    ),
  };
};
