import { buttonClasses } from "@mui/material/Button";
import type { Components, Theme } from "@mui/material/styles";
import { tablePaginationClasses } from "@mui/material/TablePagination";
import { gridClasses } from "@mui/x-data-grid";
import type {} from "@mui/x-data-grid/themeAugmentation";

import { FONT_WEIGHT_SEMI_BOLD, LINE_HEIGHT_BASE } from "../constants";
import {
  focusStyle,
  getInputFocusStyle,
  linkStyle,
  mixWithBlack,
  mixWithWhite,
} from "../helpers";

export const dataDisplayComponents: Components<Omit<Theme, "components">> = {
  MuiChip: {
    variants: [
      {
        props: { variant: "uploadedFileTag", size: "small" },
        style: ({ theme }) => ({
          backgroundColor: mixWithWhite(theme.vars.palette.success.main, 0.8),
          fontWeight: FONT_WEIGHT_SEMI_BOLD,
          color: mixWithBlack(theme.vars.palette.info.main, 0.8),
        }),
      },
    ],
    styleOverrides: {
      colorPaymentPending: ({ theme }) => ({
        backgroundColor: theme.vars.palette.paymentPending.main,
        color: theme.vars.palette.common.white,
      }),
      colorSending: ({ theme }) => ({
        backgroundColor: theme.vars.palette.sending.main,
        color: theme.vars.palette.common.white,
      }),
    },
  },
  MuiDataGrid: {
    styleOverrides: {
      root: ({ theme }) => ({
        margin: 1,
        backgroundColor: theme.vars.palette.background.default,
        borderColor: theme.vars.palette.border.main,
        [`& .${gridClasses.cell}`]: {
          display: "flex",
          alignItems: "flex-start",
          "&:focus": {
            ...getInputFocusStyle(theme),
            boxShadow: "none",
          },
        },
        // Set cell padding based on density setting
        [`&.${gridClasses.root}--densityCompact .${gridClasses.cell}`]: {
          padding: "5px 10px",
        },
        [`&.${gridClasses.root}--densityStandard .${gridClasses.cell}`]: {
          padding: "10px 10px",
        },
        [`&.${gridClasses.root}--densityComfortable .${gridClasses.cell}`]: {
          padding: "20px 10px",
        },
        [`& .${gridClasses.cell}.${gridClasses.cellCheckbox}`]: {
          paddingTop: "1px",
        },
        [`& .${gridClasses.toolbarContainer}`]: {
          borderBottom: `1px solid ${theme.vars.palette.border.main}`,
          background: theme.vars.palette.secondary.dark,
          paddingBottom: "5px",
          [`& .${buttonClasses.root}`]: {
            background: theme.vars.palette.background.default,
            "&:focus-visible": {
              ...focusStyle,
            },
            // Ensure SVG icons are equal size
            "& svg": {
              width: "18px",
              height: "18px",
            },
          },
        },
        [`& .${gridClasses.columnHeader}.${gridClasses.withBorderColor}`]: {
          borderColor: theme.vars.palette.border.main,
        },
        [`& .${gridClasses.columnHeader}`]: {
          "&:focus": {
            ...getInputFocusStyle(theme),
            boxShadow: "none",
          },
          // Hide right-side border for final column header
          [`&--last .${gridClasses.columnSeparator} svg`]: {
            visibility: "hidden",
          },
        },
        [`& .${gridClasses.columnHeaderTitle}`]: {
          fontWeight: FONT_WEIGHT_SEMI_BOLD,
        },
        ".MuiDataGrid-row:hover": {
          backgroundColor: "transparent",
        },
        [`& .${gridClasses.row}.odd`]: {
          backgroundColor: mixWithWhite(
            theme.vars.palette.background.paper,
            0.2,
          ),
        },
        [`& .${gridClasses.row}`]: {
          "&.Mui-selected, &.Mui-selected:hover": {
            backgroundColor: theme.vars.palette.info.light,
          },
        },
        [`& .${gridClasses.footerContainer}`]: {
          borderColor: theme.vars.palette.border.main,
        },
        [`& .${tablePaginationClasses.root}`]: {
          maxHeight: "none",
        },
      }),
    },
  },
  MuiLink: {
    styleOverrides: {
      root: ({ theme }) => ({
        ...linkStyle(theme.vars.palette.link.main),
        "&:disabled": {
          color: theme.vars.palette.text.disabled,
          cursor: "default",
          textDecoration: "none",
        },
      }),
    },
  },
  MuiListItem: {
    styleOverrides: {
      root: {
        lineHeight: LINE_HEIGHT_BASE,
      },
    },
  },
  MuiListItemIcon: {
    styleOverrides: {
      root: {
        color: "inherit",
      },
    },
  },
};
