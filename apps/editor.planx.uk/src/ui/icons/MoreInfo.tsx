import QuestionMarkIcon from "@mui/icons-material/QuestionMark";
import Box from "@mui/material/Box";
import { styled } from "@mui/material/styles";

export default function MoreInfoIcon() {
  const Root = styled(Box)(({ theme }) => ({
    border: `3px solid ${theme.vars.palette.primary.main}`,
    color: theme.vars.palette.primary.main,
    borderRadius: "50%",
    height: 32,
    width: 32,
    padding: 0,
    position: "relative",
    "&:hover": {
      backgroundColor: theme.vars.palette.primary.main,
      color: theme.vars.palette.primary.contrastText,
      borderColor: theme.vars.palette.primary.main,
    },
  }));

  return (
    <Root data-testid="more-info-icon">
      <QuestionMarkIcon
        sx={{
          position: "absolute",
          left: 3,
          top: 0,
          width: 20,
        }}
      />
    </Root>
  );
}
