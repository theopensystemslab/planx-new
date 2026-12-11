import type { PaletteOptions } from "@mui/material/styles";

import { DARK_BACKGROUND_COLOR, DARK_PRIMARY_COLOR } from "../constants";

type DeepPartial<T> = { [K in keyof T]?: DeepPartial<T[K]> };

// Overrides applied on top of DEFAULT_PALETTE when generating the dark colour scheme
// Only values which differ from DEFAULT_PALETTE are declared, as these are merged on top of it
export const DARK_PALETTE: DeepPartial<PaletteOptions> = {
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
  // Colours specific to the flow editor graph (see floweditor.scss)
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
