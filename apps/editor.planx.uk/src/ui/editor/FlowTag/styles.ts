import Box from "@mui/material/Box";
import { styled } from "@mui/material/styles";
import { FONT_WEIGHT_SEMI_BOLD } from "theme";

import type { FlowTagProps } from "./types";
import { FlowTagType, StatusVariant } from "./types";

export const Root = styled(Box, {
  shouldForwardProp: (prop) => prop !== "tagType" && prop !== "statusVariant",
})<FlowTagProps>(({ theme, tagType, statusVariant }) => ({
  fontSize: theme.typography.body2.fontSize,
  fontWeight: FONT_WEIGHT_SEMI_BOLD,
  color: theme.vars.palette.common.black,
  padding: "2px 8px",
  display: "flex",
  alignItems: "center",
  gap: theme.spacing(0.5),
  borderRadius: "50px",
  textTransform: "capitalize",
  border: `1px solid ${theme.alpha(theme.vars.palette.text.primary, 0.2)}`,
  ...(tagType === FlowTagType.Status && {
    backgroundColor:
      statusVariant === StatusVariant.Online
        ? theme.vars.palette.flowTag.online
        : theme.vars.palette.flowTag.offline,
    "&::before": {
      content: '""',
      width: "8px",
      height: "8px",
      borderRadius: "50%",
      background:
        statusVariant === StatusVariant.Online
          ? theme.vars.palette.success.main
          : theme.vars.palette.action.disabled,
    },
  }),
  ...(tagType === FlowTagType.ApplicationType && {
    backgroundColor: theme.vars.palette.flowTag.applicationType,
  }),
  ...(tagType === FlowTagType.ServiceType && {
    backgroundColor: theme.vars.palette.flowTag.serviceType,
  }),
  ...(tagType === FlowTagType.Availability && {
    backgroundColor: theme.vars.palette.flowTag.online,
  }),
}));
