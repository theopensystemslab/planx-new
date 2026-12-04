import Box from "@mui/material/Box";
import { ThemeProvider } from "@mui/material/styles";
import React, { type PropsWithChildren } from "react";
import { COLOR_SCHEME_ATTRIBUTE, defaultLightTheme } from "theme";

/**
 * Render children with the light colour scheme, regardless of the user's preference
 * Used for content which sits on a fixed background colour (e.g. the header, login page)
 */
export const LightColorScheme: React.FC<PropsWithChildren> = ({ children }) => (
  <ThemeProvider theme={defaultLightTheme}>
    <Box
      {...{ [COLOR_SCHEME_ATTRIBUTE]: "light" }}
      // Don't affect layout - CSS variables are still inherited through this element
      sx={{ display: "contents" }}
    >
      {children}
    </Box>
  </ThemeProvider>
);
