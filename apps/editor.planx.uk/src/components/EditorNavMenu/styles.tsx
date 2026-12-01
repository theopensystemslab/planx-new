import Box from "@mui/material/Box";
import Chip, { chipClasses } from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import { styled } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import { cardBoxShadow, FONT_WEIGHT_SEMI_BOLD } from "theme";

export const MENU_WIDTH_COMPACT = 48;
export const MENU_WIDTH_FULL = 210;

export const Root = styled(Box, {
  shouldForwardProp: (prop) => prop !== "compact",
})<{ compact?: boolean }>(({ theme, compact }) => ({
  width: compact ? MENU_WIDTH_COMPACT : MENU_WIDTH_FULL,
  flexShrink: 0,
  background: theme.vars.palette.background.paper,
  borderRight: `1px solid ${theme.vars.palette.border.light}`,
  zIndex: theme.zIndex.appBar,
  "@media print": {
    display: "none",
  },
}));

export const NavBarContainer = styled(Box)(() => ({
  display: "flex",
  flexDirection: "column",
  height: "100vh",
  position: "sticky",
  width: "inherit",
  top: 0,
}));

export const NavScrollArea = styled(Box)(() => ({
  flex: 1,
  minHeight: 0,
  overflowY: "auto",
  display: "flex",
  flexDirection: "column",
}));

export const MenuWrap = styled("ul", {
  shouldForwardProp: (prop) => prop !== "compact",
})<{ compact?: boolean }>(({ theme, compact }) => ({
  listStyle: "none",
  margin: 0,
  padding: compact ? 0 : theme.spacing(0, 0.5, 1, 0.5),
}));

export const MenuItem = styled("li")(() => ({
  listStyle: "none",
  margin: 0,
}));

export const MenuTitle = styled(Typography)(({ theme }) => ({
  fontWeight: FONT_WEIGHT_SEMI_BOLD,
  paddingTop: theme.spacing(0.1),
  textAlign: "left",
})) as typeof Typography;

export const MenuButton = styled(IconButton, {
  shouldForwardProp: (prop) => prop !== "isActive",
})<{ isActive: boolean }>(({ theme, isActive, disabled }) => ({
  position: "relative",
  color: theme.vars.palette.text.primary,
  width: "100%",
  justifyContent: "flex-start",
  gap: theme.spacing(0.65),
  alignItems: "center",
  borderRadius: 0,
  padding: theme.spacing(1.25, 0.75),
  "&:hover": {
    background: theme.vars.palette.background.disabled,
  },
  ...(isActive && {
    background: theme.vars.palette.secondary.main,
    color: theme.vars.palette.text.primary,
    "&::after": {
      content: '""',
      position: "absolute",
      top: 0,
      bottom: 0,
      right: 0,
      width: "4px",
      backgroundColor: theme.vars.palette.grey[700],
    },
  }),
  ...(disabled && {
    color: theme.vars.palette.text.disabled,
    "&:hover": {
      background: "none",
    },
  }),
  "& > svg": {
    opacity: 0.75,
  },
}));

export const TeamCard = styled(Box)(({ theme }) => ({
  borderRadius: theme.shape.borderRadius,
  boxShadow: cardBoxShadow,
  overflow: "hidden",
  backgroundColor: theme.vars.palette.background.default,
}));

export const TeamSectionGroup = styled(Box, {
  shouldForwardProp: (prop) => prop !== "teamColour",
})<{ teamColour?: string }>(({ theme, teamColour }) => ({
  borderLeft: `6px solid ${teamColour || theme.vars.palette.primary.main}`,
  overflow: "hidden",
}));

export const AccordionContent = styled("ul")(({ theme }) => ({
  listStyle: "none",
  margin: theme.spacing(0, 0, 1, 1.6),
  padding: 0,
  borderLeft: `2px solid ${theme.vars.palette.border.main}`,
  paddingLeft: 0,
}));

export const Subtitle = styled(Typography)(({ theme }) => ({
  display: "block",
  color: theme.vars.palette.text.secondary,
  padding: theme.spacing(1.5, 0.8, 0.5, 0.8),
  fontSize: "0.8rem",
  fontWeight: FONT_WEIGHT_SEMI_BOLD,
}));

export const StyledChip = styled(Chip)(({ theme }) => ({
  height: "16px",
  fontSize: "0.625rem",
  fontWeight: FONT_WEIGHT_SEMI_BOLD,
  borderRadius: theme.shape.borderRadius,
  margin: theme.spacing(0.15, 0.2, 0, 0),
  marginLeft: "auto",
  [`& .${chipClasses.label}`]: {
    padding: theme.spacing(0, 0.35),
  },
}));

export const BadgeChip = styled(Chip)(({ theme }) => ({
  height: "22px",
  fontSize: "0.75rem",
  fontWeight: FONT_WEIGHT_SEMI_BOLD,
  borderRadius: theme.shape.borderRadius,
  margin: theme.spacing(0.15, 0, 0, 0),
  marginLeft: "auto",
  minWidth: "22px",
  [`& .${chipClasses.label}`]: {
    padding: theme.spacing(0, 0.5),
  },
  [`&.${chipClasses.colorDefault}`]: {
    backgroundColor: theme.vars.palette.secondary.dark,
  },
}));
