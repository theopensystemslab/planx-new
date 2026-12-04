import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import SimpleExpand from "@planx/components/shared/Preview/SimpleExpand";
import { useExternalPortals } from "hooks/data/useExternalPortal";
import { ExternalPortals } from "pages/FlowEditor/components/Sidebar/Search/ExternalPortalList/ExternalPortals";
import InputLegend from "ui/editor/InputLegend";

const NestedFlows = () => {
  const { externalPortals, loading } = useExternalPortals();

  if (loading) return <Typography>Loading nested flows...</Typography>;

  if (!externalPortals.length)
    return <Typography>This flow does not have any nested flows.</Typography>;

  return (
    <Box data-testid="searchExternalPortalList">
      <InputLegend>Nested flows</InputLegend>
      <Typography variant="body1" sx={{ my: 2 }}>
        Your service contains the following nested flows:
      </Typography>
      <ExternalPortals externalPortals={externalPortals} />
    </Box>
  );
};

const ExternalPortalList = () => (
  <Box sx={{ pt: 2 }}>
    <SimpleExpand
      buttonText={{
        open: "Show nested flows",
        closed: "Hide nested flows",
      }}
      id="externalPortalsToggle"
    >
      <Box sx={{ py: 2 }}>
        <NestedFlows />
      </Box>
    </SimpleExpand>
  </Box>
);

export default ExternalPortalList;
