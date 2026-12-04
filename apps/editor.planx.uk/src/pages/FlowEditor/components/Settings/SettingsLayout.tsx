import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import { styled, useTheme } from "@mui/material/styles";
import type { SvgIconProps } from "@mui/material/SvgIcon";
import Tabs, { tabsClasses } from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useNavigate } from "@tanstack/react-router";
import { useLocation } from "react-use";
import StyledTab from "ui/editor/StyledTab";

export interface SettingsLink {
  label: string;
  path: string;
  icon: React.ComponentType<SvgIconProps>;
  condition?: boolean;
}

interface Props {
  title: string;
  settingsLinks: SettingsLink[];
  getNavigationPath: (path: string) => string;
  children: React.ReactNode;
  topOffset?: number;
}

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
  getNavigationPath,
  children,
  topOffset = 0,
}) => {
  const navigate = useNavigate();
  const pathname = useLocation();
  const theme = useTheme();
  const isScrollable = useMediaQuery(theme.breakpoints.down("contentWrap"));

  const filteredLinks = settingsLinks.filter(
    (link) => link.condition === undefined || link.condition,
  );

  const activeTab =
    filteredLinks.find((link) =>
      pathname.href?.includes(getNavigationPath(link.path)),
    )?.path || filteredLinks[0]?.path;

  const handleChange = (_event: React.SyntheticEvent, newValue: string) => {
    navigate({ to: getNavigationPath(newValue) });
  };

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
                onChange={handleChange}
                value={activeTab}
                aria-label={title}
              >
                {filteredLinks ? (
                  filteredLinks.map(({ label, path, icon: Icon }) => (
                    <StyledTab
                      size="large"
                      key={path}
                      value={path}
                      label={label}
                      icon={Icon ? <Icon /> : undefined}
                      iconPosition="start"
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
