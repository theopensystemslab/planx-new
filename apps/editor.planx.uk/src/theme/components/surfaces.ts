import type { Components, Theme } from "@mui/material/styles";
import { tooltipClasses } from "@mui/material/Tooltip";

import { FONT_WEIGHT_SEMI_BOLD } from "../constants";

// Layout, surfaces and overlays
export const surfaceComponents: Components<Omit<Theme, "components">> = {
  MuiAccordion: {
    styleOverrides: {
      root: ({ theme }) => ({
        color: theme.vars.palette.text.primary,
        backgroundColor: theme.vars.palette.background.default,
        fontSize: "1rem",
      }),
    },
    defaultProps: {
      square: true,
    },
  },
  MuiAccordionSummary: {
    styleOverrides: {
      root: ({ theme }) => ({
        "&:hover": {
          backgroundColor: theme.vars.palette.background.paper,
        },
      }),
    },
  },
  MuiContainer: {
    styleOverrides: {
      root: {
        zIndex: 1,
        "@media (min-width: 500px)": {
          padding: "0 20px",
        },
        "@media (min-width: 768px)": {
          padding: "0 30px",
        },
      },
    },
  },
  MuiDialog: {
    styleOverrides: {
      paper: ({ theme }) => ({
        width: "100%",
        maxWidth: "860px",
        borderRadius: theme.shape.borderRadiusLg,
        background: theme.vars.palette.background.paper,
        margin: theme.spacing(1),
      }),
      paperWidthMd: {
        maxWidth: "768px",
      },
    },
  },
  MuiDialogContent: {
    styleOverrides: {
      root: ({ theme }) => ({
        padding: theme.spacing(2),
      }),
    },
  },
  MuiDialogActions: {
    styleOverrides: {
      root: ({ theme }) => ({
        background: theme.vars.palette.secondary.main,
        padding: theme.spacing(1, 2),
        gap: theme.spacing(0.5),
      }),
    },
  },
  MuiDialogTitle: {
    styleOverrides: {
      root: ({ theme }) => ({
        padding: theme.spacing(2),
      }),
    },
  },
  MuiDrawer: {
    defaultProps: {
      anchor: "right",
      "aria-modal": true,
      role: "dialog",
    },
    styleOverrides: {
      root: ({ theme }) => ({
        color: theme.vars.palette.text.primary,
      }),
      paper: ({ theme }) => ({
        width: "100%",
        maxWidth: 600,
        backgroundColor: theme.vars.palette.background.paper,
        border: 0,
        boxShadow: "-4px 0 0 rgba(0,0,0,0.1)",
      }),
    },
  },
  MuiPaper: {
    defaultProps: {
      elevation: 0,
    },
    styleOverrides: {
      root: {
        borderRadius: 0,
      },
    },
  },
  MuiTooltip: {
    defaultProps: {
      arrow: true,
      slotProps: {
        popper: {
          modifiers: [
            {
              // Ensure tooltips are padded from viewport edge
              name: "preventOverflow",
              options: {
                padding: 10,
              },
            },
          ],
        },
      },
    },
    styleOverrides: {
      arrow: ({ theme }) => ({
        color: theme.vars.palette.background.dark,
      }),
      tooltip: ({ theme }) => ({
        backgroundColor: theme.vars.palette.background.dark,
        fontSize: "0.8em",
        borderRadius: 0,
        fontWeight: FONT_WEIGHT_SEMI_BOLD,
        [`&.${tooltipClasses.tooltipPlacementRight}`]: {
          left: "-3px",
        },
        [`&.${tooltipClasses.tooltipPlacementBottom}`]: {
          top: "-3px",
        },
      }),
    },
  },
};
