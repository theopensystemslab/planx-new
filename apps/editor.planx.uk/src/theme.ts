import { buttonClasses } from "@mui/material/Button";
import { common } from "@mui/material/colors";
import { radioClasses } from "@mui/material/Radio";
import type {
  CSSObject,
  Palette,
  PaletteMode,
  Theme as MUITheme,
  ThemeOptions,
} from "@mui/material/styles";
import type { Overlays, PaletteOptions } from "@mui/material/styles";
import {
  createTheme,
  darken,
  lighten,
  responsiveFontSizes,
} from "@mui/material/styles";
import { svgIconClasses } from "@mui/material/SvgIcon";
// eslint-disable-next-line no-restricted-imports
import { switchClasses } from "@mui/material/Switch";
import { tablePaginationClasses } from "@mui/material/TablePagination";
import { tooltipClasses } from "@mui/material/Tooltip";
import { deepmerge } from "@mui/utils";
import { gridClasses } from "@mui/x-data-grid";
import type {} from "@mui/x-data-grid/themeAugmentation";
import type { TeamTheme } from "@opensystemslab/planx-core/types";
import { hasFeatureFlag } from "lib/featureFlags";
import { ensureContrastOnDark, getContrastTextColor } from "styleUtils";

export const DEFAULT_PRIMARY_COLOR = "#0010A4";
export const DEFAULT_TONAL_OFFSET = 0.1;
export const DEFAULT_CONTRAST_THRESHOLD = 4.5;
// Text colour for use on fixed light backgrounds (e.g. focus yellow, tags), regardless of palette mode
export const DARK_TEXT_COLOR = "#0B0C0C";

// Type styles
export const FONT_WEIGHT_SEMI_BOLD = "600";
export const FONT_WEIGHT_BOLD = "700";
export const LINE_HEIGHT_BASE = "1.33";
const SPACING_TIGHT = "-0.02em";

const DEFAULT_PALETTE: Partial<PaletteOptions> = {
  primary: {
    main: DEFAULT_PRIMARY_COLOR,
    contrastText: "#FFFFFF",
  },
  background: {
    default: "#FFFFFF",
    paper: "#F9F8F8",
    dark: "#2C2C2C",
    disabled: "#EEEEEE",
    data: "#F0F0F0",
    note: "#FFFDB0",
  },
  secondary: {
    main: "#F3F2F1",
    dark: "#E3E3E3",
  },
  text: {
    primary: DARK_TEXT_COLOR,
    secondary: "#505A5F",
    placeholder: "#68787D",
    disabled: "#68787D",
  },
  link: {
    main: DEFAULT_PRIMARY_COLOR,
  },
  prompt: {
    main: DEFAULT_PRIMARY_COLOR,
    contrastText: "#FFFFFF",
    light: lighten(DEFAULT_PRIMARY_COLOR, DEFAULT_TONAL_OFFSET),
    dark: darken(DEFAULT_PRIMARY_COLOR, DEFAULT_TONAL_OFFSET),
  },
  action: {
    selected: "#F8F8F8",
    focus: "#FFDD00",
    disabled: "#4F5C5F",
  },
  error: {
    main: "#D4351C",
  },
  success: {
    main: "#3A833C",
    dark: "#265A26",
    light: "#EFF7EE",
  },
  warning: {
    main: "#FF9800",
    dark: "#A86500",
    light: "#FBF0E6",
  },
  info: {
    main: "#0B78D0",
    contrastText: "#FFFFFF",
    light: "#EBF4FD",
  },
  paymentPending: {
    main: "#7B4724",
  },
  sending: {
    main: "#676767",
  },
  border: {
    main: "#B1B4B6",
    input: "#0B0C0C",
    light: "#E0E0E0",
  },
  nodeTag: {
    error: "#FFA8A1",
    blocking: "#FAE1B7",
    nonBlocking: "#FFFDB0",
    information: "#D6EFFF",
    automation: "#B7E8B0",
  },
  flowTag: {
    online: "#D6FFD7",
    offline: "#EAEAEA",
    applicationType: "#D6EFFF",
    serviceType: "#FFEABE",
  },
  template: {
    main: "#E6D6FF",
    light: "#EDE2FF",
    dark: "#C099FF",
    icon: "#380F77",
  },
  pattern: {
    main: "#f5ffdb",
    light: "#f5ffdb",
    dark: "#e3f1be",
    icon: "#568203",
  },
  // Colours specific to the flow editor graph (see floweditor.scss)
  flow: {
    line: "#D0D0D0",
    surface: "#FFFFFF",
    inverseBackground: "#0B0C0C",
    inverseText: "#FFFFFF",
    inverseMuted: "#555555",
    hangerBackground: "#F2F2F2",
    visited: "#8CC485",
    error: "#FF0000",
    lockedFlowBackground: "rgba(0, 0, 0, 0.07)",
    lockedBorder: "#888888",
    lockedDataBackground: "#E2E2E2",
    folderBackground: "#B5D1F7",
    folderBorder: "#2C4B88",
    lockedFolderBackground: "#E2EDF5",
    lockedNoteBackground: "#F5F4D2",
    pageBorder: "#AAAAAA",
    pageBackground: "rgba(0, 0, 0, 0.07)",
    categoryBackground: "#D0D0D0",
    shadow: "rgba(0, 0, 0, 0.1)",
  },
  // TESTING watermark, for use on light and dark backgrounds
  watermark: {
    light: "#FFFFFF",
    dark: "#000000",
  },
  tonalOffset: DEFAULT_TONAL_OFFSET,
  contrastThreshold: DEFAULT_CONTRAST_THRESHOLD,
};

