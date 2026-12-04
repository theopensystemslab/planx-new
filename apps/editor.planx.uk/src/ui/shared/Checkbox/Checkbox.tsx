import type { BoxProps } from "@mui/material/Box";
import Box from "@mui/material/Box";
import { styled } from "@mui/material/styles";
import { getBorderedFocusStyle } from "theme";

const Root = styled(Box, {
  shouldForwardProp: (prop) =>
    !["disabled", "variant"].includes(prop.toString()),
})<BoxProps & { disabled?: boolean; variant?: "default" | "compact" }>(
  ({ theme, disabled, variant }) => ({
    display: "inline-flex",
    alignSelf: "flex-start",
    flexShrink: 0,
    position: "relative",
    width: 40,
    height: 40,
    borderColor: theme.vars.palette.text.primary,
    border: "2px solid",
    backgroundColor: theme.vars.palette.background.default,
    "&:focus-within": {
      ...getBorderedFocusStyle(theme),
      background: theme.vars.palette.background.default,
    },
    ...(disabled && {
      border: `2px solid ${theme.vars.palette.text.disabled}`,
      backgroundColor: theme.vars.palette.background.disabled,
      pointerEvents: "none",
    }),
    ...(variant === "compact" && {
      alignSelf: "center",
      width: 24,
      height: 24,
    }),
  }),
);

const Input = styled("input")<{ variant?: "default" | "compact" }>(
  ({ variant }) => ({
    opacity: 0,
    margin: "-2px",
    width: 44,
    height: 44,
    cursor: "pointer",
    ...(variant === "compact" && {
      width: 24,
      height: 24,
    }),
  }),
);

interface IconProps extends React.HTMLAttributes<HTMLSpanElement> {
  checked: boolean;
  disabled?: boolean;
  variant?: "default" | "compact";
}

const Icon = styled("span", {
  shouldForwardProp: (prop) =>
    !["checked", "disabled", "variant"].includes(prop.toString()),
})<IconProps>(({ theme, checked, disabled, variant }) => ({
  display: checked ? "block" : "none",
  content: "''",
  position: "absolute",
  height: 24,
  width: 12,
  borderBottom: "5px solid",
  borderRight: "5px solid",
  left: "50%",
  top: "42%",
  transform: "translate(-50%, -50%) rotate(45deg)",
  cursor: "pointer",
  pointerEvents: "none",
  ...(variant === "compact" && {
    height: 12,
    width: 7,
    borderBottom: "3px solid",
    borderRight: "3px solid",
    top: "44%",
  }),
  ...(disabled && {
    borderColor: theme.vars.palette.text.disabled,
  }),
}));

export interface Props {
  id?: string;
  checked: boolean;
  onChange?: (event?: React.MouseEvent<HTMLButtonElement, MouseEvent>) => void;
  inputProps?: React.InputHTMLAttributes<HTMLInputElement>;
  variant?: "default" | "compact";
  disabled?: boolean;
}

export default function Checkbox({
  id,
  checked,
  onChange,
  inputProps,
  variant = "default",
  disabled,
}: Props): FCReturn {
  const handleChange = () => {
    if (onChange) {
      onChange();
    }
  };

  return (
    <Root disabled={disabled} variant={variant}>
      <Input
        checked={checked}
        onChange={handleChange}
        aria-checked={checked}
        type="checkbox"
        id={id}
        data-testid={id}
        {...inputProps}
        variant={variant}
        disabled={disabled}
      />
      <Icon checked={checked} disabled={disabled} variant={variant} />
    </Root>
  );
}
