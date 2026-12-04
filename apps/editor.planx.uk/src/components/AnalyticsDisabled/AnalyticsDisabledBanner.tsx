import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import Link from "@mui/material/Link";
import { styled } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import { visuallyHidden } from "@mui/utils";
import React, { useState } from "react";
import { DARK_TEXT_COLOR } from "theme";
import AnalyticsChart from "ui/icons/AnalyticsChart";

const AnalyticsWarning = styled(Box)(({ theme }) => ({
  display: "flex",
  backgroundColor: theme.vars.palette.action.focus,
  color: DARK_TEXT_COLOR,
  justifyContent: "space-between",
  alignItems: "center",
  padding: "0.2em 0",
  position: "relative",
  zIndex: theme.zIndex.appBar,
}));

const AnalyticsDisabledBanner: React.FC = () => {
  const [showAnalyticsWarning, setShowAnalyticsWarning] = useState(true);

  const isAnalyticsDisabled = () =>
    new URL(window.location.href).searchParams.get("analytics") === "false";

  const enableAnalytics = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete("analytics");
    return url.toString();
  };

  return (
    <>
      {isAnalyticsDisabled() && showAnalyticsWarning && (
        <AnalyticsWarning>
          <Container
            maxWidth="contentWrap"
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <AnalyticsChart />
              <Typography variant="body2" sx={{ ml: 1 }}>
                <strong>Analytics off</strong> This is a preview link for
                testing. No usage data is being recorded.{"  "}
                <Link href={enableAnalytics()} color="inherit" sx={{ mr: 1 }}>
                  Go to normal link
                </Link>
              </Typography>
            </Box>
            <Button
              size="small"
              onClick={() => setShowAnalyticsWarning(false)}
              sx={(theme) => ({
                color: theme.colorSchemes.light!.palette.text.secondary,
                "&:hover": { color: DARK_TEXT_COLOR },
              })}
            >
              Hide
              <Box sx={visuallyHidden} component="span">
                the analytics banner
              </Box>
            </Button>
          </Container>
        </AnalyticsWarning>
      )}
    </>
  );
};

export default AnalyticsDisabledBanner;
