import type {
  CSSObject,
  Palette,
  Theme as MUITheme,
} from "@mui/material/styles";

import { DARK_TEXT_COLOR } from "./constants";
import { DEFAULT_PALETTE } from "./palette/default";

// GOVUK Focus style
// https://design-system.service.gov.uk/get-started/focus-states/
// https://github.com/alphagov/govuk-frontend/blob/main/src/govuk/helpers/_focused.scss
export const focusStyle = {
  color: DARK_TEXT_COLOR,
  backgroundColor: DEFAULT_PALETTE.action?.focus,
  boxShadow: `0 -2px ${DEFAULT_PALETTE.action?.focus}, 0 4px ${DARK_TEXT_COLOR}`,
  textDecoration: "none",
  outline: "3px solid transparent",
};

type FocusStyleTheme = Pick<MUITheme, "palette"> &
  Partial<Pick<MUITheme, "vars">>;

// Default focus style for input
export const getInputFocusStyle = (theme: FocusStyleTheme) => {
  // Prefer CSS variables so the style follows the active colour scheme
  const { palette } = theme.vars ?? theme;
  return {
    outline: `3px solid ${palette.action.focus}`,
    outlineOffset: -1,
    zIndex: 1,
    boxShadow: `inset 0 0 0 2px ${palette.border.input}`,
  };
};

// Ensure that if the element already has a border, the border gets thicker
export const getBorderedFocusStyle = (theme: FocusStyleTheme) => ({
  ...getInputFocusStyle(theme),
  outlineOffset: 0,
  background: "transparent",
});

/**
 * Generate styles which need palette values to be calculated in JS, e.g. a contrast check
 *
 * Prefer `theme.vars.palette` - only use this when a calculation needs a real colour value,
 * as JS can't resolve CSS variables. The styles are generated from each colour scheme's palette,
 * and the dark scheme's styles are applied via `theme.applyStyles("dark", ...)`
 *
 * n.b. dark scheme styles target the <html> element's colour scheme attribute, so they also
 * apply within a LightColorScheme section
 */
export const styleForEachColorScheme = (
  theme: MUITheme,
  getStyles: (palette: Palette) => CSSObject,
): CSSObject => {
  const { light, dark } = theme.colorSchemes;
  return {
    ...getStyles(light?.palette ?? theme.palette),
    ...(dark && theme.applyStyles("dark", getStyles(dark.palette))),
  };
};

// Subtle elevation shadow used for cards and menu items throughout the editor
export const cardBoxShadow = "0 1px 1.5px 0 rgba(0, 0, 0, 0.2)";

export const linkStyle = (linkColour: string) => ({
  color: linkColour || "inherit",
  textDecoration: "underline",
  textDecorationThickness: "1px",
  textUnderlineOffset: "0.1em",
  "&:hover": {
    textDecorationThickness: "3px",
    // Disable ink skipping on underlines on hover. Browsers haven't
    // standardised on this part of the spec yet, so set both properties
    textDecorationSkipInk: "none", // Chromium, Firefox
    textDecorationSkip: "none", // Safari
  },
  "&:focus-visible": focusStyle,
});

// CSS equivalents of MUI's lighten() / darken(), which can't operate on CSS variables
export const mixWithWhite = (colour: string, coefficient: number) =>
  `color-mix(in srgb, ${colour}, #fff ${coefficient * 100}%)`;
export const mixWithBlack = (colour: string, coefficient: number) =>
  `color-mix(in srgb, ${colour}, #000 ${coefficient * 100}%)`;
