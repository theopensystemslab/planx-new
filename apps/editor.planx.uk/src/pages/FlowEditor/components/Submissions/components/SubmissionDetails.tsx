import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { cardBoxShadow } from "theme";
import { CopyButton } from "ui/editor/CopyButton";
import type { DescriptionListItem } from "ui/public/DescriptionList";
import { DescriptionList } from "ui/public/DescriptionList";

import { Badge } from "../../../../../components/Badge/Badge";
import { BadgeVariant } from "../../../../../components/Badge/types";
import { useTeamLogo } from "../hooks";
import type { Submission } from "../types";
import { DownloadSubmissionButton } from "./DownloadSubmissionButton";
import { PaymentMenu } from "./PaymentMenu";
import { ViewSubmissionButton } from "./ViewSubmissionButton";

type SubmissionDetailsProps = {
  sessionId: string;
  latestEvent: Submission;
  teamSlug: string;
  submittedAt?: string;
  isSubmissionAvailable: boolean;
  isSanitised: boolean;
  succeededPayment?: Submission;
};

export const SubmissionDetails: React.FC<SubmissionDetailsProps> = (props) => {
  const submissionData: DescriptionListItem[] = [
    {
      term: "Property address",
      details:
        props.latestEvent.address || (props.isSanitised ? "Sanitised" : ""),
    },
    {
      term: "Reference",
      details: (
        <Box sx={{ display: "flex", alignItems: "flex-start" }}>
          {props.sessionId}
          <CopyButton value={props.sessionId} isActive />
        </Box>
      ),
    },
    {
      term: "Submitted on",
      details: props.submittedAt
        ? new Date(props?.submittedAt).toLocaleDateString()
        : "",
    },
  ];

  const { data: themeData } = useTeamLogo(props.teamSlug);

  if (!themeData?.teams[0]) {
    return null;
  }

  const teamLogo = themeData?.teams[0].theme.logo;
  const teamName = themeData?.teams[0].name;
  const teamColour = themeData?.teams[0].theme.primaryColour;

  const showSubmissionActions =
    Boolean(props.submittedAt) && props.isSubmissionAvailable;
  const showPaymentActions = Boolean(props.succeededPayment);

  return (
    <Box
      sx={{
        background: "background",
        border: 1,
        borderColor: (theme) => theme.vars.palette.border.light,
        boxShadow: cardBoxShadow,
        borderRadius: "3px",
      }}
    >
      <Box sx={{ p: 2 }}>
        <Box sx={{ display: "flex", alignItems: "center", mb: 2, gap: 1 }}>
          <Badge
            variant={BadgeVariant.Team}
            team={{
              name: teamName,
              theme: { primaryColour: teamColour, logo: teamLogo },
            }}
            size="compact"
          />

          <Typography sx={{ fontWeight: "bold" }}>{teamName}</Typography>
        </Box>

        <Typography variant="h3" sx={{ mb: 2 }}>
          {props.latestEvent?.flowName}
        </Typography>
        <DescriptionList
          data={submissionData}
          sx={{ "& > *:nth-last-of-type(1)": { borderBottom: "none" } }}
        />
      </Box>

      {(showSubmissionActions || showPaymentActions) && (
        <Box
          sx={{
            display: "flex",
            width: "100%",
            backgroundColor: "background.paper",
            padding: 1,
            gap: 2,
            borderTop: 1,
            borderColor: "border.main",
          }}
        >
          {showSubmissionActions && props.submittedAt && (
            <>
              <ViewSubmissionButton
                sessionId={props.sessionId}
                submittedAt={props.submittedAt}
              />
              <DownloadSubmissionButton
                sessionId={props.sessionId}
                submittedAt={props.submittedAt}
              />
            </>
          )}
          {showPaymentActions && props.succeededPayment && (
            <PaymentMenu
              sessionId={props.sessionId}
              paymentEvent={props.succeededPayment}
            />
          )}
        </Box>
      )}
    </Box>
  );
};
