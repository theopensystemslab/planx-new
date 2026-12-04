import Avatar from "@mui/material/Avatar";
import { styled } from "@mui/material/styles";
import TableRow from "@mui/material/TableRow";
import { FONT_WEIGHT_SEMI_BOLD } from "theme";

export const StyledAvatar = styled(Avatar)(({ theme }) => ({
  background: theme.vars.palette.text.primary,
  color: theme.vars.palette.background.paper,
  fontSize: "1em",
  fontWeight: FONT_WEIGHT_SEMI_BOLD,
  marginRight: theme.spacing(1),
}));

export const StyledTableRow = styled(TableRow)(({ theme }) => ({
  background: theme.vars.palette.background.default,
  "&:nth-of-type(even)": {
    background: theme.vars.palette.background.paper,
  },
}));
