import type { InputBaseClasses, InputBaseProps } from "@mui/material/InputBase";
import InputBase from "@mui/material/InputBase";
import { styled } from "@mui/material/styles";
import type { ChangeEvent } from "react";
import { forwardRef } from "react";
import {
  FONT_WEIGHT_SEMI_BOLD,
  getBorderedFocusStyle,
  getInputFocusStyle,
  mixWithWhite,
} from "theme";

import ErrorWrapper from "../ErrorWrapper";

const PREFIX = "Input";

const INPUT_HEIGHT = 50;
const TEXTAREA_LINE_HEIGHT = 1.6;

/** Vertical padding which keeps a single line of text at INPUT_HEIGHT, in line with single-line inputs and buttons */
const singleLineTextareaPadding = (borderWidth: number) =>
  `calc((${INPUT_HEIGHT}px - ${2 * borderWidth}px - ${TEXTAREA_LINE_HEIGHT}em) / 2) 0`;

const classes: Partial<InputBaseClasses> = {
  multiline: `${PREFIX}-multiline`,
  focused: `${PREFIX}-focused`,
};

export interface Props extends Omit<InputBaseProps, "ref"> {
  format?: "bold" | "data" | "note";
  classes?: InputBaseClasses;
  className?: string;
  grow?: boolean;
  bordered?: boolean;
  errorMessage?: string;
  onChange?: (ev: ChangeEvent<HTMLInputElement>) => void;
}

interface StyledInputBase extends InputBaseProps {
  format?: Props["format"];
  bordered?: Props["bordered"];
}

const StyledInputBase = styled(InputBase, {
  shouldForwardProp: (prop) =>
    !["format", "bordered"].includes(prop.toString()),
})<StyledInputBase>(({ theme, format, bordered }) => ({
  backgroundColor: theme.vars.palette.background.default,
  // Maintain 16px minimum input size to prevent zoom on iOS
  fontSize: "1rem",
  width: "100%",
  padding: theme.spacing(0, 1.5),
  height: INPUT_HEIGHT,
  border: `1px solid ${theme.vars.palette.border.main}`,
  "& input": {
    fontWeight: "inherit",
  },
  "& input::placeholder, & textarea::placeholder": {
    color: theme.vars.palette.text.placeholder,
    opacity: 1,
  },
  ...(bordered && {
    border: `2px solid ${theme.vars.palette.border.input}`,
  }),
  ...(format === "data" && {
    backgroundColor: theme.vars.palette.background.data,
    fontFamily: theme.typography.data.fontFamily,
    "& input": {
      fontSize: theme.typography.body2.fontSize,
    },
  }),
  ...(format === "note" && {
    backgroundColor: mixWithWhite(theme.vars.palette.background.note, 0.6),
    // Lightening the dark mode note colour washes it out against light text, so use it as-is
    ...theme.applyStyles("dark", {
      backgroundColor: theme.vars.palette.background.note,
    }),
  }),
  ...(format === "bold" && {
    fontWeight: FONT_WEIGHT_SEMI_BOLD,
  }),
  [`&.${classes.multiline}`]: {
    height: "100%",
    // Textarea autosize rounds its height, so guard against a sub-pixel shortfall
    minHeight: INPUT_HEIGHT,
    "& textarea": {
      padding: singleLineTextareaPadding(bordered ? 2 : 1),
      lineHeight: TEXTAREA_LINE_HEIGHT,
    },
  },
  [`&.${classes.focused}`]: {
    ...getInputFocusStyle(theme),
    ...(bordered && getBorderedFocusStyle(theme)),
  },
}));

export default forwardRef<HTMLInputElement, Omit<Props, "ref">>(
  (props, ref) => {
    const {
      format,
      bordered,
      errorMessage,
      "aria-label": ariaLabel,
      "aria-describedby": ariaDescribedBy,
      "aria-labelledby": ariaLabelledBy,
      id,
      ...restProps
    } = props;

    return (
      <ErrorWrapper error={errorMessage} id={id}>
        <StyledInputBase
          format={format}
          bordered={bordered}
          classes={classes}
          inputProps={{
            "aria-label": ariaLabel,
            "aria-describedby": ariaDescribedBy,
            "aria-labelledby": ariaLabelledBy,
            // Disable autofill using common browser password managers, unless an autocomplete value is provided
            "data-1p-ignore": !props.autoComplete,
            "data-op-ignore": !props.autoComplete,
            "data-lpignore": !props.autoComplete,
            "data-form-type": props.autoComplete || "other",
            "data-bwignore": !props.autoComplete,
          }}
          id={id}
          inputRef={ref}
          {...restProps}
        />
      </ErrorWrapper>
    );
  },
);
