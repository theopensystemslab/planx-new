import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import AssignmentTurnedInIcon from "@mui/icons-material/AssignmentTurnedIn";
import CurrencyPoundIcon from "@mui/icons-material/CurrencyPound";
import DashboardIcon from "@mui/icons-material/Dashboard";
import FactCheckIcon from "@mui/icons-material/FactCheck";
import FlagIcon from "@mui/icons-material/Flag";
import FormatListBulletedIcon from "@mui/icons-material/FormatListBulleted";
import GroupIcon from "@mui/icons-material/Group";
import LayersIcon from "@mui/icons-material/Layers";
import LeaderboardIcon from "@mui/icons-material/Leaderboard";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import NotificationsActiveIcon from "@mui/icons-material/NotificationsActive";
import RateReviewIcon from "@mui/icons-material/RateReview";
import SchoolIcon from "@mui/icons-material/School";
import TravelExploreIcon from "@mui/icons-material/TravelExplore";
import TuneIcon from "@mui/icons-material/Tune";
import Box from "@mui/material/Box";
import Collapse from "@mui/material/Collapse";
import Divider from "@mui/material/Divider";
import {
  linkOptions,
  useMatches,
  useMatchRoute,
  useParams,
} from "@tanstack/react-router";
import AccountMenu from "components/AccountMenu";
import { useFlowAnalyticsLink } from "hooks/analyticsLinks/useFlowAnalyticsLink";
import { useTeamAnalyticsLink } from "hooks/analyticsLinks/useTeamAnalyticsLink";
import { useCurrentTeamRole } from "hooks/useCurrentTeamRole";
import { AVAILABLE_FEATURE_FLAGS, hasFeatureFlag } from "lib/featureFlags";
import { isSystemTeam } from "lib/systemTeams";
import { useStore } from "pages/FlowEditor/lib/store";
import React, { useMemo, useRef, useState } from "react";
import EditorIcon from "ui/icons/Editor";
import LocalPlanningServicesIcon from "ui/icons/LocalPlanningServices";

import { useNotificationsCount } from "../../hooks/data/useNotificationsCount";
import { useRecentNotifications } from "../../hooks/data/useRecentNotifications";
import { useLPS } from "../../hooks/useLPS";
import AccordionItemButton from "./components/AccordionItemButton";
import AccordionToggle from "./components/AccordionToggle";
import FeatureFlagsPanel from "./components/FeatureFlagsPanel";
import type { MenuButtonTarget } from "./components/MenuButtonAction";
import NavMenuHeader from "./components/NavMenuHeader";
import NavMenuItem from "./components/NavMenuItem";
import NotificationsPanel from "./components/NotificationsPanel";
import TeamSelect from "./components/TeamSelect";
import {
  AccordionContent,
  MenuItem,
  MenuWrap,
  NavBarContainer,
  NavScrollArea,
  Root,
  Subtitle,
  TeamCard,
  TeamSectionGroup,
} from "./styles";
import type { MenuSection, Route } from "./types";

