import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import Box from "@mui/material/Box";
import Collapse from "@mui/material/Collapse";
import { styled } from "@mui/material/styles";
import Tabs, { tabsClasses } from "@mui/material/Tabs";
import ToggleButton from "@mui/material/ToggleButton";
import { useParams, useRouteContext, useRouter } from "@tanstack/react-router";
import React, { useState } from "react";
import { useLocation } from "react-use";
import StyledTab from "ui/editor/StyledTab";

import { useStore } from "../../lib/store";
import Customisations from "./Customisations";
import { DebugConsole } from "./DebugConsole";
import EditHistory from "./EditHistory";
import { PreviewBrowser } from "./PreviewBrowser";
import { CheckForChangesToPublishButton } from "./Publish/CheckForChangesButton";
import Reviews from "./Review";
import Search from "./Search";

type SidebarTabs =
  "PreviewBrowser" | "History" | "Search" | "Console" | "Customise" | "Review";

const SIDEBAR_WIDTH = "500px";
const SIDEBAR_WIDTH_MINIMISED = "20px";

const Root = styled(Box)(({ theme }) => ({
  position: "relative",
  top: "0",
  right: "0",
  bottom: "0",
  display: "flex",
  flexShrink: 0,
  flexDirection: "column",
  borderLeft: `1px solid ${theme.vars.palette.border.main}`,
  background: theme.vars.palette.background.paper,
  zIndex: 1,
}));

const SidebarContainer = styled(Box)(({ theme }) => ({
  overflow: "auto",
  flex: 1,
  background: theme.vars.palette.background.default,
  position: "relative",
}));

const SidebarWrapper = styled(Box)(() => ({
  width: SIDEBAR_WIDTH,
  display: "flex",
  flexDirection: "column",
  flexShrink: 0,
  flexGrow: 1,
  height: "100%",
}));

const StyledToggleButton = styled(ToggleButton)(({ theme }) => ({
  background: theme.vars.palette.background.paper,
  border: `1px solid ${theme.vars.palette.border.main}`,
  borderImage: `linear-gradient(to right, ${theme.vars.palette.border.main} 50%, transparent 50%) 30% 1`,
  position: "absolute",
  width: "40px",
  height: "40px",
  left: "-20px",
  top: theme.spacing(1),
  boxShadow: "none",
  color: theme.vars.palette.text.primary,
  "& > svg": {
    fontSize: "1.875rem",
  },
  "&:hover": {
    background: theme.vars.palette.background.paper,
    boxShadow: "none",
  },
}));

const Header = styled("header")(({ theme }) => ({
  padding: theme.spacing(1, 2),
}));

const TabList = styled(Box)(({ theme }) => ({
  position: "relative",
  "&::after": {
    content: "''",
    position: "absolute",
    bottom: 0,
    left: 0,
    width: "100%",
    height: "1px",
    backgroundColor: theme.vars.palette.border.main,
  },
  [`& .${tabsClasses.root}`]: {
    minHeight: "0",
    padding: theme.spacing(0, 1.75),
  },
  [`& .${tabsClasses.indicator}`]: {
    display: "none",
  },
}));

const Sidebar: React.FC = React.memo(() => {
  const [toggleSidebar, showSidebar, isTemplatedFrom, isTemplate] = useStore(
    (state) => [
      state.toggleSidebar,
      state.showSidebar,
      state.isTemplatedFrom,
      state.isTemplate,
    ],
  );

  const defaultActiveTab =
    isTemplatedFrom || isTemplate ? "Customise" : "PreviewBrowser";
  const [activeTab, setActiveTab] = useState<SidebarTabs>(defaultActiveTab);
  const { team } = useParams({ from: "/_authenticated/app/$team/$flow" });
  const { rootFlow } = useRouteContext({
    from: "/_authenticated/app/$team/$flow",
  });

  const handleChange = (
    _event: React.SyntheticEvent,
    newValue: SidebarTabs,
  ) => {
    setActiveTab(newValue);
  };

  const router = useRouter();
  const { origin } = useLocation();

  const previewPath = router.buildLocation({
    to: "/$team/$flow/preview",
    params: { team, flow: rootFlow },
  }).href;

  const previewURL = `${origin}${previewPath}`;

  return (
    <Root>
      <Collapse
        in={showSidebar}
        orientation="horizontal"
        collapsedSize={SIDEBAR_WIDTH_MINIMISED}
        sx={{ height: "100%" }}
        easing={"ease-in-out"}
        timeout={200}
      >
        <SidebarWrapper>
          <StyledToggleButton onClick={toggleSidebar} value="toggleSidebar">
            {showSidebar ? <ChevronRightIcon /> : <ChevronLeftIcon />}
          </StyledToggleButton>
          <Header>
            <CheckForChangesToPublishButton
              previewURL={previewURL}
              isCustomiseTabOpen={activeTab === "Customise"}
              onViewCustomisations={() => setActiveTab("Customise")}
            />
          </Header>

          <TabList>
            <Tabs onChange={handleChange} value={activeTab} aria-label="">
              {(isTemplatedFrom || isTemplate) && (
                <StyledTab value="Customise" label="Customise" />
              )}
              {!isTemplate && (
                <StyledTab value="PreviewBrowser" label="Preview" />
              )}
              <StyledTab value="History" label="History" />
              <StyledTab value="Search" label="Search" />
              {!isTemplatedFrom && (
                <StyledTab value="Review" label="To review" />
              )}
              <StyledTab value="Console" label="Console" />
            </Tabs>
          </TabList>
          {activeTab === "Customise" && (
            <SidebarContainer>
              <Customisations />
            </SidebarContainer>
          )}
          {activeTab === "PreviewBrowser" && (
            <SidebarContainer>
              <PreviewBrowser />
            </SidebarContainer>
          )}
          {activeTab === "History" && (
            <SidebarContainer>
              <EditHistory />
            </SidebarContainer>
          )}
          {activeTab === "Search" && (
            <SidebarContainer>
              <Search />
            </SidebarContainer>
          )}
          {activeTab === "Console" && (
            <SidebarContainer>
              <DebugConsole />
            </SidebarContainer>
          )}
          {activeTab === "Review" && (
            <SidebarContainer>
              <Reviews />
            </SidebarContainer>
          )}
        </SidebarWrapper>
      </Collapse>
    </Root>
  );
});

export default Sidebar;
