import type { Team } from "@opensystemslab/planx-core/types";
import type Stripe from "stripe";

import { reportError } from "../../pay/helpers.js";
import { stripe } from "../client.js";
import { getAccountBranding } from "./branding.js";
import { getTeamBySlug } from "./service.js";

type BrandingParams = Stripe.AccountUpdateParams.Settings.Branding;

const isHexColour = (value: string | null | undefined): value is string =>
  Boolean(value && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value));

/**
 * Work out the branding changes to bring a connected account in line with the team's PlanX theme -
 * used for Checkout and emails sent by Stripe directly
 *
 * - colours: set from the team theme, only replacing Stripe's defaults so anything the council has chosen is left alone
 * - logo/icon: remove the auto-set PlanX logo so councils are prompted to set their own
 *
 * Returns an empty object if nothing needs to change
 */
export const getTeamBrandingUpdate = async (
  team: Pick<Team, "theme">,
  account: Stripe.Account,
): Promise<BrandingParams> => {
  const current = await getAccountBranding(account);
  const update: BrandingParams = {};

  // An empty string unsets the image
  if (current.logo === "default") update.logo = "";
  if (current.icon === "default") update.icon = "";

  if (
    current.primaryColour.status !== "custom" &&
    isHexColour(team.theme?.primaryColour)
  ) {
    update.primary_color = team.theme.primaryColour;
  }

  if (
    current.secondaryColour.status !== "custom" &&
    isHexColour(team.theme?.actionColour)
  ) {
    update.secondary_color = team.theme.actionColour;
  }

  return update;
};

/**
 * Apply the team's branding to a newly connected account (see `getTeamBrandingUpdate`)
 *
 * Never throws, as a failure here shouldn't stop the account being connected
 */
export const applyTeamBranding = async (
  teamSlug: string,
  accountId: string,
): Promise<void> => {
  try {
    const [team, account] = await Promise.all([
      getTeamBySlug(teamSlug),
      stripe.accounts.retrieve(accountId),
    ]);
    const branding = await getTeamBrandingUpdate(team, account);
    if (!Object.keys(branding).length) return;

    await stripe.accounts.update(accountId, { settings: { branding } });
  } catch (error) {
    reportError({
      error,
      context: {
        message: "Failed to apply team branding to Stripe account",
        teamSlug,
        accountId,
      },
    });
  }
};
