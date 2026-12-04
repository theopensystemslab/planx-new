import Box from "@mui/material/Box";
import { styled } from "@mui/material/styles";
import { cardBoxShadow, getInputFocusStyle } from "theme";

import { CustomLink } from "../../../../ui/shared/CustomLink/CustomLink";

export const Card = styled("li")(({ theme }) => ({
  listStyle: "none",
  position: "relative",
  display: "flex",
  flexDirection: "column",
  justifyContent: "stretch",
  borderRadius: theme.shape.borderRadius,
  backgroundColor: theme.vars.palette.background.default,
  border: `1px solid ${theme.vars.palette.border.light}`,
  boxShadow: cardBoxShadow,
  "&:hover": {
    backgroundColor: theme.vars.palette.background.paper,
  },
}));

export const CardBanner = styled(Box)(({ theme }) => ({
  width: "100%",
  background: theme.vars.palette.template.main,
  padding: theme.spacing(0.5, 2),
  borderBottom: `1px solid ${theme.vars.palette.border.main}`,
  display: "flex",
  alignItems: "center",
  gap: theme.spacing(0.4),
}));

export const PatternCardBanner = styled(Box)(({ theme }) => ({
  width: "100%",
  background: theme.vars.palette.pattern.main,
  padding: theme.spacing(0.5, 2),
  borderBottom: `1px solid ${theme.vars.palette.border.main}`,
  display: "flex",
  alignItems: "center",
  gap: theme.spacing(0.4),
}));

export const CardContent = styled(Box)(({ theme }) => ({
  height: "100%",
  textDecoration: "none",
  color: "currentColor",
  padding: theme.spacing(2, 2, 1.5),
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-start",
  gap: theme.spacing(1.5),
  margin: 0,
  width: "100%",
}));

export const FlowCardLink = styled(CustomLink)(({ theme }) => ({
  position: "absolute",
  left: 0,
  top: 0,
  width: "100%",
  height: "100%",
  zIndex: 1,
  "&:focus": {
    ...getInputFocusStyle(theme),
  },
  "&:focus-visible": {
    backgroundColor: "transparent",
  },
})) as typeof CustomLink;

export const LinkSubText = styled(Box)(({ theme }) => ({
  color: theme.vars.palette.text.secondary,
  fontWeight: "normal",
  paddingTop: theme.spacing(0.75),
}));
