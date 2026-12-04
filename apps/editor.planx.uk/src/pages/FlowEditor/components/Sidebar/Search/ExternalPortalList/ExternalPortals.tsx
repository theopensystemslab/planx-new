import ListItem from "@mui/material/ListItem";
import ListItemButton from "@mui/material/ListItemButton";
import Typography from "@mui/material/Typography";
import { createLink } from "@tanstack/react-router";
import type { ExternalPortal } from "hooks/data/useExternalPortal";

import { Root } from "./styles";

const ExternalPortalLink = createLink(ListItemButton);

interface ExternalPortalsProps {
  externalPortals: ExternalPortal[];
}

export const ExternalPortals: React.FC<ExternalPortalsProps> = ({
  externalPortals,
}) => {
  return (
    <Root>
      {externalPortals.map(({ id, slug, team }) => (
        <ListItem key={id} disablePadding>
          <ExternalPortalLink
            to="/app/$team/$flow"
            params={{ team: team.slug, flow: slug }}
            disableRipple
          >
            <Typography variant="body2">
              {team.slug} / {slug}
            </Typography>
          </ExternalPortalLink>
        </ListItem>
      ))}
    </Root>
  );
};
