import { readability } from "@ctrl/tinycolor";
import type { TeamTheme } from "@opensystemslab/planx-core/types";
import { ensureContrastOnDark } from "styleUtils";

import {
  DARK_BACKGROUND_COLOR,
  DARK_PRIMARY_COLOR,
  DEFAULT_CONTRAST_THRESHOLD,
  DEFAULT_PRIMARY_COLOR,
  defaultTheme,
  generateTeamTheme,
  getInputFocusStyle,
} from "./theme";

const mockTeamTheme = (colour: string): TeamTheme => ({
  primaryColour: colour,
  actionColour: colour,
  linkColour: colour,
  logo: null,
  favicon: null,
});

// Palettes for each colour scheme of a team's theme
const lightPalette = (teamTheme?: TeamTheme) =>
  generateTeamTheme(teamTheme).colorSchemes.light!.palette;
const darkPalette = (teamTheme?: TeamTheme) =>
  generateTeamTheme(teamTheme, { darkScheme: true }).colorSchemes.dark!.palette;

type SchemePalette = ReturnType<typeof darkPalette>;

// A spread of team colours chosen against a white background, from very dark to very light
const TEAM_COLOURS = [
  DEFAULT_PRIMARY_COLOR,
  "#000000",
  "#0B0C0C",
  "#00703C",
  "#D4351C",
  "#4C2C92",
  "#FFDD00",
  "#FFFFFF",
];

describe("ensureContrastOnDark", () => {
  test("returns a colour which already meets the contrast threshold unchanged", () => {
    expect(ensureContrastOnDark("#ffdd00", DARK_BACKGROUND_COLOR)).toBe(
      "#ffdd00",
    );
  });

  test.each(TEAM_COLOURS)(
    "lightens %s to meet the contrast threshold",
    (colour) => {
      const adjusted = ensureContrastOnDark(colour, DARK_BACKGROUND_COLOR);
      expect(
        readability(adjusted, DARK_BACKGROUND_COLOR),
      ).toBeGreaterThanOrEqual(DEFAULT_CONTRAST_THRESHOLD);
    },
  );
});

describe("generateTeamTheme", () => {
  test("defaults to the light colour scheme", () => {
    expect(defaultTheme.defaultColorScheme).toBe("light");
    expect(defaultTheme.palette.mode).toBe("light");
  });

  test("only includes the dark colour scheme when requested", () => {
    // DARK_MODE feature flag is not enabled in tests
    expect(defaultTheme.colorSchemes.dark).toBeUndefined();
    expect(
      generateTeamTheme(undefined, { darkScheme: true }).colorSchemes.dark,
    ).toBeDefined();
  });

  test("exposes palette values as CSS variables", () => {
    const theme = generateTeamTheme(mockTeamTheme("#00703C"));
    expect(theme.vars.palette.primary.main).toMatch(
      /^var\(--mui-palette-primary-main,/,
    );
    // Custom palette keys are included (MUI appends the light value as a fallback)
    expect(theme.vars.palette.link.main).toMatch(
      /^var\(--mui-palette-link-main,/,
    );
  });

  test("colour schemes are selected by an attribute on the root element", () => {
    const theme = generateTeamTheme(undefined, { darkScheme: true });
    expect(theme.getColorSchemeSelector("dark")).toBe(
      '[data-mui-color-scheme="dark"] &',
    );
  });

  test("does not adjust team colours in light mode", () => {
    const palette = lightPalette(mockTeamTheme("#FFDD00"));
    expect(palette.primary.main).toBe("#FFDD00");
    expect(palette.link.main).toBe("#FFDD00");
    expect(palette.prompt.main).toBe("#FFDD00");
    // Light mode always uses white text on the primary colour
    expect(palette.primary.contrastText).toBe("#FFFFFF");
  });

  test("uses the specified dark primary colour for PlanX default team colours", () => {
    for (const palette of [
      darkPalette(),
      darkPalette(mockTeamTheme("#0010a4")),
    ]) {
      expect(palette.primary.main).toBe(DARK_PRIMARY_COLOR);
      expect(palette.link.main).toBe(DARK_PRIMARY_COLOR);
      expect(palette.prompt.main).toBe(DARK_PRIMARY_COLOR);
    }
  });

  test("adjusts custom team colours in dark mode", () => {
    const palette = darkPalette(mockTeamTheme("#00703C"));
    const adjusted = ensureContrastOnDark("#00703C", DARK_BACKGROUND_COLOR);
    expect(palette.primary.main).toBe(adjusted);
    expect(palette.link.main).toBe(adjusted);
    expect(palette.prompt.main).toBe(adjusted);
  });

  test("generates a dark colour scheme", () => {
    expect(darkPalette().mode).toBe("dark");
    expect(darkPalette().background.default).toBe(DARK_BACKGROUND_COLOR);
  });

  test.each(TEAM_COLOURS)(
    "team colour %s meets the contrast threshold in dark mode",
    (colour) => {
      const palette = darkPalette(mockTeamTheme(colour));
      const background = palette.background.default;

      for (const foreground of [
        palette.primary.main,
        palette.link.main,
        palette.prompt.main,
      ]) {
        expect(readability(foreground, background)).toBeGreaterThanOrEqual(
          DEFAULT_CONTRAST_THRESHOLD,
        );
      }

      // Text on team colours remains legible
      expect(
        readability(palette.primary.contrastText, palette.primary.main),
      ).toBeGreaterThanOrEqual(DEFAULT_CONTRAST_THRESHOLD);
      expect(
        readability(palette.prompt.contrastText, palette.prompt.main),
      ).toBeGreaterThanOrEqual(DEFAULT_CONTRAST_THRESHOLD);
    },
  );

  test.each([
    ["text.primary", (p: SchemePalette) => p.text.primary],
    ["text.secondary", (p: SchemePalette) => p.text.secondary],
    ["error.main", (p: SchemePalette) => p.error.main],
  ])(
    "dark mode %s meets the contrast threshold on default and paper backgrounds",
    (_, getColour) => {
      const palette = darkPalette();
      const colour = getColour(palette);
      expect(
        readability(colour, palette.background.default),
      ).toBeGreaterThanOrEqual(DEFAULT_CONTRAST_THRESHOLD);
      expect(
        readability(colour, palette.background.paper),
      ).toBeGreaterThanOrEqual(DEFAULT_CONTRAST_THRESHOLD);
    },
  );
});

describe("getInputFocusStyle", () => {
  test("uses CSS variables when available, so the style follows the colour scheme", () => {
    expect(getInputFocusStyle(defaultTheme).outline).toMatch(
      /^3px solid var\(--mui-palette-action-focus,/,
    );
  });
});
