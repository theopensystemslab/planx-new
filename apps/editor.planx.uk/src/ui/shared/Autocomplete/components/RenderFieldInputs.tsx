import type { AutocompleteRenderInputParams } from "@mui/material/Autocomplete";

import { StyledDataField, StyledTextField } from "../styles";

interface RenderFieldInput {
  params: AutocompleteRenderInputParams;
  label?: string;
  placeholder?: string;
  ariaLabel?: string;
}

export const RenderDataFieldInput = ({
  params,
  label,
  placeholder,
  ariaLabel,
}: RenderFieldInput) => {
  return (
    <StyledDataField
      {...params}
      slotProps={{
        ...params.slotProps,
        input: { ...params.slotProps.input, notched: false },
        htmlInput: {
          ...params.slotProps?.htmlInput,
          ...(ariaLabel && { "aria-label": ariaLabel }),
        },
      }}
      label={label}
      placeholder={placeholder}
    />
  );
};

export const RenderTextFieldInput = ({
  params,
  label,
  placeholder,
  ariaLabel,
}: RenderFieldInput) => {
  return (
    <StyledTextField
      {...params}
      slotProps={{
        ...params.slotProps,
        input: { ...params.slotProps.input, notched: false },
        htmlInput: {
          ...params.slotProps?.htmlInput,
          ...(ariaLabel && { "aria-label": ariaLabel }),
        },
      }}
      label={label}
      placeholder={placeholder}
    />
  );
};
