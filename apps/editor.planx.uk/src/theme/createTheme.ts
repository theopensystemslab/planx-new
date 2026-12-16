import type { Theme as MUITheme, ThemeOptions } from "@mui/material/styles";
import type { Overlays } from "@mui/material/styles";
import { createTheme, responsiveFontSizes } from "@mui/material/styles";
import type { TeamTheme } from "@opensystemslab/planx-core/types";
import { hasFeatureFlag } from "lib/featureFlags";

import { components } from "./components";
import { COLOR_SCHEME_ATTRIBUTE, DEFAULT_PRIMARY_COLOR } from "./constants";
import { getPalette } from "./palette";
import { withScreenOnlyDarkStyles } from "./print";
import { typography } from "./typography";

/**
 * Global theme settings: spacing, typography, breakpoints, transitions, shape and component overrides
 *
 * Colour schemes are configured separately in generateTeamTheme(). Any colours used here (e.g. in
 * component overrides) must be read from `theme.vars.palette` via style override callbacks, rather
 * than a resolved palette, so that they reference CSS variables and follow the active scheme
 */
const getThemeOptions = (): ThemeOptions => {
  const themeOptions: ThemeOptions = {
    // Set default spacing unit to match GOV.UK
    spacing: 10,
    typography,
    breakpoints: {
      values: {
        xs: 0,
        sm: 500,
        md: 768,
        lg: 1280,
        xl: 1920,
        formWrap: 690, // Max width for form content
        contentWrap: 1020, // Max width for page
        contentWide: 1500, // Larger interface wrapper
      },
    },
    transitions: {
      duration: {
        enteringScreen: 400,
      },
    },
    shape: {
      borderRadius: 3,
      borderRadiusLg: 5,
      borderRadiusSm: 2,
    },
    components,
  };

  return themeOptions;
};

interface GenerateTeamThemeOptions {
  /**
   * Include a dark colour scheme, applied when the user prefers a dark colour scheme
   * TODO: remove DARK_MODE feature flag once dark palette is fully implemented and tested
   */
  darkScheme?: boolean;
}

/**
 * Generate a MUI theme based on a team's colours
 *
 * A single theme holds both the light and dark colour schemes - MUI exposes the active scheme's
 * palette as CSS variables (e.g. --mui-palette-text-primary) and switches between them in CSS
 */
const generateTeamTheme = (
  teamTheme: TeamTheme = {
    primaryColour: DEFAULT_PRIMARY_COLOR,
    actionColour: DEFAULT_PRIMARY_COLOR,
    linkColour: DEFAULT_PRIMARY_COLOR,
    logo: null,
    favicon: null,
  },
  { darkScheme = hasFeatureFlag("DARK_MODE") }: GenerateTeamThemeOptions = {},
): MUITheme => {
  const theme = createTheme({
    cssVariables: { colorSchemeSelector: COLOR_SCHEME_ATTRIBUTE },
    colorSchemes: {
      light: { palette: getPalette(teamTheme, "light") },
      ...(darkScheme && {
        dark: {
          palette: getPalette(teamTheme, "dark"),
          // Disable MUI's dark mode elevation overlay
          overlays: Array(25).fill("none") as Overlays,
        },
      }),
    },
    ...getThemeOptions(),
  });
  // Printed pages always use the light colour scheme (see print.ts)
  return withScreenOnlyDarkStyles(responsiveFontSizes(theme, { factor: 3 }));
};

// Static MUI theme based on PlanX's default palette
const defaultTheme = generateTeamTheme();

export { defaultTheme, generateTeamTheme };
