import "core-js/actual/array/at"; // array.at polyfill
import "core-js/actual/string/at"; // string.at polyfill
import "core-js/actual/string/replace-all"; // replace-all polyfill
import "react-toastify/dist/ReactToastify.css";
import "./app.css";

import { ApolloProvider } from "@apollo/client";
import CssBaseline from "@mui/material/CssBaseline";
import { StyledEngineProvider, ThemeProvider } from "@mui/material/styles";
import { MyMap } from "@opensystemslab/map";
import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider as TanStackRouterProvider } from "@tanstack/react-router";
import { ToastContextProvider } from "contexts/ToastContext";
import { useAppTheme } from "hooks/useAppTheme";
import usePageTitleFromHeading from "hooks/usePageTitleFromHeading";
import { initFeatureFlags } from "lib/featureFlags";
import { queryClient } from "lib/queryClient";
import { AnalyticsProvider } from "pages/FlowEditor/lib/analytics/provider";
import React, { Suspense } from "react";
import { createRoot } from "react-dom/client";
import { Bounce, ToastContainer } from "react-toastify";
import { router } from "router";
import { getEnvironmentLogo } from "ui/icons/logos";
import { setFavicon } from "utils/favicon";

// init airbrake before everything else
import * as airbrake from "./airbrake";
import { client } from "./lib/graphql";
import { DEFAULT_PRIMARY_COLOR } from "./theme";

if (import.meta.env.VITE_APP_ENV !== "production") {
  console.log(`ENV: ${import.meta.env.VITE_APP_ENV}`);
}

setFavicon(getEnvironmentLogo(DEFAULT_PRIMARY_COLOR));

const container = document.getElementById("root") as HTMLElement;
const root = createRoot(container);

if (!window.customElements.get("my-map")) {
  window.customElements.define("my-map", MyMap);
}

// Refresh window if user hits "Failed to fetch dynamically imported module" due to renamed assets following re-build after deploy
// Docs: https://vite.dev/guide/build#load-error-handling
window.addEventListener("vite:preloadError", (event) => {
  event.preventDefault();
  window.location.reload();
});

initFeatureFlags();

const Layout: React.FC<{
  children: React.ReactNode;
}> = ({ children }) => {
  usePageTitleFromHeading();
  const theme = useAppTheme();

  return (
    <StyledEngineProvider injectFirst>
      <ThemeProvider
        theme={theme}
        // Follow the user's OS/browser preference - there's no manual toggle, so don't persist a mode
        storageManager={null}
        // Client-only app, so resolve the colour scheme on first render to avoid a flash of the light scheme
        noSsr
        // TODO: remove once components read colours from `theme.vars` instead of `theme.palette`
        // Without this, `theme.palette` always holds the light scheme's values
        forceThemeRerender
      >
        {children}
      </ThemeProvider>
    </StyledEngineProvider>
  );
};

root.render(
  <ToastContextProvider>
    <QueryClientProvider client={queryClient}>
      <ApolloProvider client={client}>
        <AnalyticsProvider>
          <Layout>
            <CssBaseline enableColorScheme />
            <Suspense fallback={null}>
              <TanStackRouterProvider router={router} />
            </Suspense>
          </Layout>
        </AnalyticsProvider>
      </ApolloProvider>
    </QueryClientProvider>
    <ToastContainer icon={false} theme="colored" />
  </ToastContextProvider>,
);
