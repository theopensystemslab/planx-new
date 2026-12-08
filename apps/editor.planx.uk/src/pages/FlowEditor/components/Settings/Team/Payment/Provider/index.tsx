import WarningIcon from "@mui/icons-material/Warning";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import type { TeamSettings } from "@opensystemslab/planx-core/types";
import { usePaymentProvider } from "hooks/usePaymentProvider";
import { useToast } from "hooks/useToast";
import type {
  MigrationBlocker,
  MigrationBlockerReason,
} from "lib/api/stripe/types";
import { useStore } from "pages/FlowEditor/lib/store";
import React, { useState } from "react";
import InputLegend from "ui/editor/InputLegend";
import NewSettingsSection from "ui/editor/NewSettingsSection";
import SettingsDescription from "ui/editor/SettingsDescription";
import { WarningContainer } from "ui/shared/WarningContainer/WarningContainer";

import { useStripeConnectStatus } from "../Onboarding/hooks/useStripeConnectStatus";
import { useMigrateToStripe } from "./hooks/useMigrateToStripe";
import { useProductionPaymentProvider } from "./hooks/useProductionPaymentProvider";
import { useRevertToGovPay } from "./hooks/useRevertToGovPay";

export type PaymentProvider = TeamSettings["paymentProvider"];

type DialogState =
  | { type: "closed" }
  | { type: "blocked"; blockers: MigrationBlocker[] }
  | { type: "confirm" }
  | { type: "revert" };

// Mirrors the API's go-live switch (`isStripePaymentsEnabled` and `STRIPE_PAYMENTS_INTERNAL_TEAMS` in api.planx.uk/modules/stripe/helpers.ts) - delete both together
const STRIPE_PAYMENTS_INTERNAL_TEAMS: readonly string[] = ["opensystemslab"];

const isStripePaymentsEnabled = (teamSlug: string) =>
  import.meta.env.VITE_APP_ENV !== "production" ||
  STRIPE_PAYMENTS_INTERNAL_TEAMS.includes(teamSlug);

const BLOCKER_MESSAGES: Record<
  MigrationBlockerReason,
  (props: MigrationBlocker) => string
> = {
  stripePaymentsNotEnabled: () => "Stripe payments are not yet live on PlanX",
  stripeNotConnected: () => "Stripe has not been connected for this team",
  activeGovpaySessions: (props) =>
    `${props.count} active GOV.UK Pay session${props.count === 1 ? " is" : "s are"} in progress`,
};

export const PROVIDER_LABELS: Record<NonNullable<PaymentProvider>, string> = {
  govpay: "GOV.UK Pay",
  stripe: "Stripe",
};

const formatBlockerList = (blockers: MigrationBlocker[]): string => {
  const messages = blockers.map((b) => BLOCKER_MESSAGES[b.reason](b));
  if (messages.length === 0) return "this functionality is not enabled yet"; // TODO: remove when we remove placedholder in apps/api.planx.uk/modules/stripe/migration/service.ts, if migration is blocked blockers should always be returned
  if (messages.length === 1) return messages[0];
  return `${messages.slice(0, -1).join(", ")} and ${messages[messages.length - 1]}`;
};

const formatActionsList = (blockers: MigrationBlocker[]): string => {
  const reasons = new Set(blockers.map((b) => b.reason));
  const hasActiveSessions = reasons.has("activeGovpaySessions");

  if (hasActiveSessions) {
    return "Please try again later.";
  }

  return "Please try again later.";
};

