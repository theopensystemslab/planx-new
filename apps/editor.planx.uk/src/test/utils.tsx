/* eslint-disable no-restricted-imports */
import {
  ApolloClient,
  ApolloProvider,
  HttpLink,
  InMemoryCache,
} from "@apollo/client";
import { ThemeProvider } from "@mui/material";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import type { RenderResult } from "@testing-library/react";
import { render, waitFor } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import userEvent, {
  PointerEventsCheckLevel,
} from "@testing-library/user-event";
import { ToastContextProvider } from "contexts/ToastContext";
import { CatchAllComponent } from "pages/ErrorPage/CatchAllComponent";
import { useStore } from "pages/FlowEditor/lib/store";
import { getUserRoleForTeam } from "pages/FlowEditor/lib/store/user";

import { defaultTheme } from "../theme";

const testQueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      gcTime: 0,
      staleTime: 0,
    },
    mutations: {
      retry: false,
    },
  },
});

const testApolloClient = new ApolloClient({
  link: new HttpLink({
    uri: "http://mock-api/graphql",
    fetch: (uri, options) => {
      // Known workaround for test environments where AbortSignal
      // instances from different contexts don't pass instanceof checks.
      //eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { signal, ...fetchOptions } = options || {};
      return fetch(uri, fetchOptions);
    },
  }),
  cache: new InMemoryCache(),
  defaultOptions: {
    watchQuery: { fetchPolicy: "network-only" },
    query: { fetchPolicy: "network-only" },
  },
});

/**
 * Setup @testing-library/react environment with userEvent and TanStack Router
 * https://testing-library.com/docs/user-event/intro#writing-tests-with-userevent
 *
 * Note: This function is async to allow the router to finish rendering.
 * Tests must await the setup() call.
 *
 * All userEventOptions are accepted, to enable the rare test which needs to change user behaviour
 * e.g. `{ applyAccept: false }` so that a file upload test can exercise a dropzone's own validation.
 * See: http://testing-library.com/docs/user-event/options
 *
 * routeOptions.teamSlug renders the component within the "/_authenticated/app/$team" route,
 * for components which read the current team or role from it (e.g. via usePermission)
 */
export const setup = async (
  jsx: React.JSX.Element,
  userEventOptions?: Parameters<typeof userEvent.setup>[0],
  routeOptions?: { teamSlug: string },
): Promise<Record<"user", UserEvent> & RenderResult> => {
  testQueryClient.clear();
  await testApolloClient.clearStore();

  const user = userEvent.setup({
    delay: null,
    // jsdom 27 has a severe getComputedStyle/CSS performance regression
    // Drop this Never check if resolved
    // Source: https://github.com/jsdom/jsdom/issues/3985
    pointerEventsCheck: PointerEventsCheckLevel.Never,
    ...userEventOptions,
  });

  const rootRoute = createRootRoute({
    component: () => (
      <ToastContextProvider>
        <ApolloProvider client={testApolloClient}>
          <QueryClientProvider client={testQueryClient}>
            <Outlet />
          </QueryClientProvider>
        </ApolloProvider>
      </ToastContextProvider>
    ),
    notFoundComponent: CatchAllComponent,
  });

  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    component: () => <>{jsx}</>,
  });

  // Mirror the "/_authenticated/app/$team" route, which resolves the user's role for the team
  const authenticatedRoute = createRoute({
    getParentRoute: () => rootRoute,
    id: "_authenticated",
  });

  const teamRoute = createRoute({
    getParentRoute: () => authenticatedRoute,
    path: "app/$team",
    beforeLoad: ({ params }) => ({
      role: getUserRoleForTeam(useStore.getState().user, params.team),
    }),
    component: () => <>{jsx}</>,
  });

  const routeTree = rootRoute.addChildren([
    indexRoute,
    authenticatedRoute.addChildren([teamRoute]),
  ]);

  const history = createMemoryHistory({
    initialEntries: [routeOptions ? `/app/${routeOptions.teamSlug}` : "/"],
  });

  const router = createRouter({
    routeTree,
    history,
    defaultPendingMinMs: 0,
  });

  // Provide the theme via `wrapper` so that it's retained if a test calls rerender()
  // Components rely on the theme's CSS variables (theme.vars), which MUI's default theme doesn't have
  const renderResult = render(<RouterProvider router={router} />, {
    wrapper: ({ children }) => (
      <ThemeProvider theme={defaultTheme}>{children}</ThemeProvider>
    ),
  });

  // Wait for router to finish initial render
  // Check that router state is idle (not pending/loading)
  await waitFor(
    () => {
      if (router.state.isLoading) {
        throw new Error("Router still loading");
      }
    },
    { timeout: 1000 },
  );

  return { user, ...renderResult };
};
