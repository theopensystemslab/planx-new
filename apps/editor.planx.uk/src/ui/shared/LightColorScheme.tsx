import Box from "@mui/material/Box";
import React, { type PropsWithChildren } from "react";
import { COLOR_SCHEME_ATTRIBUTE } from "theme";

/**
 * Render children with the light colour scheme, regardless of the user's preference
 * Used for content which sits on a fixed background colour (e.g. the header, login page)
 *
 * The colour scheme attribute re-scopes MUI's CSS variables (--mui-palette-*) to the light scheme,
 * so styles using `theme.vars.palette` resolve to light values within this section
 *
 * n.b. styles using `theme.applyStyles("dark", ...)` target the <html> element's attribute,
 * so still apply within this section - use palette values instead
 */
export const LightColorScheme: React.FC<PropsWithChildren> = ({ children }) => (
  <Box
    {...{ [COLOR_SCHEME_ATTRIBUTE]: "light" }}
    // Don't affect layout - CSS variables are still inherited through this element
    sx={{ display: "contents" }}
  >
    {children}
  </Box>
);
