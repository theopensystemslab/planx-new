import type { Components, Theme } from "@mui/material/styles";

import { FONT_WEIGHT_SEMI_BOLD, LINE_HEIGHT_BASE } from "../constants";
import { getMapWebComponentColours } from "../mapComponents";
import { getPrintColorSchemeStyles } from "../print";

// Global styles
export const cssBaselineComponents: Components<Omit<Theme, "components">> = {
  MuiCssBaseline: {
    styleOverrides: (theme) => ({
      // Printed pages always use the light colour scheme
      ...getPrintColorSchemeStyles(theme),
      strong: {
        fontWeight: FONT_WEIGHT_SEMI_BOLD,
      },
      b: {
        fontWeight: FONT_WEIGHT_SEMI_BOLD,
      },
      body: {
        backgroundColor: theme.vars.palette.background.default,
        lineHeight: LINE_HEIGHT_BASE,
      },
      hr: {
        marginLeft: 0,
      },
      "my-map, address-autocomplete, geocode-autocomplete":
        getMapWebComponentColours(theme),
      fieldset: {
        minInlineSize: "unset",
        padding: 0,
        border: 0,
      },
      img: {
        // a11y: Ensure images are visible in Windows high contrast mode
        "@media (forced-colors: active)": {
          forcedColorAdjust: "none",
          backgroundColor: theme.vars.palette.common.white,
        },
      },
      // a11y: Remove non-essential motion (MUI transitions, ripples, toasts, custom styles)
      // Looping loaders provide their own static fallback under this query
      "@media (prefers-reduced-motion: reduce)": {
        "*, *::before, *::after": {
          animationDuration: "0.01ms !important",
          animationIterationCount: "1 !important",
          transitionDuration: "0.01ms !important",
          scrollBehavior: "auto !important",
        },
      },
    }),
  },
};
