import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import AppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Container from "@mui/material/Container";
import IconButton from "@mui/material/IconButton";
import type { Theme } from "@mui/material/styles";
import { styled } from "@mui/material/styles";
import MuiToolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { clearLocalFlowIdb } from "lib/local.idb";
import { capitalize } from "lodash";
import { useAnalyticsTracking } from "pages/FlowEditor/lib/analytics/provider";
import React, { useRef, useState } from "react";
import {
  FONT_WEIGHT_SEMI_BOLD,
  getBorderedFocusStyle,
  LINE_HEIGHT_BASE,
} from "theme";
import { ApplicationPath } from "types";
import PlayOutlineIcon from "ui/icons/PlayOutline";
import Reset from "ui/icons/Reset";
import { CustomLink } from "ui/shared/CustomLink/CustomLink";
import { LightColorScheme } from "ui/shared/LightColorScheme";

import { useStore } from "../../pages/FlowEditor/lib/store";
import AnalyticsDisabledBanner from "../AnalyticsDisabled/AnalyticsDisabledBanner";
import { ConfirmationDialog } from "../ConfirmationDialog";
import { SectionNavBar } from "./Sections/NavBar";

export const HEADER_HEIGHT_PUBLIC = 74;

const Root = styled(AppBar)(({ theme }) => ({
  color: theme.vars.palette.common.white,
}));

const PublicHeader = styled(MuiToolbar)(() => ({
  height: HEADER_HEIGHT_PUBLIC,
}));

const InnerContainer = styled(Box)(() => ({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
}));

const LeftBox = styled(Box)(({ theme }) => ({
  display: "flex",
  flexGrow: 1,
  flexShrink: 0,
  flexBasis: "140px",
  justifyContent: "start",
  gap: theme.spacing(1.5),
}));

const RightBox = styled(Box)(() => ({
  display: "flex",
  flexGrow: 0,
  flexShrink: 0,
  flexBasis: "140px",
  justifyContent: "end",
}));

const Logo = styled("img")(() => ({
  height: HEADER_HEIGHT_PUBLIC - 5,
  width: "100%",
  maxWidth: 140,
  maxHeight: HEADER_HEIGHT_PUBLIC - 20,
  objectFit: "contain",
  "@media print": {
    filter: "invert(1)",
  },
}));

const ServiceTitleRoot = styled("span")(({ theme }) => ({
  display: "flex",
  alignItems: "center",
  gap: theme.spacing(1),
  flexGrow: 1,
  flexShrink: 1,
  lineHeight: LINE_HEIGHT_BASE,
  fontWeight: FONT_WEIGHT_SEMI_BOLD,
  paddingBottom: theme.spacing(1.5),
  [theme.breakpoints.up("md")]: {
    paddingBottom: 0,
    paddingLeft: theme.spacing(2),
    paddingRight: theme.spacing(2),
  },
}));

const TeamBrand: React.FC = () => {
  const [teamSettings, teamName, teamTheme] = useStore((state) => [
    state.teamSettings,
    state.teamName,
    state.teamTheme,
  ]);

  const [logoFailed, setLogoFailed] = useState(false);

  const showLogo = teamTheme?.logo && !logoFailed;

  if (showLogo) {
    const altText = teamSettings?.homepage
      ? `${teamName} Homepage (opens in a new tab)`
      : `${teamName} Logo`;

    const logo = (
      <Logo
        alt={altText}
        src={teamTheme.logo!}
        onError={() => setLogoFailed(true)}
      />
    );

    return teamSettings?.homepage ? (
      <CustomLink
        to={teamSettings.homepage}
        target="_blank"
        rel="noopener noreferrer"
        sx={(theme) => ({
          display: "flex",
          alignItems: "center",
          textDecoration: "none",
          "&:focus-visible": getBorderedFocusStyle(theme),
        })}
      >
        {logo}
      </CustomLink>
    ) : (
      <Box sx={{ display: "flex", alignItems: "center" }}>{logo}</Box>
    );
  }

  const teamDisplayName = (
    <Typography
      variant="h4"
      component="span"
      sx={{ whiteSpace: "nowrap", fontWeight: FONT_WEIGHT_SEMI_BOLD }}
    >
      {teamName || "Plan✕"}
    </Typography>
  );

  return teamSettings?.homepage ? (
    <CustomLink
      to={teamSettings.homepage}
      target="_blank"
      rel="noopener noreferrer"
      sx={{
        display: "flex",
        alignItems: "center",
        textDecoration: "none",
        color: "common.white",
      }}
    >
      {teamDisplayName}
    </CustomLink>
  ) : (
    teamDisplayName
  );
};

