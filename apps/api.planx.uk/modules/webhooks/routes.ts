import { Router } from "express";

import { validate } from "../../shared/middleware/validate.js";
import { useHasuraAuth } from "../auth/middleware.js";
import { createPaymentSendEvents } from "../pay/service/inviteToPay/createPaymentSendEvents.js";
import {
  analyzeSessionsController,
  createPaymentExpiryEventsController,
  createPaymentInvitationEventsController,
  createPaymentReminderEventsController,
  createSessionDeleteEventController,
  createSessionExpiryEventController,
  createSessionReminderEventController,
  delayedPaymentSendEventsController,
  deleteSessionController,
  failedSubmissionsController,
  isCleanJSONBController,
  paymentStatusEventsController,
  reconcilePaymentsController,
  sanitiseApplicationDataController,
  sendDailyTransactionsController,
  sendMonthlyReportingController,
  sendSlackMessageController,
  sendSlackNotificationController,
  updateTemplatedFlowEditsController,
} from "./controller.js";
import { deleteSessionSchema } from "./service/deleteSession/schema.js";
import {
  createSessionDeleteEventSchema,
  createSessionEmailEventSchema,
} from "./service/lowcalSessionEvents/schema.js";
import { createPaymentEventSchema } from "./service/paymentRequestEvents/schema.js";
import {
  delayedPaymentSendEventSchema,
  paymentStatusEventSchema,
} from "./service/paymentStatusEvents/schema.js";
import { sendSlackNotificationSchema } from "./service/sendNotification/schema.js";
import { sendSlackMessageSchema } from "./service/sendSlackMessage/schema.js";
import { updateTemplatedFlowEditsEventSchema } from "./service/updateTemplatedFlowEdits/schema.js";
import { isCleanJSONBSchema } from "./service/validateInput/schema.js";

const router = Router();

router.use("/webhooks/hasura", useHasuraAuth);
router.post(
  "/webhooks/hasura/create-payment-invitation-events",
  validate(createPaymentEventSchema),
  createPaymentInvitationEventsController,
);
router.post(
  "/webhooks/hasura/create-payment-reminder-events",
  validate(createPaymentEventSchema),
  createPaymentReminderEventsController,
);
router.post(
  "/webhooks/hasura/create-payment-expiry-events",
  validate(createPaymentEventSchema),
  createPaymentExpiryEventsController,
);
router.post(
  "/webhooks/hasura/send-slack-notification",
  validate(sendSlackNotificationSchema),
  sendSlackNotificationController,
);
router.post(
  "/webhooks/hasura/send-slack-message",
  validate(sendSlackMessageSchema),
  sendSlackMessageController,
);
router.post(
  "/webhooks/hasura/create-reminder-event",
  validate(createSessionEmailEventSchema),
  createSessionReminderEventController,
);
router.post(
  "/webhooks/hasura/create-expiry-event",
  validate(createSessionEmailEventSchema),
  createSessionExpiryEventController,
);
router.post(
  "/webhooks/hasura/create-delete-event",
  validate(createSessionDeleteEventSchema),
  createSessionDeleteEventController,
);
router.post(
  "/webhooks/hasura/delete-session",
  validate(deleteSessionSchema),
  deleteSessionController,
);
router.post(
  "/webhooks/hasura/sanitise-application-data",
  sanitiseApplicationDataController,
);
router.post("/webhooks/hasura/analyze-sessions", analyzeSessionsController);
router.post(
  "/webhooks/hasura/validate-input/jsonb/clean-html",
  validate(isCleanJSONBSchema),
  isCleanJSONBController,
);
router.post(
  "/webhooks/hasura/update-templated-flow-edits",
  validate(updateTemplatedFlowEditsEventSchema),
  updateTemplatedFlowEditsController,
);
router.post("/webhooks/hasura/failed-submissions", failedSubmissionsController);
router.post("/webhooks/hasura/reconcile-payments", reconcilePaymentsController);
router.post(
  "/webhooks/hasura/payment-status-events",
  validate(paymentStatusEventSchema),
  paymentStatusEventsController,
);
router.post(
  "/webhooks/hasura/create-delayed-payment-send-events",
  validate(delayedPaymentSendEventSchema),
  delayedPaymentSendEventsController,
);
router.post(
  "/webhooks/hasura/send-daily-transactions-emails",
  sendDailyTransactionsController,
);
router.post(
  "/webhooks/hasura/send-monthly-reporting-email",
  sendMonthlyReportingController,
);

// TODO: Convert to the new API module structure
router.post(
  "/webhooks/hasura/create-payment-send-events",
  createPaymentSendEvents,
);

export default router;
