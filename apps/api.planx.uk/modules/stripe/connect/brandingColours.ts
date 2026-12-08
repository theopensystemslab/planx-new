import type Stripe from "stripe";

import { reportError } from "../../pay/helpers.js";
import { stripe } from "../client.js";
import { getColourBranding, STRIPE_DEFAULT_COLOURS } from "./branding.js";
import { getTeamBySlug } from "./service.js";

const isHexColour = (value: string | null | undefined): value is string =>
  Boolean(value && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value));

/**
 * Set the account's Stripe branding colours from the team's theme - used for checkout and emails from stripe directly
 *
 * Only replaces Stripe's default colours - anything the council has chosen in Stripe is left alone
 *
 * Never throws, as a failure here shouldn't stop the account being connected
 */
export const setBrandingColoursFromTheme = async (
  teamSlug: string,
  accountId: string,
): Promise<void> => {
  try {
    const [team, account] = await Promise.all([
      getTeamBySlug(teamSlug),
      stripe.accounts.retrieve(accountId),
    ]);
    const current = account.settings?.branding;
    const branding: Stripe.AccountUpdateParams.Settings.Branding = {};

    const primary = getColourBranding(
      current?.primary_color,
      STRIPE_DEFAULT_COLOURS.primary,
    );
    if (primary.status !== "custom" && isHexColour(team.theme?.primaryColour)) {
      branding.primary_color = team.theme.primaryColour;
    }

    const secondary = getColourBranding(
      current?.secondary_color,
      STRIPE_DEFAULT_COLOURS.secondary,
    );
    if (
      secondary.status !== "custom" &&
      isHexColour(team.theme?.actionColour)
    ) {
      branding.secondary_color = team.theme.actionColour;
    }

    if (!Object.keys(branding).length) return;

    await stripe.accounts.update(accountId, { settings: { branding } });
  } catch (error) {
    reportError({
      error,
      context: {
        message: "Failed to set Stripe branding colours from team theme",
        teamSlug,
        accountId,
      },
    });
  }
};