const PublicToolbar: React.FC<{
  showResetButton?: boolean;
}> = ({ showResetButton = true }) => {
  const [path, id] = useStore((state) => [state.path, state.id]);
  const navigate = useNavigate();

  // Center the service title on desktop layouts, or drop it to second line on mobile
  // ref https://design-system.service.gov.uk/styles/page-template/
  const showCentredServiceTitle = useMediaQuery((theme: Theme) =>
    theme.breakpoints.up("md"),
  );

  const { trackEvent } = useAnalyticsTracking();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const openConfirmationDialog = () => setIsDialogOpen(true);

  const handleRestart = async (isConfirmed: boolean) => {
    setIsDialogOpen(false);
    if (isConfirmed) {
      trackEvent({
        event: "flowDirectionChange",
        metadata: null,
        flowDirection: "reset",
      });

      // Clear local session data from IndexDB if non-Save & Return
      if (path === ApplicationPath.SingleSession) {
        await clearLocalFlowIdb(id);
      }

      // Navigate back to start of flow
      navigate({
        to: ".",
        search: (prev) => ({
          // Preserving e.g. `analytics=false` if applicable
          ...prev,
          // Resetting Save & Return
          sessionId: undefined,
          email: undefined,
          stripeSessionId: undefined,
          cancelled: undefined,
        }),
        reloadDocument: true,
      });
    }
  };

  return (
    <>
      <PublicHeader disableGutters>
        <Container maxWidth="contentWrap">
          <InnerContainer>
            <LeftBox>
              <TeamBrand />
            </LeftBox>
            {showCentredServiceTitle && <ServiceTitle />}
            <RightBox>
              {showResetButton && (
                // Sits on the header colour, so always use the light palette regardless of the user's colour scheme
                <LightColorScheme>
                  <IconButton
                    color="secondary"
                    onClick={openConfirmationDialog}
                    aria-label="Restart Application"
                    size="large"
                    aria-describedby="restart-application-description"
                    sx={{ "@media print": { color: "common.black" } }}
                  >
                    <Reset color="inherit" />
                    <Typography
                      id="restart-application-description"
                      variant="body2"
                      sx={{
                        pl: 0.5,
                        fontSize: "small",
                        fontWeight: FONT_WEIGHT_SEMI_BOLD,
                      }}
                    >
                      Restart
                    </Typography>
                  </IconButton>
                </LightColorScheme>
              )}
            </RightBox>
          </InnerContainer>
        </Container>
      </PublicHeader>
      {!showCentredServiceTitle && (
        <Container maxWidth={false}>
          <ServiceTitle />
        </Container>
      )}
      <SectionNavBar />
      <AnalyticsDisabledBanner />
      <ConfirmationDialog
        open={isDialogOpen}
        onClose={handleRestart}
        confirmText="Yes"
        cancelText="No"
      >
        <Typography>
          Are you sure you want to restart? This will delete your previous
          answers
        </Typography>
      </ConfirmationDialog>
    </>
  );
};

const ServiceTitle: React.FC = () => {
  const flowName = useStore((state) => state.flowName);
  const location = useLocation();
  const path = location.pathname.split("/").slice(-1)[0];

  return (
    <ServiceTitleRoot data-testid="service-title">
      {(path === "preview" || path === "draft") && (
        // Sits on the header colour, so always use the light palette regardless of the user's colour scheme
        <LightColorScheme>
          <Chip
            label={capitalize(path)}
            variant="notApplicableTag"
            size="medium"
            icon={
              {
                preview: <PlayArrowIcon fontSize="small" />,
                draft: <PlayOutlineIcon fontSize="small" />,
              }[path]
            }
          />
        </LightColorScheme>
      )}
      <Typography component="span" variant="h4">
        {flowName}
      </Typography>
    </ServiceTitleRoot>
  );
};

const Toolbar: React.FC = () => {
  const location = useLocation();
  const path = location.pathname.split("/").slice(-1)[0] || undefined;
  const [flowSlug, previewEnvironment] = useStore((state) => [
    state.flowSlug,
    state.previewEnvironment,
  ]);

  // Editor and custom domains share a path, so we need to rely on previewEnvironment
  if (
    previewEnvironment === "editor" &&
    path !== "draft" &&
    path !== "preview"
  ) {
    return null;
  }

  switch (path) {
    case flowSlug: // Custom domains
    case "published":
    case "preview":
    case "draft":
    case "pay":
      return <PublicToolbar />;
    default:
      return <PublicToolbar showResetButton={false} />;
  }
};

const Header: React.FC = () => {
  const headerRef = useRef<HTMLDivElement>(null);
  const teamTheme = useStore((state) => state.teamTheme);

  return (
    <Box>
      <Root
        position="static"
        elevation={0}
        color="transparent"
        ref={headerRef}
        sx={(theme) => ({
          backgroundColor:
            teamTheme?.primaryColour || theme.vars.palette.background.dark,
          "@media print": {
            backgroundColor: theme.vars.palette.common.white,
            color: theme.vars.palette.common.black,
          },
        })}
      >
        <Toolbar />
      </Root>
    </Box>
  );
};

export default Header;
