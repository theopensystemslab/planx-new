import type { SxProps, Theme } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import DelayedLoadingIndicator from "components/DelayedLoadingIndicator/DelayedLoadingIndicator";
import { useStripeConnectStatus } from "pages/FlowEditor/components/Settings/Team/Payment/Onboarding/hooks/useStripeConnectStatus";
import { FONT_WEIGHT_SEMI_BOLD } from "theme";
import type { AdminPanelData } from "types";
import { type LiveFlow } from "types";
import FixedHeightDashboardContainer from "ui/editor/FixedHeightDashboardContainer";
import { InfoChip } from "ui/editor/InfoChip";
import SettingsSection from "ui/editor/SettingsSection";
import { DataTable } from "ui/shared/DataTable/DataTable";
import type { ColumnConfig } from "ui/shared/DataTable/types";
import { ColumnFilterType } from "ui/shared/DataTable/types";
import ErrorSummary from "ui/shared/ErrorSummary/ErrorSummary";

import {
  False as NotConfigured,
  True as Configured,
} from "../../ui/shared/DataTable/components/cellIcons";
import { useAdminPanel } from "./useAdminPanel";
import {
  formatDate,
  getFlowNamesForFilter,
  getTeamStatus,
  TEAM_STATUSES,
  type TeamStatus,
} from "./utils";

export const PlatformAdminPanel = () => {
  const { data, loading, error } = useAdminPanel();
  const adminPanelData = data?.adminPanel;

  if (error) return <ErrorSummary message={error.message} />;

  const liveFlowNameValueOptions = adminPanelData
    ? getFlowNamesForFilter(adminPanelData)
    : [];

  const columns: ColumnConfig<AdminPanelData>[] = [
    {
      field: "name",
      headerName: "Team",
      type: ColumnFilterType.SINGLE_SELECT,
      customComponent: (params) => <strong>{`${params.value}`}</strong>,
      columnOptions: {
        // Allow filtering by unique team names
        valueOptions: [...new Set(adminPanelData?.map(({ name }) => name))],
      },
    },
    {
      field: "referenceCode",
      headerName: "Reference code",
    },
    {
      field: "teamStatus" as keyof AdminPanelData,
      headerName: "Team status",
      type: ColumnFilterType.SINGLE_SELECT,
      customComponent: (params) => (
        <TeamStatusChip status={params.value as TeamStatus} />
      ),
      columnOptions: {
        valueGetter: (_value: unknown, row: AdminPanelData) =>
          getTeamStatus(row),
        valueOptions: [...TEAM_STATUSES],
      },
    },
    {
      field: "liveFlowsNames" as keyof AdminPanelData,
      headerName: "Live services",
      width: 450,
      type: ColumnFilterType.ARRAY,
      columnOptions: {
        valueGetter: (_value: LiveFlow[], row: AdminPanelData) =>
          row.liveFlows?.map(({ name }) => name),
        valueOptions: liveFlowNameValueOptions,
        sortable: false,
      },
    },
    {
      field: "liveFlowsDates" as keyof AdminPanelData,
      headerName: "First online at",
      type: ColumnFilterType.ARRAY,
      columnOptions: {
        valueGetter: (_value: LiveFlow[], row: AdminPanelData) =>
          row.liveFlows?.map(({ firstOnlineAt }) => formatDate(firstOnlineAt)),
        filterable: false,
        sortable: false,
      },
    },
    {
      field: "article4sEnabled",
      headerName: "Article 4s",
      type: ColumnFilterType.BOOLEAN,
    },
    {
      field: "govpayEnabled",
      headerName: "GOV.UK Pay",
      type: ColumnFilterType.BOOLEAN,
    },
    {
      field: "stripeConnected",
      headerName: "Stripe connected",
      type: ColumnFilterType.BOOLEAN,
      customComponent: (params) => (
        <StripeConnectedCell teamSlug={params.row.slug} />
      ),
    },
    {
      field: "paymentProvider",
      headerName: "Payment provider",
      type: ColumnFilterType.SINGLE_SELECT,
    },
    {
      field: "serviceCharges",
      headerName: "Service charges",
      type: ColumnFilterType.BOOLEAN,
    },
    {
      field: "govnotifyPersonalisation",
      headerName: "GOV.UK Notify",
      type: ColumnFilterType.BOOLEAN,
      customComponent: (params) => {
        return params.value?.helpEmail ? <Configured /> : <NotConfigured />;
      },
    },
    {
      field: "sendToEmailAddress",
      headerName: "Send to email",
      type: ColumnFilterType.BOOLEAN,
    },
    {
      field: "bopsSubmissionURL",
      headerName: "BOPS",
      type: ColumnFilterType.BOOLEAN,
    },
    {
      field: "powerAutomateEnabled",
      headerName: "Power automate",
      type: ColumnFilterType.BOOLEAN,
    },
    {
      field: "fmeEnabled",
      headerName: "FME",
      type: ColumnFilterType.BOOLEAN,
    },
    {
      field: "subdomain",
      headerName: "Subdomain",
      type: ColumnFilterType.BOOLEAN,
    },
    {
      field: "logo",
      headerName: "Logo",
      type: ColumnFilterType.BOOLEAN,
    },
    {
      field: "favicon",
      headerName: "Favicon",
      type: ColumnFilterType.BOOLEAN,
    },
  ];

  return (
    <FixedHeightDashboardContainer bgColor="background.paper">
      <SettingsSection>
        <Typography variant="h2" component="h1" gutterBottom>
          Platform admin panel
        </Typography>
        <Typography variant="body1">
          {`This is an overview of each team's integrations and settings for the `}
          <Typography
            component="span"
            sx={{ fontWeight: FONT_WEIGHT_SEMI_BOLD }}
          >
            {import.meta.env.VITE_APP_ENV}
          </Typography>
          {` environment.`}
        </Typography>
      </SettingsSection>
      {loading ? (
        <DelayedLoadingIndicator />
      ) : (
        <DataTable rows={adminPanelData} columns={columns} />
      )}
    </FixedHeightDashboardContainer>
  );
};

interface StripeConnectedCellProps {
  teamSlug: string;
}

const StripeConnectedCell = ({ teamSlug }: StripeConnectedCellProps) => {
  // `teams_summary` view exclusively checks for existance of account URL
  //   but we want to override with additional API check of actual account status (eg don't show 'partial' as complete)
  const { data, isLoading } = useStripeConnectStatus(teamSlug);

  if (!isLoading && data?.accountStatus === "active") {
    return <Configured />;
  } else {
    return <NotConfigured />;
  }
};

const TEAM_STATUS_CHIP_STYLES: Record<TeamStatus, SxProps<Theme>> = {
  Trial: {},
  Guidance: { backgroundColor: "info.main", color: "info.contrastText" },
  Full: { backgroundColor: "success.main", color: "success.contrastText" },
};

const TeamStatusChip = ({ status }: { status: TeamStatus }) => (
  <InfoChip label={status} size="small" sx={TEAM_STATUS_CHIP_STYLES[status]} />
);
