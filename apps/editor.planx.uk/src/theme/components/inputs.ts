import { radioClasses } from "@mui/material/Radio";
import type { Components, Theme } from "@mui/material/styles";
import { svgIconClasses } from "@mui/material/SvgIcon";
// eslint-disable-next-line no-restricted-imports
import { switchClasses } from "@mui/material/Switch";

import { FONT_WEIGHT_SEMI_BOLD } from "../constants";

export const inputComponents: Components<Omit<Theme, "components">> = {
  MuiFormControlLabel: {
    styleOverrides: {
      root: {
        margin: 0,
      },
    },
  },
  MuiInputBase: {
    styleOverrides: {
      root: ({ theme }) => ({
        "&.Mui-disabled": {
          backgroundColor: theme.vars.palette.background.disabled,
        },
      }),
    },
  },
  MuiRadio: {
    defaultProps: {
      disableRipple: true,
      disableFocusRipple: true,
      sx: (theme) => ({
        position: "relative",
        flexShrink: 0,
        width: "44px",
        height: "44px",
        padding: 0,
        margin: "0 0.75em 0 0",
        color: theme.vars.palette.text.primary,
        [`& .${svgIconClasses.root}`]: {
          // Hide default MUI SVG, we'll use pseudo elements as Gov.uk
          visibility: "hidden",
        },
        "&::before": {
          // Styles for radio icon border
          content: "''",
          position: "absolute",
          top: "2px",
          left: "2px",
          width: "40px",
          height: "40px",
          color: theme.vars.palette.text.primary,
          border: "2px solid currentcolor",
          borderRadius: "50%",
          backgroundColor: theme.vars.palette.background.default,
        },
        "&::after": {
          // Styles for radio icon dot
          content: "''",
          position: "absolute",
          top: "50%",
          left: "50%",
          width: 0,
          height: 0,
          transform: "translate(-50%, -50%)",
          color: theme.vars.palette.text.primary,
          border: "10px solid currentcolor",
          borderRadius: "50%",
          background: "currentcolor",
          // Hide by default, show if checked
          opacity: 0,
        },
        [`&.${radioClasses.checked}.Mui-checked::after`]: {
          opacity: 1,
        },
        [`&.${radioClasses.root}.Mui-focusVisible::before`]: {
          borderWidth: "4px",
          outline: "3px solid rgba(0,0,0,0)",
          outlineOffset: "1px",
          boxShadow: `0 0 0 4px ${theme.vars.palette.action.focus}`,
        },
        [`&.${radioClasses.disabled}::before`]: {
          borderColor: theme.vars.palette.text.disabled,
        },
        [`&.${radioClasses.disabled}::after`]: {
          color: theme.vars.palette.text.disabled,
        },
      }),
    },
    variants: [
      {
        props: { variant: "compact" },
        style: {
          "& label": { paddingBottom: "200px" },
          "&.MuiRadio-root": {
            width: "40px",
            height: "40px",
            margin: "0 0 0 0.25em",
          },
          "&.MuiRadio-root::before": {
            top: "8px",
            left: "8px",
            width: "24px",
            height: "24px",
          },
          "&.MuiRadio-root::after": {
            borderWidth: "6px",
          },
        },
      },
    ],
  },
  MuiSelect: {
    styleOverrides: {
      root: ({ theme }) => ({
        "&.Mui-disabled": {
          backgroundColor: theme.vars.palette.background.disabled,
        },
      }),
      icon: ({ theme }) => ({
        "&.Mui-disabled": {
          color: theme.vars.palette.grey[400],
        },
      }),
    },
  },
  MuiSwitch: {
    styleOverrides: {
      root: ({ theme }) => ({
        width: "76px",
        height: "44px",
        padding: "8px",
        left: "-8px",
        marginRight: "-4px",
        [`& .${switchClasses.switchBase}`]: {
          padding: "11px",
          borderRadius: "50%",
          [`&.${switchClasses.checked}`]: {
            transform: "translateX(32px)",
          },
        },
        [`& .${switchClasses.thumb}`]: {
          background: theme.vars.palette.common.white,
          width: "22px",
          height: "22px",
        },
        [`& .${switchClasses.track}`]: {
          background: theme.vars.palette.background.dark,
          borderRadius: "20px",
          position: "relative",
          opacity: 1,
          "&::before, &::after": {
            display: "inline-block",
            position: "absolute",
            top: "50%",
            width: "50%",
            transform: "translateY(-50%)",
            color: theme.vars.palette.common.white,
            textAlign: "center",
            fontSize: "0.75rem",
            fontWeight: FONT_WEIGHT_SEMI_BOLD,
          },
          "&::before": {
            content: "'ON'",
            left: "4px",
            opacity: 0,
          },
          "&::after": {
            content: "'OFF'",
            right: "4px",
          },
        },
        [`& .${switchClasses.switchBase}.${switchClasses.checked}`]: {
          [`& + .${switchClasses.track}`]: {
            background: theme.vars.palette.success.dark,
            opacity: 1,
            "&::before": {
              opacity: 1,
            },
            "&::after": {
              opacity: 0,
            },
          },
        },
        [`& .${switchClasses.switchBase}.Mui-focusVisible`]: {
          [`& + .${switchClasses.track}`]: {
            outline: `4px solid ${theme.vars.palette.action.focus}`,
            outlineOffset: 0,
          },
        },
        [`& .${switchClasses.switchBase}.${switchClasses.disabled}`]: {
          [`& + .${switchClasses.track}`]: {
            opacity: 1,
            background: theme.vars.palette.text.disabled,
          },
        },
      }),
    },
  },
};
