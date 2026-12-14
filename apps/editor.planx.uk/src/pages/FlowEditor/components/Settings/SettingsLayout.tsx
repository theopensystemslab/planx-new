import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import { styled, useTheme } from "@mui/material/styles";
import type { SvgIconProps } from "@mui/material/SvgIcon";
import Tabs, { tabsClasses } from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { createLink, useMatchRoute } from "@tanstack/react-router";
import type { NavLinkOptions } from "components/EditorNavMenu/types";
import StyledTab from "ui/editor/StyledTab";

export interface SettingsLink {
  label: string;
  link: NavLinkOptions;
  icon: React.ComponentType<SvgIconProps>;
  condition?: boolean;
}

interface Props {
  title: string;
  settingsLinks: SettingsLink[];
  children: React.ReactNode;
  topOffset?: number;
}

const TabLink = createLink(StyledTab);

const TabList = styled(Box)(({ theme }) => ({
  position: "relative",
  marginLeft: theme.spacing(-0.75),
  width: `(calc(100% + ${theme.spacing(1.5)}))`,
  [`& .${tabsClasses.indicator}`]: {
    display: "none",
  },
}));

const SettingsLayout: React.FC<Props> = ({
  title,
  settingsLinks,
  children,
  topOffset = 0,
}) => {
  const matchRoute = useMatchRoute();
  const theme = useTheme();
  const isScrollable = useMediaQuery(theme.breakpoints.down("contentWrap"));

  const filteredLinks = settingsLinks.filter(
    (link) => link.condition === undefined || link.condition,
  );

  const isLinkActive = ({ link }: SettingsLink) =>
    Boolean(matchRoute({ ...link, fuzzy: true }));

  const activeTab =
    filteredLinks.find(isLinkActive)?.label ?? filteredLinks[0]?.label;

  return (
    <Box sx={{ width: "100%", bgcolor: "background.paper" }}>
      <Box
        sx={(theme) => ({
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          bgcolor: "background.default",
          paddingTop: theme.spacing(3 + topOffset),
          [theme.breakpoints.up("lg")]: {
            paddingTop: theme.spacing(5 + topOffset),
          },
        })}
      >
        <Container maxWidth="contentWrap">
          <Typography variant="h2" component="h1" gutterBottom>
            {title}
          </Typography>
        </Container>
      </Box>
      {settingsLinks && (
        <Box
          sx={(theme) => ({
            position: "sticky",
            top: 0,
            zIndex: theme.zIndex.appBar - 1,
            width: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            bgcolor: "background.default",
            borderBottom: `1px solid ${theme.vars.palette.border.light}`,
          })}
        >
          <Container maxWidth="contentWrap">
            <TabList>
              <Tabs
                variant={isScrollable ? "scrollable" : "standard"}
                scrollButtons="auto"
                value={activeTab}
                aria-label={title}
              >
                {filteredLinks ? (
                  filteredLinks.map(({ label, link, icon: Icon }) => (
                    <TabLink
                      size="large"
                      key={label}
                      value={label}
                      label={label}
                      icon={Icon ? <Icon /> : undefined}
                      iconPosition="start"
                      aria-current={label === activeTab ? "page" : undefined}
                      {...link}
                    />
                  ))
                ) : (
                  <></>
                )}
              </Tabs>
            </TabList>
          </Container>
        </Box>
      )}
      <Container maxWidth="contentWrap">{children}</Container>
    </Box>
  );
};

export default SettingsLayout;
