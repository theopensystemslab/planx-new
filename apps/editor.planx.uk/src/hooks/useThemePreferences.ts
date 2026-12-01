import useMediaQuery from "@mui/material/useMediaQuery";
import { hasFeatureFlag } from "lib/featureFlags";
import type { ThemePreferences } from "theme";

export const DARK_MODE_QUERY = "(prefers-color-scheme: dark)";
export const HIGH_CONTRAST_QUERY = "(prefers-contrast: more)";

/**
 * Read the user's display preferences from media queries
 *  - `prefers-color-scheme` → palette mode (light/dark)
 *  - `prefers-contrast` → high contrast
 *
 * Updates live if the user changes their OS/browser preference
 * TODO: remove DARK_MODE / HIGH_CONTRAST feature flags once palettes are fully implemented and tested
 */
export const useThemePreferences = (): ThemePreferences => {
  // noSsr reads the media query on first render, avoiding a flash of the default theme
  const prefersDarkMode = useMediaQuery(DARK_MODE_QUERY, { noSsr: true });
  const prefersHighContrast = useMediaQuery(HIGH_CONTRAST_QUERY, {
    noSsr: true,
  });

  return {
    mode: hasFeatureFlag("DARK_MODE") && prefersDarkMode ? "dark" : "light",
    highContrast: hasFeatureFlag("HIGH_CONTRAST") && prefersHighContrast,
  };
};
