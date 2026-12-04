import SchoolIcon from "@mui/icons-material/School";
import Box from "@mui/material/Box";
import { styled } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import { Link } from "@tanstack/react-router";
import { useParams } from "@tanstack/react-router";

const Root = styled(Box)(({ theme }) => ({
  display: "flex",
  gap: theme.spacing(1),
  width: "300px",
  padding: theme.spacing(2),
  background: theme.vars.palette.background.paper,
  border: `1px solid ${theme.vars.palette.border.main}`,
  position: "relative",
  marginTop: theme.spacing(1),
  borderRadius: "4px",
  "&::before": {
    content: "''",
    position: "absolute",
    top: "-11px",
    left: `calc(50% - 1px)`,
    width: "2px",
    height: theme.spacing(1),
    background: theme.vars.palette.flow.line,
  },
}));

export const GetStarted: React.FC = () => {
  const { team } = useParams({ strict: false });

  return (
    <Root>
      <SchoolIcon />
      <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
        <Typography variant="body1">
          <strong>Starting a new flow?</strong>
        </Typography>
        <Typography variant="body2">
          Visit the{" "}
          <Link to="/app/$team/tutorials" params={{ team: team! }}>
            guides and tutorials
          </Link>{" "}
          to get started.
        </Typography>
      </Box>
    </Root>
  );
};
