import List from "@mui/material/List";
import { styled } from "@mui/material/styles";

export const Root = styled(List)(({ theme }) => ({
  color: theme.vars.palette.text.primary,
  padding: theme.spacing(0.5, 0),
  backgroundColor: theme.vars.palette.background.default,
  border: `1px solid ${theme.vars.palette.border.light}`,
}));
