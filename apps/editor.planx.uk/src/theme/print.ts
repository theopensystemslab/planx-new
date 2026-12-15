import type { CSSObject, Theme as MUITheme } from "@mui/material/styles";

import { COLOR_SCHEME_ATTRIBUTE } from "./constants";

/**
 * Printed pages always use the light colour scheme, regardless of the user's preference
 *
 * Dark mode is applied in two ways, so both are reset for print:
 * 1. MUI's CSS variables (--mui-palette-*) are re-scoped by the colour scheme attribute - see getPrintColorSchemeStyles()
 * 2. Styles from `theme.applyStyles("dark", ...)` target the attribute directly - see withScreenOnlyDarkStyles()
 */

const lightSchemeSelector = `[${COLOR_SCHEME_ATTRIBUTE}="light"]`;
const darkSchemeSelector = `[${COLOR_SCHEME_ATTRIBUTE}="dark"]`;

/**
 * Global styles which apply the light scheme's CSS variables to the dark scheme when printing
 *
 * MUI inserts its colour scheme styles after CssBaseline, so the selector is repeated
 * to increase its specificity above MUI's dark scheme selector
 */
export const getPrintColorSchemeStyles = (theme: MUITheme): CSSObject => {
  if (!theme.colorSchemes.dark) return {};

  // MUI generates the light scheme styles with the selector ":root, [data-mui-color-scheme="light"]"
  const lightSchemeStyles = theme
    .generateStyleSheets()
    .flatMap((sheet) => Object.entries(sheet))
    .find(([selector]) => selector.includes(lightSchemeSelector))?.[1];

  if (!lightSchemeStyles) return {};

  return {
    "@media print": {
      [darkSchemeSelector.repeat(2)]: {
        ...lightSchemeStyles,
        colorScheme: "light",
      },
    },
  };
};

/**
 * Wrap the theme's applyStyles() so that dark scheme styles only apply on screen
 */
export const withScreenOnlyDarkStyles = (theme: MUITheme): MUITheme => {
  const applyStyles = theme.applyStyles;

  theme.applyStyles = function (this: MUITheme, key, styles) {
    const result = applyStyles.call(this, key, styles);
    if (key !== "dark" || !Object.keys(result).length) return result;
    return { "@media not print": result };
  } as MUITheme["applyStyles"];

  return theme;
};