export const DARK_BACKGROUND_COLOR = "#121314";
// Dark mode equivalent of DEFAULT_PRIMARY_COLOR
export const DARK_PRIMARY_COLOR = "#94C0FF";

type DeepPartial<T> = { [K in keyof T]?: DeepPartial<T[K]> };

// Overrides applied on top of DEFAULT_PALETTE when generating the dark colour scheme
// Only values which differ from DEFAULT_PALETTE are declared, as these are merged on top of it
const DARK_PALETTE: DeepPartial<PaletteOptions> = {
  mode: "dark",
  primary: {
    main: DARK_PRIMARY_COLOR,
  },
  background: {
    default: DARK_BACKGROUND_COLOR,
    paper: "#1A1C1D",
    dark: "#3B3F41",
    disabled: "#2B2E30",
    data: "#26292B",
    note: "#4A4519",
  },
  secondary: {
    main: "#2B2E30",
    dark: "#3B3F41",
  },
  text: {
    primary: "#F3F2F1",
    secondary: "#B1B4B6",
    placeholder: "#8E979B",
    disabled: "#8E979B",
  },
  action: {
    selected: "#26292B",
    disabled: "#8E979B",
  },
  error: {
    main: "#ED8474",
  },
  success: {
    light: "#1C2B1C",
  },
  warning: {
    dark: "#FFB547",
    light: "#33270F",
  },
  info: {
    light: "#16283A",
  },
  border: {
    main: "#6F777B",
    input: "#F3F2F1",
    light: "#2F3234",
  },
  template: {
    main: "#553E7C",
    light: "#3A2A55",
    dark: "#6647A4",
    icon: "#C9A8FF",
  },
  pattern: {
    main: "#2C3519",
    light: "#262E16",
    dark: "#3A4620",
    icon: "#A6D65A",
  },
  flow: {
    line: "#505A5F",
    surface: "#1F2122",
    inverseBackground: "#F3F2F1",
    inverseText: "#0B0C0C",
    inverseMuted: "#B1B4B6",
    hangerBackground: "#2B2E30",
    visited: "#6FA868",
    error: "#ED8474",
    lockedFlowBackground: "rgba(255, 255, 255, 0.04)",
    lockedBorder: "#8E979B",
    lockedDataBackground: "#2F3234",
    folderBackground: "#1E3A66",
    folderBorder: "#6C9BE0",
    lockedFolderBackground: "#1A2638",
    lockedNoteBackground: "#3A3719",
    pageBorder: "#6F777B",
    pageBackground: "rgba(255, 255, 255, 0.05)",
    categoryBackground: "#3B3F41",
    shadow: "rgba(0, 0, 0, 0.4)",
  },
  // Invert the watermark so it stays visible
  // A white watermark reads more strongly on a dark background, so it's at half strength
  watermark: {
    light: "rgba(0, 0, 0, 0.5)",
    dark: "rgba(255, 255, 255, 0.5)",
  },
};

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

// Use the specified dark mode colour for the PlanX default, otherwise adjust the team's colour for contrast
const getDarkModeTeamColour = (colour: string): string =>
  colour.toUpperCase() === DEFAULT_PRIMARY_COLOR
    ? DARK_PRIMARY_COLOR
    : ensureContrastOnDark(colour, DARK_BACKGROUND_COLOR);

// Build the palette for a single colour scheme from the team's colours
const getPalette = (
  { primaryColour, linkColour, actionColour }: TeamTheme,
  mode: PaletteMode,
): PaletteOptions => {
  // Team colours are chosen against a white background - lighten them if required in dark mode
  if (mode === "dark") {
    primaryColour = getDarkModeTeamColour(primaryColour);
    linkColour = getDarkModeTeamColour(linkColour);
    actionColour = getDarkModeTeamColour(actionColour);
  }

  const teamPalette: Partial<PaletteOptions> = {
    primary: {
      main: primaryColour,
      // Light mode always uses white text on the team's primary colour
      ...(mode === "dark" && {
        contrastText: getContrastTextColor(primaryColour, common.white)!,
      }),
    },
    link: {
      main: linkColour,
    },
    prompt: {
      main: actionColour,
      light: lighten(actionColour, DEFAULT_TONAL_OFFSET),
      dark: darken(actionColour, DEFAULT_TONAL_OFFSET),
      contrastText: getContrastTextColor(actionColour, common.white)!,
    },
  };
  const basePalette =
    mode === "dark"
      ? deepmerge(DEFAULT_PALETTE, DARK_PALETTE)
      : DEFAULT_PALETTE;

  return deepmerge(basePalette, teamPalette);
};

