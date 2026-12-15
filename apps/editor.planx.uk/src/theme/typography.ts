import type { TypographyVariantsOptions } from "@mui/material/styles";

import {
  FONT_WEIGHT_BOLD,
  FONT_WEIGHT_SEMI_BOLD,
  LINE_HEIGHT_BASE,
} from "./constants";

const SPACING_TIGHT = "-0.02em";

const TEXT_SECONDARY_VAR = "var(--mui-palette-text-secondary)";

export const typography: TypographyVariantsOptions = {
  fontFamily: "'Inter', Arial, sans-serif",
  h1: {
    fontSize: "3rem",
    letterSpacing: SPACING_TIGHT,
    fontWeight: FONT_WEIGHT_BOLD,
    "@media (max-width: 500px)": {
      fontSize: "2.125rem",
    },
  },
  h2: {
    fontSize: "2.25rem",
    letterSpacing: SPACING_TIGHT,
    fontWeight: FONT_WEIGHT_BOLD,
    "@media (max-width: 500px)": {
      fontSize: "1.65rem",
    },
  },
  h3: {
    fontSize: "1.5rem",
    fontWeight: FONT_WEIGHT_BOLD,
  },
  h4: {
    fontSize: "1.188rem",
    fontWeight: FONT_WEIGHT_SEMI_BOLD,
    "@media (min-width: 500px) and (max-width: 768px)": {
      fontSize: "1.15rem !important",
    },
  },
  h5: {
    fontSize: "1rem",
    fontWeight: FONT_WEIGHT_SEMI_BOLD,
  },
  h6: {
    fontSize: "1rem",
    fontWeight: FONT_WEIGHT_SEMI_BOLD,
  },
  subtitle1: {
    fontSize: "1.375rem",
    lineHeight: LINE_HEIGHT_BASE,
    color: TEXT_SECONDARY_VAR,
  },
  subtitle2: {
    fontSize: "1.188rem",
    lineHeight: LINE_HEIGHT_BASE,
    color: TEXT_SECONDARY_VAR,
  },
  body1: {
    fontSize: "1.188rem",
    lineHeight: LINE_HEIGHT_BASE,
  },
  body2: {
    fontSize: "1rem",
  },
  body3: {
    fontSize: "0.913rem",
  },
  body4: {
    fontSize: "0.8125rem",
    lineHeight: LINE_HEIGHT_BASE,
  },
  data: {
    fontFamily: '"Source Code Pro", monospace',
  },
};
