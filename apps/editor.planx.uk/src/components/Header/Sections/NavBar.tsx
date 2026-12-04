import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import { darken, styled } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import { useMatches } from "@tanstack/react-router";
import { capitalize } from "lodash";
import { DEFAULT_TONAL_OFFSET, FONT_WEIGHT_SEMI_BOLD } from "theme";
import { ApplicationPath } from "types";

import { useStore } from "../../../pages/FlowEditor/lib/store";
import {
  selectCurrentSectionIndex,
  selectCurrentSectionTitle,
  selectHasSections,
  selectSectionCount,
} from "../../../pages/FlowEditor/lib/store/selectors";
import { ProgressBar } from "./ProgressBar";

const StyledNavBar = styled("nav", {
  shouldForwardProp: (prop) => prop !== "primaryColour",
})<{ primaryColour?: string }>(({ theme, primaryColour }) => ({
  // Part of the header, so use the team's unadjusted colour (not lightened in dark mode)
  backgroundColor: primaryColour
    ? darken(primaryColour, DEFAULT_TONAL_OFFSET)
    : theme.vars.palette.primary.dark,
  padding: theme.spacing(1.5, 0),
  "@media print": {
    backgroundColor: theme.vars.palette.background.paper,
  },
}));

export const SectionNavBar: React.FC = () => {
  const [index, sectionCount, title, hasSections, saveToEmail, path] = useStore(
    (state) => [
      selectCurrentSectionIndex(state),
      selectSectionCount(state),
      selectCurrentSectionTitle(state),
      selectHasSections(state),
      state.saveToEmail,
      state.path,
    ],
  );
  const teamTheme = useStore((state) => state.teamTheme);
  const isSaveAndReturnLandingPage =
    path !== ApplicationPath.SingleSession && !saveToEmail;

  // Check all route matches, not just immediate parent of the layout
  const matches = useMatches();
  const isContentPage = matches.some(
    (match) =>
      match?.context &&
      "isContentPage" in match.context &&
      match.context.isContentPage === true,
  );
  const isViewApplicationPage = matches.some(
    (match) =>
      match?.context &&
      "isViewApplicationPage" in match.context &&
      match.context.isViewApplicationPage === true,
  );
  const isVisible =
    hasSections &&
    !isSaveAndReturnLandingPage &&
    !isContentPage &&
    !isViewApplicationPage;

  if (!isVisible) return null;

  return (
    <StyledNavBar
      data-testid="navigation-bar"
      primaryColour={teamTheme?.primaryColour}
    >
      <Container
        maxWidth="contentWrap"
        sx={{
          display: "flex",
          flexDirection: "column",
          gap: 0.5,
        }}
      >
        <Box
          sx={{
            display: "flex",
            flexDirection: "row",
            gap: 1,
          }}
        >
          <Typography
            variant="body2"
            sx={{ whiteSpace: "nowrap" }}
          >{`Section ${index} of ${sectionCount}`}</Typography>
          <Typography component="span">—</Typography>
          <Typography
            variant="body2"
            sx={{ fontWeight: FONT_WEIGHT_SEMI_BOLD }}
          >
            {capitalize(title)}
          </Typography>
        </Box>
        <ProgressBar />
      </Container>
    </StyledNavBar>
  );
};
