import type { Theme } from "@mui/material/styles";
import { styled } from "@mui/material/styles";
import Table from "@mui/material/Table";
import TableCell, { tableCellClasses } from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import { getInputFocusStyle } from "theme";

import { CustomLink } from "../../../../ui/shared/CustomLink/CustomLink";

export const SpacerTableRow = styled(TableRow)(({ theme }) => ({
  height: theme.spacing(3),
  backgroundColor: `${theme.vars.palette.background.paper} !important`,
  pointerEvents: "none",
  [`& .${tableCellClasses.root}`]: {
    padding: "0 !important",
    borderBottom: `1px solid ${theme.vars.palette.border.main} !important`,
  },
}));

export const StyledTable = styled(Table)(({ theme }) => ({
  marginTop: theme.spacing(2),
  marginBottom: theme.spacing(2),
  zIndex: 1,
  position: "relative",
  borderCollapse: "separate",
  borderSpacing: 0,
  [`& .${tableCellClasses.root}`]: {
    padding: theme.spacing(1.5, 2),
    borderBottom: `1px solid ${theme.vars.palette.border.main}`,
  },
}));

export const StyledTableHead = styled(TableHead)(({ theme }) => ({
  [`& .${tableCellClasses.root}`]: {
    backgroundColor: theme.vars.palette.background.default,
    borderTop: `1px solid ${theme.vars.palette.border.main}`,
    borderBottom: `1px solid ${theme.vars.palette.border.main}`,
    position: "sticky",
    top: 0,
    zIndex: theme.zIndex.appBar,
    "&:first-of-type": {
      borderLeft: `1px solid ${theme.vars.palette.border.main}`,
    },
    "&:last-of-type": {
      borderRight: `1px solid ${theme.vars.palette.border.main}`,
    },
  },
}));

export const StyledTableRow = styled(TableRow, {
  shouldForwardProp: (prop) =>
    prop !== "isTemplated" && prop !== "isPattern" && prop !== "clickable",
})<{ isTemplated?: boolean; isPattern?: boolean; clickable?: boolean }>(({
  theme,
  isTemplated,
  isPattern,
  clickable = true,
}) => {
  let hoverBackground: string | undefined;
  if (clickable && isTemplated) {
    hoverBackground = theme.vars.palette.template.main;
  } else if (clickable && isPattern) {
    hoverBackground = theme.vars.palette.pattern.dark;
  } else if (clickable) {
    hoverBackground = theme.vars.palette.background.paper;
  }

  const getBackgroundColor = (
    theme: Theme,
    isTemplated?: boolean,
    isPattern?: boolean,
  ): string => {
    if (isTemplated) return theme.vars.palette.template.light;
    if (isPattern) return theme.vars.palette.pattern.light;
    return theme.vars.palette.background.default;
  };

  return {
    position: "relative",
    backgroundColor: getBackgroundColor(theme, isTemplated, isPattern),
    "&:hover": {
      backgroundColor: hoverBackground,
    },
    "& > td:first-of-type": {
      borderLeft: `1px solid ${theme.vars.palette.border.main}`,
    },
    "& > td:last-of-type": {
      borderRight: `1px solid ${theme.vars.palette.border.main}`,
    },
    "& .actions-cell": {
      cursor: "default",
      position: "relative",
      zIndex: 2,
      height: "80px",
      "& > div, & button": {
        position: "absolute",
        left: 0,
        top: 0,
        width: "100%",
        height: "100%",
      },
    },
  };
});

export const FlowRowLink = styled(CustomLink)(({ theme }) => ({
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

export const FlowTitleCell = styled(TableCell)(() => ({
  width: "100%",
  minWidth: "240px",
}));

export const FlowStatusCell = styled(TableCell)(() => ({
  width: "11%",
  minWidth: "150px",
}));

export const FlowDateCell = styled(TableCell)(() => ({
  width: "20%",
  minWidth: "240px",
}));

export const FlowActionsCell = styled(TableCell)(({ theme }) => ({
  width: "5%",
  maxWidth: "100px",
  backgroundColor: theme.vars.palette.background.paper,
  borderLeft: `1px solid ${theme.vars.palette.border.main}`,
}));
