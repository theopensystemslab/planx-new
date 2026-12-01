import type { BoxProps } from "@mui/material/Box";
import Box from "@mui/material/Box";
import type { ButtonBaseProps } from "@mui/material/ButtonBase";
import ButtonBase from "@mui/material/ButtonBase";
import { styled } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import { useState } from "react";
import type { ColorChangeHandler } from "react-color";
import { ChromePicker } from "react-color";
import ErrorWrapper from "ui/shared/ErrorWrapper";

export interface Props {
  label: string;
  inline?: boolean;
  color?: string;
  errorMessage?: string;
  onChange?: (newColor: string) => void;
  disabled?: boolean;
}

interface RootProps extends BoxProps {
  inline?: boolean;
}

const Root = styled(Box, {
  shouldForwardProp: (prop) => prop !== "inline",
})<RootProps>(({ inline, theme }) => ({
  padding: 0,
  position: "relative",
  display: "flex",
  alignItems: inline ? "center" : "flex-start",
  flexDirection: inline ? "row" : "column",
  ...(inline && {
    padding: theme.spacing(2, 0),
    "& .popover": {
      top: "calc(100% - 4px)",
    },
  }),
}));

const Swatch = styled(Box)(({ theme }) => ({
  background: theme.vars.palette.common.white,
  display: "inline-block",
  cursor: "pointer",
  marginRight: theme.spacing(1),
  width: 24,
  height: 24,
  border: `2px solid ${theme.vars.palette.border.input}`,
}));

const Cover = styled(ButtonBase)(() => ({
  position: "fixed",
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
  width: "100%",
}));

const Popover = styled(Box)(() => ({
  position: "absolute",
  zIndex: 2,
  top: "calc(100% + 12px)",
}));

const StyledButtonBase = styled(ButtonBase, {
  shouldForwardProp: (prop) => prop !== "show",
})<ButtonBaseProps & { show: boolean }>(({ theme, show, disabled }) => ({
  fontFamily: "inherit",
  fontSize: 15,
  position: "relative",
  display: "flex",
  alignItems: "center",
  textAlign: "left",
  padding: theme.spacing(1),
  whiteSpace: "nowrap",
  backgroundColor: disabled
    ? theme.vars.palette.background.disabled
    : theme.vars.palette.background.default,
  color: disabled
    ? theme.vars.palette.text.disabled
    : theme.vars.palette.text.primary,
  border: `1px solid ${theme.vars.palette.border.main}`,
  ...(show && {
    color: theme.vars.palette.primary.dark,
    "& .swatch": {
      boxShadow: `inset 0 0 0 2px ${theme.vars.palette.primary.light}`,
    },
  }),
}));

export default function ColorPicker(props: Props): FCReturn {
  const [show, setShow] = useState(false);

  const handleClick = () => {
    setShow((prevShow) => !prevShow);
  };

  const handleClose = () => {
    setShow(false);
  };

  const handleChange: ColorChangeHandler = (newColor) => {
    props.onChange && props.onChange(newColor.hex);
  };

  return (
    <ErrorWrapper
      error={props.errorMessage || undefined}
      id="colour-picker-error"
    >
      <Root inline={props.inline}>
        {props.inline ? (
          <Typography sx={{ mr: 2 }} variant="body2" component="label">
            {props.label}:{" "}
          </Typography>
        ) : (
          <Typography sx={{ pb: 1 }} variant="body1" component="label">
            {props.label}
          </Typography>
        )}
        <StyledButtonBase
          show={show}
          onClick={handleClick}
          disableRipple
          disabled={props.disabled}
          aria-label={props.label}
        >
          <Swatch sx={{ backgroundColor: props.color }} className="swatch" />
          {props.color}
        </StyledButtonBase>
        {show ? (
          <Popover className="popover">
            <Cover
              onClick={handleClose}
              aria-label="Close Colour Picker"
              disableRipple
            />
            <ChromePicker
              color={props.color}
              disableAlpha={true}
              onChange={handleChange}
            />
          </Popover>
        ) : null}
      </Root>
    </ErrorWrapper>
  );
}
