import type { Components, Theme } from "@mui/material/styles";

import {
  DARK_TEXT_COLOR,
  FONT_WEIGHT_SEMI_BOLD,
  LINE_HEIGHT_BASE,
} from "../constants";
import { focusStyle } from "../helpers";

export const buttonComponents: Components<Omit<Theme, "components">> = {
  MuiButton: {
    variants: [
      {
        props: { variant: "contained", color: "secondary" },
        style: ({ theme }) => ({
          backgroundColor: theme.vars.palette.background.default,
          boxShadow: `inset 0 0 0 1px ${theme.vars.palette.border.main}, inset 0 -2px 0 rgba(0,0,0,0.25)`,
          "&:hover": {
            backgroundColor: theme.vars.palette.background.paper,
            boxShadow: `inset 0 0 0 1px ${theme.vars.palette.border.main}, inset 0 -2px 0 rgba(0,0,0,0.5)`,
          },
        }),
      },
      {
        props: { variant: "help" },
        style: ({ theme }) => ({
          color: theme.vars.palette.link.main,
          boxShadow: "none",
          padding: "0.25em 0.1em",
          width: "auto",
          fontWeight: "initial",
          fontSize: "inherit",
          textDecoration: "underline",
          textDecorationThickness: "2px",
          textDecorationStyle: "dotted",
          textUnderlineOffset: "4px",
          "&:hover": {
            textDecoration: "underline",
            textDecorationThickness: "3px",
            background: "transparent",
            boxShadow: "none",
          },
          "&:focus": {
            borderColor: theme.vars.palette.text.primary,
            borderStyle: "solid",
          },
        }),
      },
      {
        props: { variant: "link" },
        style: ({ theme }) => ({
          color: theme.vars.palette.text.primary,
          boxShadow: "none",
          padding: 0,
          width: "auto",
          fontWeight: "initial",
          fontSize: "inherit",
          textDecoration: "underline",
          textUnderlineOffset: "0.15em",
          gap: "10px",
          minHeight: "48px",
          "&:hover": {
            textDecoration: "underline",
            textDecorationThickness: "3px",
            background: "transparent",
            boxShadow: "none",
          },
          "&:focus": {
            borderColor: theme.vars.palette.text.primary,
            borderStyle: "solid",
          },
          "&:disabled": {
            textDecoration: "none",
          },
        }),
      },
    ],
    defaultProps: {
      // Removes default box shadow on buttons
      disableElevation: true,
      disableFocusRipple: true,
    },
    styleOverrides: {
      root: {
        borderRadius: 0,
        textTransform: "none",
        boxShadow: "inset 0 -2px 0 rgba(0,0,0,0.25)",
        padding: "0.7em 1.25em",
        lineHeight: LINE_HEIGHT_BASE,
        minWidth: "3em",
        "&:hover": {
          boxShadow: "inset 0 -2px 0 rgba(0,0,0,0.5)",
        },
      },
      text: ({ theme }) => ({
        color: theme.vars.palette.text.secondary,
        "&:hover": {
          color: theme.vars.palette.text.primary,
        },
      }),
      sizeSmall: {
        fontSize: "0.875em",
        fontWeight: FONT_WEIGHT_SEMI_BOLD,
      },
      sizeMedium: {
        fontSize: "1rem",
        fontWeight: FONT_WEIGHT_SEMI_BOLD,
      },
      sizeLarge: {
        fontSize: "1.05em",
        fontWeight: FONT_WEIGHT_SEMI_BOLD,
        width: "100%",
        "@media (min-width: 768px)": {
          width: "auto",
        },
      },
      outlined: ({ theme }) => ({
        borderWidth: "2px",
        borderColor: theme.vars.palette.prompt.main,
        color: theme.vars.palette.text.primary,
        backgroundColor: theme.vars.palette.background.default,
        boxShadow: "none",
        "&:hover": {
          borderWidth: "2px",
          backgroundColor: theme.vars.palette.prompt.dark,
          color: theme.vars.palette.prompt.contrastText,
        },
        "&:disabled": {
          borderWidth: "2px",
        },
      }),
    },
  },
  MuiButtonBase: {
    defaultProps: {
      disableRipple: true,
    },
    styleOverrides: {
      root: {
        fontFamily: "inherit",
        "&:focus-visible": {
          ...focusStyle,
          // !important is required here as setting disableElevation = true removes boxShadow
          boxShadow: `inset 0 -4px 0 ${DARK_TEXT_COLOR} !important`,
          // Hover should not overwrite focus
          "&:hover": focusStyle,
        },
      },
    },
  },
  MuiIconButton: {
    defaultProps: {
      disableFocusRipple: true,
    },
    styleOverrides: {
      root: ({ theme }) => ({
        borderRadius: 0,
        "&:focus-visible": {
          "& svg, div": {
            color: theme.vars.palette.common.black,
            borderColor: theme.vars.palette.common.black,
          },
          "&>*:hover": {
            backgroundColor: "transparent",
          },
        },
      }),
    },
  },
};