// Name of the attribute MUI sets on <html> to select the active colour scheme
// Plain CSS can target the dark scheme with [data-mui-color-scheme="dark"]
export const COLOR_SCHEME_ATTRIBUTE = "data-mui-color-scheme";

const TEXT_SECONDARY_VAR = "var(--mui-palette-text-secondary)";

// CSS equivalents of MUI's lighten() / darken(), which can't operate on CSS variables
export const mixWithWhite = (colour: string, coefficient: number) =>
  `color-mix(in srgb, ${colour}, #fff ${coefficient * 100}%)`;
export const mixWithBlack = (colour: string, coefficient: number) =>
  `color-mix(in srgb, ${colour}, #000 ${coefficient * 100}%)`;

/**
 * Colour hooks for @opensystemslab/map web components, which render in a shadow DOM
 * See https://github.com/theopensystemslab/map/blob/main/docs/how-to-theme-components.md
 */
const getMapWebComponentColours = (theme: MUITheme): CSSObject => {
  const { palette } = theme.vars;

  const optionHoverColour =
    theme.colorSchemes.light?.palette.primary.main ?? palette.primary.main;

  return {
    // GOV.UK Frontend tokens - labels, hints, error messages
    "--govuk-text-colour": palette.text.primary,
    "--govuk-secondary-text-colour": palette.text.secondary,
    "--govuk-error-colour": palette.error.main,
    "--govuk-border-colour": palette.border.main,
    "--govuk-input-border-colour": palette.border.input,

    // <address-autocomplete />, <geocode-autocomplete />
    "--autocomplete__input__color": palette.text.primary,
    "--autocomplete__input__background-color": palette.background.default,
    "--autocomplete__input__border-color": palette.border.input,
    "--autocomplete__hint__color": palette.text.secondary,
    "--autocomplete__hint__background-color": palette.background.default,
    "--autocomplete__dropdown-arrow-down__fill": palette.text.primary,
    "--autocomplete__menu__color": palette.text.primary,
    "--autocomplete__menu__background-color": palette.background.default,
    "--autocomplete__menu__border-color": palette.border.input,
    "--autocomplete__option__border-bottom": `solid 1px ${palette.border.main}`,
    "--autocomplete__option__odd-background-color": palette.secondary.main,
    "--autocomplete__option__hover-background-color": optionHoverColour,
    "--autocomplete__option__hover-border-color": optionHoverColour,
    "--autocomplete__option__no-results-color": palette.text.secondary,
    "--autocomplete__option__no-results-background-color":
      palette.secondary.main,

    // <postcode-search />
    "--postcode__input__color": palette.text.primary,
    "--postcode__input__background-color": palette.background.default,

    // <my-map />
    "--map__border-color": palette.border.input,
    "--map__focus-color": palette.action.focus,
    "--map__search__background-color": palette.background.default,
  };
};

/**
 * Theme options shared by every colour scheme
 *
 * Colour values must be read from `theme.vars.palette` (via style override callbacks)
 * rather than a resolved palette, so that they reference CSS variables and follow the active scheme
 */
const getThemeOptions = (): ThemeOptions => {
  const themeOptions: ThemeOptions = {
    // Set default spacing unit to match GOV.UK
    spacing: 10,
    typography: {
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
    },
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
    components: {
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
      MuiChip: {
        variants: [
          {
            props: { variant: "uploadedFileTag", size: "small" },
            style: ({ theme }) => ({
              backgroundColor: mixWithWhite(
                theme.vars.palette.success.main,
                0.8,
              ),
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
      MuiCssBaseline: {
        styleOverrides: (theme) => ({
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
          "my-map, address-autocomplete, geocode-autocomplete, postcode-search":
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
            [`&.${gridClasses.root}--densityComfortable .${gridClasses.cell}`]:
              {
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
      MuiFormControlLabel: {
        styleOverrides: {
          root: {
            margin: 0,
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
      MuiInputBase: {
        styleOverrides: {
          root: ({ theme }) => ({
            "&.Mui-disabled": {
              backgroundColor: theme.vars.palette.background.disabled,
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
    },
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
  return responsiveFontSizes(theme, { factor: 3 });
};

// Static MUI theme based on PlanX's default palette
const defaultTheme = generateTeamTheme();

export { defaultTheme, generateTeamTheme };
