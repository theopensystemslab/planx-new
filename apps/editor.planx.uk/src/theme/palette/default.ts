import { darken, lighten, type PaletteOptions } from "@mui/material/styles";

import {
  DARK_TEXT_COLOR,
  DEFAULT_CONTRAST_THRESHOLD,
  DEFAULT_PRIMARY_COLOR,
  DEFAULT_TONAL_OFFSET,
} from "../constants";

// Default PlanX palette, used as the light colour scheme
// The dark colour scheme merges DARK_PALETTE on top of this, and team colours are merged on top of both in getPalette()
export const DEFAULT_PALETTE: Partial<PaletteOptions> = {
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
