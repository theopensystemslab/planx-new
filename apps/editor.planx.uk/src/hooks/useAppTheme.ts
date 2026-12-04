import type { Theme } from "@mui/material/styles";
import { useRouterState } from "@tanstack/react-router";
import { useStore } from "pages/FlowEditor/lib/store";
import { useMemo } from "react";
import { router } from "router";
import { defaultTheme, generateTeamTheme } from "theme";

/**
 * Select the MUI theme for the current route
 * Public routes use the team's theme, all other routes (e.g. editor, login) use the PlanX default
 */
export const useAppTheme = (): Theme => {
  // Read from the router instance directly, as this is used above <RouterProvider />
  const isPublicRoute = useRouterState({
    router,
    select: (state) =>
      state.matches.some((match) => match.routeId.startsWith("/_public")),
  });
  const teamTheme = useStore((state) => state.teamTheme);

  return useMemo(
    () => (isPublicRoute ? generateTeamTheme(teamTheme) : defaultTheme),
    [isPublicRoute, teamTheme],
  );
};
