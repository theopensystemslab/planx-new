import type { CSSObject, Theme as MUITheme } from "@mui/material/styles";

/**
 * Colour hooks for @opensystemslab/map web components, which render in a shadow DOM
 * See https://github.com/theopensystemslab/map/blob/main/docs/how-to-theme-components.md
 */
export const getMapWebComponentColours = (theme: MUITheme): CSSObject => {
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

    // <my-map />
    "--map__border-color": palette.border.input,
    "--map__focus-color": palette.action.focus,
    "--map__search__background-color": palette.background.default,
  };
};
