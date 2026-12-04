import Box from "@mui/material/Box";
import { styled } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import type { PropsWithChildren } from "react";

interface Props extends PropsWithChildren {
  heading?: string;
  message?: string;
  format?: "error" | "warning" | "info";
}

const Root = styled(Box, {
  shouldForwardProp: (prop) => prop !== "format",
})<Props>(({ theme, format }) => ({
  padding: theme.spacing(3),
  border: `5px solid ${theme.vars.palette.error.main}`,
  ...(format === "warning" && {
    borderColor: theme.vars.palette.warning.main,
  }),
  ...(format === "info" && {
    borderColor: theme.vars.palette.border.light,
    background: theme.vars.palette.background.default,
  }),
}));

function ErrorSummary(props: Props) {
  return (
    <Root role="status" data-testid="error-summary" {...props}>
      <Typography variant="h4" gutterBottom>
        {props.heading}
      </Typography>
      {props.message && (
        <Typography variant="body2">{props.message}</Typography>
      )}
      {props.children && props.children}
    </Root>
  );
}

export default ErrorSummary;