const Provider: React.FC = () => {
  const toast = useToast();
  const teamSlug = useStore((state) => state.teamSlug);
  const isProduction = import.meta.env.VITE_APP_ENV === "production";
  const { paymentProvider } = usePaymentProvider();
  const [migratedProvider, setMigratedProvider] =
    useState<PaymentProvider | null>(null);
  const provider = migratedProvider ?? paymentProvider ?? null;

  const [dialogState, setDialogState] = useState<DialogState>({
    type: "closed",
  });

  const { mutate: migrate, isPending: isMigrating } = useMigrateToStripe();
  const { mutate: revert, isPending: isReverting } = useRevertToGovPay();

  const handleMigrateClick = () => {
    setDialogState({ type: "confirm" });
  };

  const handleMigration = () => {
    migrate(teamSlug, {
      onSuccess: (result) => {
        if (!result.canMigrate) {
          setDialogState({ type: "blocked", blockers: result.blockers });
          return;
        }
        setMigratedProvider("stripe");
        setDialogState({ type: "closed" });
        toast.success("Migration to Stripe successful");
      },
      onError: () => {
        toast.error("Something went wrong migrating to Stripe");
      },
    });
  };

  const handleRevertClick = () => {
    setDialogState({ type: "revert" });
  };

  const handleRevert = async () => {
    revert(teamSlug, {
      onSuccess: () => {
        setMigratedProvider("govpay");
        setDialogState({ type: "closed" });
        toast.success("Revert to GOV.UK Pay successful");
      },
      onError: () => {
        toast.error("Something went wrong reverting to GOV.UK Pay");
      },
    });
  };

  const handleClose = () => setDialogState({ type: "closed" });

  const isStripe = provider === "stripe";
  const canUseStripe = isStripePaymentsEnabled(teamSlug);
  const { data: stripeConnectStatus, isLoading: isStripeStatusLoading } =
    useStripeConnectStatus(teamSlug);
  const isProductionProviderStripe =
    useProductionPaymentProvider().productionPaymentProvider === "stripe";

  // Revert is only available outside of production, for teams which had previously set up GovPay and who _have not yet_ migrated to Stripe on prod
  const canRevert =
    !isProduction &&
    Boolean(stripeConnectStatus?.govPayConfigured) &&
    !isProductionProviderStripe;

  const renderProviderAction = () => {
    if (!canUseStripe) {
      return isStripe ? (
        <WarningContainer icon={WarningIcon} sx={{ my: 0 }}>
          You can now start taking payments via Stripe. Get in touch with the
          PlanX team to get this enabled for your workspace.
        </WarningContainer>
      ) : (
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          Switching to Stripe is not yet available. You can connect a Stripe
          account above ahead of time.
        </Typography>
      );
    }

    // Reverting is staging-only - the API doesn't register the revert route in production
    if (isStripe) {
      if (!canRevert) return null;

      return (
        <Box>
          <Button
            onClick={handleRevertClick}
            variant="contained"
            disabled={isReverting}
          >
            Revert to GOV.UK Pay
          </Button>
        </Box>
      );
    }

    return (
      <Box>
        {(isStripeStatusLoading || !stripeConnectStatus?.connected) && (
          <Typography variant="body2" sx={{ color: "text.secondary", mb: 2 }}>
            Please connect a Stripe account above before trying to migrate
            payment providers.
          </Typography>
        )}
        <Button
          onClick={handleMigrateClick}
          variant="contained"
          disabled={isStripeStatusLoading || !stripeConnectStatus?.connected}
        >
          Migrate to Stripe
        </Button>
      </Box>
    );
  };

  return (
    <NewSettingsSection>
      <Grid container spacing={4}>
        <Grid size={{ xs: 12, md: 4 }}>
          <InputLegend gutterBottom>Payment provider</InputLegend>
          <SettingsDescription>
            {provider ? (
              <>
                <p>
                  Manage your team's payment provider for processing application
                  fees.
                </p>
                <p>
                  {isProduction
                    ? `Switching payment providers on production is final and cannot be undone.`
                    : `On staging, you can switch between GOV.UK Pay, if already setup, and Stripe sandbox accounts. All transactions use test details and no real money is taken.`}
                </p>
                <p>
                  If currently using GOV.UK Pay, migration to Stripe requires
                  that there are no active GOV.UK payment sessions in progress.
                  If sessions are found, please wait for them to complete before
                  trying again (sessions expire within 90 minutes).
                </p>
                <p>
                  Once migrated, all payments will automatically be processed
                  through Stripe. You will not need to individually publish your
                  fee-carrying services.
                </p>
              </>
            ) : (
              <p>
                Your team's payment provider for processing application fees.
              </p>
            )}
          </SettingsDescription>
        </Grid>
        <Grid size={{ xs: 12, md: 8 }}>
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              gap: 2,
              paddingTop: 0.25,
            }}
          >
            {provider ? (
              <>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                  <Typography variant="body1">Current provider:</Typography>
                  <Chip
                    label={PROVIDER_LABELS[provider]}
                    color="info"
                    size="small"
                  />
                </Box>
                {renderProviderAction()}
              </>
            ) : (
              <Typography variant="body2" sx={{ color: "text.secondary" }}>
                No active payment provider
              </Typography>
            )}
          </Box>
        </Grid>
      </Grid>

      <Dialog open={dialogState.type !== "closed"} onClose={handleClose}>
        {dialogState.type === "blocked" && (
          <>
            <DialogTitle component="h1" variant="h3">
              Unable to migrate to Stripe
            </DialogTitle>
            <DialogContent dividers>
              <DialogContentText>
                This team cannot migrate to Stripe yet because{" "}
                {formatBlockerList(dialogState.blockers)}.
              </DialogContentText>
              <DialogContentText sx={{ mt: 1 }}>
                {formatActionsList(dialogState.blockers)}
              </DialogContentText>
            </DialogContent>
            <DialogActions>
              <Button
                onClick={handleClose}
                color="secondary"
                variant="contained"
              >
                Close
              </Button>
            </DialogActions>
          </>
        )}

        {dialogState.type === "confirm" && (
          <>
            <DialogTitle component="h1" variant="h3">
              Confirm migration to Stripe
            </DialogTitle>
            <DialogContent dividers>
              <DialogContentText>
                After checking that no active GOV.UK Pay sessions are underway,
                the Stripe migration will start immediately.
              </DialogContentText>
              <DialogContentText sx={{ mt: 1 }}>
                {isProduction
                  ? `This action cannot be undone. All future payments will be processed through Stripe.`
                  : `If you have GOV.UK Pay setup, you can continue to switch between providers on staging for thorough comparative testing. However, your production Stripe migration will be one-directional and cannot be undone once live with Stripe.`}
              </DialogContentText>
            </DialogContent>
            <DialogActions>
              <Button
                onClick={handleClose}
                color="secondary"
                variant="contained"
              >
                Cancel
              </Button>
              <Button
                onClick={handleMigration}
                variant="contained"
                disabled={isMigrating}
              >
                Migrate to Stripe
              </Button>
            </DialogActions>
          </>
        )}

        {dialogState.type === "revert" && (
          <>
            <DialogTitle component="h1" variant="h3">
              Confirm revert to GOV.UK Pay
            </DialogTitle>
            <DialogContent dividers>
              <DialogContentText>
                Are you sure you want to revert to GOV.UK Pay to test payments
                on Staging?
              </DialogContentText>
            </DialogContent>
            <DialogActions>
              <Button
                onClick={handleClose}
                color="secondary"
                variant="contained"
              >
                Cancel
              </Button>
              <Button
                onClick={handleRevert}
                variant="contained"
                disabled={isReverting}
              >
                Revert to GOV.UK Pay
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </NewSettingsSection>
  );
};

export default Provider;