function EditorNavMenu() {
  const matchRoute = useMatchRoute();
  const { team: teamSlug, flow: flowSlug } = useParams({ strict: false });
  // Team/flow sections only render on routes where these params are present
  const teamParams = { team: teamSlug ?? "" };
  const flowParams = useMemo(
    () => ({ team: teamSlug ?? "", flow: flowSlug ?? "" }),
    [teamSlug, flowSlug],
  );

  const isProduction = import.meta.env.VITE_APP_ENV === "production";

  // Check route via matches to decide which mode menu items to display
  const matches = useMatches();
  const isFlowRoute = matches.some((match) => match.routeId.includes("$flow"));
  const isTeamRoute = matches.some((match) => match.routeId.includes("$team"));

  const [openAccordions, setOpenAccordions] = useState<Set<string>>(new Set());
  const [notificationsPanelOpen, setNotificationsPanelOpen] = useState(false);
  const [featureFlagsPanelOpen, setFeatureFlagsPanelOpen] = useState(false);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const featureFlagsRef = useRef<HTMLDivElement>(null);

  const role = useCurrentTeamRole();
  const [team, isPattern] = useStore((state) => [
    state.getTeam(),
    state.isPattern,
  ]);

  const referenceCode = team?.settings?.referenceCode;
  const teamColour = team?.theme?.primaryColour;
  const { url: lpsBaseUrl } = useLPS();

  const isActive = (route: Route) => {
    if (!route.link) return false;
    return Boolean(matchRoute({ ...route.link, fuzzy: route.matchNested }));
  };

  const teamAnalyticsLink = useTeamAnalyticsLink();
  const flowAnalyticsLink = useFlowAnalyticsLink();
  const notificationsCount = useNotificationsCount();
  const { active: activeNotifications, resolved: resolvedNotifications } =
    useRecentNotifications();

  const globalLayoutSections: MenuSection[] = [
    {
      routes: [
        {
          title: "Select a team",
          Icon: FormatListBulletedIcon,
          link: linkOptions({ to: "/app" }),
          accessibleBy: "*",
        },
        {
          title: "Global settings",
          Icon: TuneIcon,
          link: linkOptions({ to: "/app/global-settings" }),
          matchNested: true,
          accessibleBy: ["platformAdmin"],
        },
        {
          title: "Admin panel",
          Icon: AdminPanelSettingsIcon,
          link: linkOptions({ to: "/app/admin-panel" }),
          accessibleBy: ["platformAdmin", "analyst"],
        },
        {
          title: "User management",
          Icon: GroupIcon,
          link: linkOptions({ to: "/app/users" }),
          accessibleBy: ["platformAdmin"],
        },
      ],
    },
  ];

  const teamGroupedSections: MenuSection[] = [
    {
      routes: [
        ...(teamSlug && !isSystemTeam(teamSlug) && isProduction
          ? [
              {
                title: "Dashboard",
                Icon: DashboardIcon,
                link: linkOptions({
                  to: "/app/$team/dashboard",
                  params: teamParams,
                }),
                accessibleBy: "*" as const,
              },
            ]
          : []),
        {
          title: "Flows",
          Icon: EditorIcon,
          link: linkOptions({ to: "/app/$team/flows", params: teamParams }),
          accessibleBy: "*" as const,
        },
      ],
    },
    {
      subtitle: "Settings",
      accordion: true,
      routes: [
        {
          title: "Team settings",
          Icon: TuneIcon,
          link: linkOptions({ to: "/app/$team/settings", params: teamParams }),
          matchNested: true,
          accessibleBy: ["platformAdmin", "teamAdmin", "teamEditor"],
        },
        {
          title: "Team members",
          Icon: GroupIcon,
          link: linkOptions({ to: "/app/$team/members", params: teamParams }),
          accessibleBy: ["platformAdmin", "teamAdmin", "teamEditor"],
        },
        {
          title: "Subscription",
          Icon: CurrencyPoundIcon,
          link: linkOptions({
            to: "/app/$team/subscription",
            params: teamParams,
          }),
          accessibleBy: ["platformAdmin", "teamAdmin"],
        },
      ],
    },
    {
      subtitle: "Data",
      accordion: true,
      icon: LeaderboardIcon,
      routes: [
        {
          title: "Submissions",
          Icon: FactCheckIcon,
          link: linkOptions({
            to: "/app/$team/submissions",
            params: teamParams,
          }),
          matchNested: true,
          accessibleBy: ["platformAdmin", "teamAdmin", "teamEditor"],
        },
        {
          title: "Feedback",
          Icon: RateReviewIcon,
          link: linkOptions({ to: "/app/$team/feedback", params: teamParams }),
          accessibleBy: ["platformAdmin", "teamAdmin", "teamEditor"],
        },
        {
          title: "Analytics",
          Icon: LeaderboardIcon,
          href: teamAnalyticsLink,
          accessibleBy: "*",
          disabled: !teamAnalyticsLink,
        },
        {
          title: "Planning Data",
          Icon: LayersIcon,
          href: referenceCode
            ? `https://submit.planning.data.gov.uk/organisations/local-authority:${referenceCode}`
            : undefined,
          accessibleBy: "*",
          disabled: !referenceCode,
        },
        {
          title: "Local Planning Services",
          Icon: LocalPlanningServicesIcon,
          href: referenceCode ? `${lpsBaseUrl}/${teamSlug}` : undefined,
          accessibleBy: "*",
          disabled: !referenceCode,
        },
      ],
    },
  ];

  const teamDocumentationSections: MenuSection[] = [
    {
      subtitle: "Documentation",
      accordion: true,
      routes: [
        {
          title: "Resources",
          Icon: MenuBookIcon,
          link: linkOptions({ to: "/app/$team/resources", params: teamParams }),
          accessibleBy: "*",
        },
        {
          title: "Onboarding",
          Icon: AssignmentTurnedInIcon,
          link: linkOptions({
            to: "/app/$team/onboarding",
            params: teamParams,
          }),
          accessibleBy: "*",
        },
        {
          title: "Tutorials",
          Icon: SchoolIcon,
          link: linkOptions({ to: "/app/$team/tutorials", params: teamParams }),
          accessibleBy: "*",
        },
      ],
    },
  ];

  const flowLayoutSections: MenuSection[] = useMemo(
    () => [
      {
        routes: [
          {
            title: "Editor",
            Icon: EditorIcon,
            link: linkOptions({ to: "/app/$team/$flow", params: flowParams }),
            accessibleBy: "*",
          },
          {
            title: "Flow settings",
            Icon: TuneIcon,
            link: linkOptions({
              to: "/app/$team/$flow/settings",
              params: flowParams,
            }),
            matchNested: true,
            accessibleBy: ["platformAdmin", "teamAdmin", "teamEditor"],
          },
          {
            title: "Feedback",
            Icon: RateReviewIcon,
            link: linkOptions({
              to: "/app/$team/$flow/feedback",
              params: flowParams,
            }),
            accessibleBy: ["platformAdmin", "teamAdmin", "teamEditor"],
          },
          {
            title: "Submissions",
            Icon: FactCheckIcon,
            link: linkOptions({
              to: "/app/$team/$flow/submissions",
              params: flowParams,
            }),
            matchNested: true,
            accessibleBy: ["platformAdmin", "teamAdmin", "teamEditor"],
          },
          {
            title: "Analytics",
            Icon: LeaderboardIcon,
            href: flowAnalyticsLink,
            accessibleBy: "*",
            disabled: !flowAnalyticsLink,
          },
        ],
      },
    ],
    [flowParams, flowAnalyticsLink],
  );

  const patternLayoutSections: MenuSection[] = useMemo(
    () => [
      {
        routes: [
          {
            title: "Editor",
            Icon: EditorIcon,
            link: linkOptions({ to: "/app/$team/$flow", params: flowParams }),
            accessibleBy: ["platformAdmin"],
          },
          {
            title: "Flow settings",
            Icon: TuneIcon,
            link: linkOptions({
              to: "/app/$team/$flow/settings",
              params: flowParams,
            }),
            matchNested: true,
            accessibleBy: ["platformAdmin"],
          },
        ],
      },
    ],
    [flowParams],
  );

  const getRoutesForUrl = (): {
    groupedSections: MenuSection[];
    ungroupedSections: MenuSection[];
    compact: boolean;
  } => {
    if (isFlowRoute)
      return {
        groupedSections: [],
        ungroupedSections: isPattern
          ? patternLayoutSections
          : flowLayoutSections,
        compact: true,
      };
    if (isTeamRoute)
      return {
        groupedSections: teamGroupedSections,
        ungroupedSections: [],
        compact: false,
      };
    return {
      groupedSections: [],
      ungroupedSections: globalLayoutSections,
      compact: false,
    };
  };

  const { groupedSections, ungroupedSections, compact } = getRoutesForUrl();

  const totalFlagCount = AVAILABLE_FEATURE_FLAGS.length;
  const enabledFlagCount =
    AVAILABLE_FEATURE_FLAGS.filter(hasFeatureFlag).length;
  const featureFlagBadge =
    totalFlagCount > 0
      ? {
          badgeCount: `${enabledFlagCount}/${totalFlagCount}`,
          badgeColor:
            enabledFlagCount > 0 ? ("info" as const) : ("default" as const),
        }
      : {};

  const isRouteAccessible = ({ accessibleBy }: Route) => {
    const accessibleByAll = accessibleBy === "*";
    if (accessibleByAll) return true;

    const accessibleByCurrentUserRole = role && accessibleBy.includes(role);
    return accessibleByCurrentUserRole;
  };

  const exploreRoute: Route = {
    title: "Explore Plan✕",
    Icon: TravelExploreIcon,
    link: linkOptions({ to: "/app/$team/explore", params: teamParams }),
    accessibleBy: "*",
    isNew: true,
  };

  // Filter accessible routes within each section
  const getVisibleSections = (sectionsToFilter: MenuSection[]) =>
    sectionsToFilter
      .map((section) => ({
        ...section,
        routes: section.routes.filter(isRouteAccessible),
      }))
      .filter((section) => section.routes.length > 0);

  const visibleGroupedSections = getVisibleSections(groupedSections);
  const visibleUngroupedSections = getVisibleSections(ungroupedSections);

  const utilitySections: MenuSection[] = [
    { routes: [exploreRoute] },
    ...teamDocumentationSections,
  ];
  const visibleUtilitySections = getVisibleSections(utilitySections);

  const getTarget = (route: Route): MenuButtonTarget =>
    route.link ? { link: route.link } : { href: route.href };

  const toggleAccordion = (subtitle: string) => {
    setOpenAccordions((prev) => {
      const next = new Set(prev);
      if (next.has(subtitle)) {
        next.delete(subtitle);
      } else {
        next.add(subtitle);
      }
      return next;
    });
  };

  const renderSection = (section: MenuSection, key: React.Key) => {
    if (section.accordion && section.subtitle) {
      const FirstIcon = section.icon ?? section.routes[0].Icon;
      const subtitle = section.subtitle;
      const isOpen = openAccordions.has(subtitle);
      const hasActiveChild = section.routes.some(isActive);
      return (
        <MenuItem key={key}>
          <AccordionToggle
            subtitle={subtitle}
            Icon={FirstIcon}
            isOpen={isOpen}
            isActive={!isOpen && hasActiveChild}
            onToggle={() => toggleAccordion(subtitle)}
          />
          <Collapse in={isOpen}>
            <AccordionContent>
              {section.routes.map((route) => (
                <MenuItem key={route.title}>
                  <AccordionItemButton
                    {...getTarget(route)}
                    title={route.title}
                    disabled={route.disabled}
                    isNew={route.isNew}
                    isActive={isActive(route)}
                  />
                </MenuItem>
              ))}
            </AccordionContent>
          </Collapse>
        </MenuItem>
      );
    }

    return (
      <React.Fragment key={key}>
        {section.subtitle && (
          <Subtitle variant="body3">{section.subtitle}</Subtitle>
        )}
        {section.routes.map((route) => (
          <MenuItem key={route.title}>
            <NavMenuItem
              {...getTarget(route)}
              title={route.title}
              Icon={route.Icon}
              disabled={route.disabled}
              isNew={route.isNew}
              isActive={isActive(route)}
              compact={compact}
            />
          </MenuItem>
        ))}
      </React.Fragment>
    );
  };

  return (
    <Root compact={compact}>
      <NavBarContainer>
        <NavMenuHeader compact={compact} />
        <NavScrollArea>
          {teamSlug && !compact && (
            <Box sx={(theme) => ({ padding: theme.spacing(0.5, 0.5, 1, 0.5) })}>
              <TeamCard>
                <TeamSelect currentTeamSlug={teamSlug} />
                {visibleGroupedSections.length > 0 && (
                  <TeamSectionGroup teamColour={teamColour}>
                    <Divider />
                    {visibleGroupedSections.map((section, sectionIndex) =>
                      renderSection(section, sectionIndex),
                    )}
                  </TeamSectionGroup>
                )}
              </TeamCard>
            </Box>
          )}
          {teamSlug && !compact && visibleUtilitySections.length > 0 && (
            <MenuWrap compact={compact}>
              {visibleUtilitySections.map((section, sectionIndex) =>
                renderSection(section, sectionIndex),
              )}
            </MenuWrap>
          )}
          <MenuWrap compact={compact}>
            {(compact || !isTeamRoute) && <Divider />}
            {visibleUngroupedSections.map((section, sectionIndex) =>
              renderSection(section, sectionIndex),
            )}
          </MenuWrap>
        </NavScrollArea>
        <Box
          sx={(theme) => ({
            padding: compact ? 0 : theme.spacing(0, 0.5, 0.5),
            display: "flex",
            flexDirection: "column",
          })}
        >
          {role === "platformAdmin" && (
            <>
              <Box ref={featureFlagsRef}>
                <NavMenuItem
                  title="Feature flags"
                  Icon={FlagIcon}
                  {...featureFlagBadge}
                  isActive={featureFlagsPanelOpen}
                  compact={compact}
                  onClick={() => setFeatureFlagsPanelOpen((prev) => !prev)}
                  sx={{ minHeight: 44 }}
                />
              </Box>
              <FeatureFlagsPanel
                anchorEl={
                  featureFlagsPanelOpen ? featureFlagsRef.current : null
                }
                onClose={() => setFeatureFlagsPanelOpen(false)}
              />
            </>
          )}
          {isTeamRoute &&
            (role === "platformAdmin" ||
              role === "teamAdmin" ||
              role === "teamEditor") && (
              <>
                <Box ref={notificationsRef}>
                  <NavMenuItem
                    title="Notifications"
                    Icon={NotificationsActiveIcon}
                    badgeCount={notificationsCount || undefined}
                    isActive={notificationsPanelOpen}
                    compact={compact}
                    onClick={() => setNotificationsPanelOpen((prev) => !prev)}
                    sx={{ minHeight: 44 }}
                  />
                </Box>
                <NotificationsPanel
                  anchorEl={
                    notificationsPanelOpen ? notificationsRef.current : null
                  }
                  onClose={() => setNotificationsPanelOpen(false)}
                  activeNotifications={activeNotifications}
                  resolvedNotifications={resolvedNotifications}
                  teamSlug={teamSlug!}
                />
              </>
            )}
        </Box>
        <AccountMenu compact={compact} />
      </NavBarContainer>
    </Root>
  );
}

export default EditorNavMenu;
