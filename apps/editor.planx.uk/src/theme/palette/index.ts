import { common } from "@mui/material/colors";
import type { PaletteMode, PaletteOptions } from "@mui/material/styles";
import { darken, lighten } from "@mui/material/styles";
import { deepmerge } from "@mui/utils";
import type { TeamTheme } from "@opensystemslab/planx-core/types";
import { ensureContrastOnDark, getContrastTextColor } from "styleUtils";

import {
  DARK_BACKGROUND_COLOR,
  DARK_PRIMARY_COLOR,
  DEFAULT_PRIMARY_COLOR,
  DEFAULT_TONAL_OFFSET,
} from "../constants";
import { DARK_PALETTE } from "./dark";
import { DEFAULT_PALETTE } from "./default";

// Use the specified dark mode colour for the PlanX default, otherwise adjust the team's colour for contrast
const getDarkModeTeamColour = (colour: string): string =>
  colour.toUpperCase() === DEFAULT_PRIMARY_COLOR
    ? DARK_PRIMARY_COLOR
    : ensureContrastOnDark(colour, DARK_BACKGROUND_COLOR);

// Build the palette for a single colour scheme from the team's colours
export const getPalette = (
  { primaryColour, linkColour, actionColour }: TeamTheme,
  mode: PaletteMode,
): PaletteOptions => {
  // Team colours are chosen against a white background - lighten them if required in dark mode
  if (mode === "dark") {
    primaryColour = getDarkModeTeamColour(primaryColour);
    linkColour = getDarkModeTeamColour(linkColour);
    actionColour = getDarkModeTeamColour(actionColour);
  }

  const teamPalette: Partial<PaletteOptions> = {
    primary: {
      main: primaryColour,
      // Light mode always uses white text on the team's primary colour
      ...(mode === "dark" && {
        contrastText: getContrastTextColor(primaryColour, common.white)!,
      }),
    },
    link: {
      main: linkColour,
    },
    prompt: {
      main: actionColour,
      light: lighten(actionColour, DEFAULT_TONAL_OFFSET),
      dark: darken(actionColour, DEFAULT_TONAL_OFFSET),
      contrastText: getContrastTextColor(actionColour, common.white)!,
    },
  };
  const basePalette =
    mode === "dark"
      ? deepmerge(DEFAULT_PALETTE, DARK_PALETTE)
      : DEFAULT_PALETTE;

  return deepmerge(basePalette, teamPalette);
};
