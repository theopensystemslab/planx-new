import isNull from "lodash/isNull.js";

import { ServerError } from ".././../errors/index.js";
import { sendSlackMessage } from "../slack/utils.js";
import {
  DELAYED_PAYMENT_METHODS,
  submitDelayedPayment,
} from "../stripe/webhook/delayedPayment/service.js";
import { analyzeSessions } from "./service/analyzeSessions/index.js";
import type { AnalyzeSessions } from "./service/analyzeSessions/types.js";
import { getDailyFailedSubmissions } from "./service/dailyFailedSubmissions/index.js";
import type { FailedSubmissionController } from "./service/dailyFailedSubmissions/types.js";
import { softDeleteSession } from "./service/deleteSession/index.js";
import type { DeleteSessionController } from "./service/deleteSession/schema.js";
import {
  createSessionDeleteEvent,
  createSessionExpiryEvent,
  createSessionReminderEvent,
} from "./service/lowcalSessionEvents/index.js";
import type {
  CreateSessionDeleteEventController,
  CreateSessionEmailEventController,
} from "./service/lowcalSessionEvents/schema.js";
import {
  createPaymentExpiryEvents,
  createPaymentInvitationEvents,
  createPaymentReminderEvents,
} from "./service/paymentRequestEvents/index.js";
import type { CreatePaymentEventController } from "./service/paymentRequestEvents/schema.js";
import {
  alertDelayedPaymentSubmitFailed,
  alertPaymentSucceededFailed,
  handlePaymentSucceeded,
  isFinalAttempt,
} from "./service/paymentStatusEvents/index.js";
import type {
  DelayedPaymentSendEventsController,
  PaymentStatusEventsController,
} from "./service/paymentStatusEvents/schema.js";
import { reconcilePayments } from "./service/reconcilePayments/index.js";
import type { ReconcilePaymentsController } from "./service/reconcilePayments/types.js";
import { sanitiseApplicationData } from "./service/sanitiseApplicationData/index.js";
import type { SanitiseApplicationData } from "./service/sanitiseApplicationData/types.js";
import { sendTransactionsEmailPerCouncil } from "./service/sendDailyTransactionsEmail/index.js";
import type { DailyTransactionsController } from "./service/sendDailyTransactionsEmail/types.js";
import { sendMonthlyReportingEmail } from "./service/sendMonthlyStripeReportingEmail/index.js";
import type { MonthlyReportingController } from "./service/sendMonthlyStripeReportingEmail/types.js";
import { sendSlackNotification } from "./service/sendNotification/index.js";
import type { SendSlackNotification } from "./service/sendNotification/types.js";
import type { SendSlackMessageController } from "./service/sendSlackMessage/schema.js";
import { updateTemplatedFlowEdits } from "./service/updateTemplatedFlowEdits/index.js";
import type { UpdateTemplatedFlowEditsController } from "./service/updateTemplatedFlowEdits/schema.js";
import type { IsCleanJSONBController } from "./service/validateInput/schema.js";

export const sendSlackNotificationController: SendSlackNotification = async (
  _req,
  res,
  next,
) => {
  const isProduction = process.env.APP_ENVIRONMENT === "production";
  if (!isProduction) {
    return res.status(200).send({
      message: `Staging application submitted, skipping Slack notification`,
    });
  }

  const { body, query } = res.locals.parsedReq;
  const eventData = body.event.data.new;
  const eventType = query.type;

  try {
    const data = await sendSlackNotification(eventData, eventType);
    return res.status(200).send({ message: "Posted to Slack", data });
  } catch (error) {
    return next(
      new ServerError({
        message: `Failed to send ${eventType} Slack notification`,
        cause: error,
      }),
    );
  }
};

export const sendSlackMessageController: SendSlackMessageController = async (
  _req,
  res,
  next,
) => {
  const { channel, message, username } = res.locals.parsedReq.body;

  const isProduction = process.env.APP_ENVIRONMENT === "production";
  if (!isProduction) {
    return res.status(200).send({
      message: `Staging environment, skipping Slack notification to ${channel}. Message "${message}"`,
    });
  }

  try {
    await sendSlackMessage({ channel, text: message, username });
    return res.status(200).send({
      message: `Sent Slack notification to ${channel}. Message "${message}"`,
    });
  } catch (error) {
    return next(
      new ServerError({
        message: `Failed to send Slack notification to ${channel}. Error ${error}`,
        cause: error,
      }),
    );
  }
};

export const createPaymentInvitationEventsController: CreatePaymentEventController =
  async (_req, res, next) => {
    try {
      const response = await createPaymentInvitationEvents(
        res.locals.parsedReq.body,
      );
      res.json(response);
    } catch (error) {
      return next(
        new ServerError({
          message: `Failed to create payment invitation events`,
          cause: error,
        }),
      );
    }
  };

export const createPaymentReminderEventsController: CreatePaymentEventController =
  async (_req, res, next) => {
    try {
      const response = await createPaymentReminderEvents(
        res.locals.parsedReq.body,
      );
      res.json(response);
    } catch (error) {
      return next(
        new ServerError({
          message: "Failed to create payment reminder events",
          cause: error,
        }),
      );
    }
  };

export const createPaymentExpiryEventsController: CreatePaymentEventController =
  async (_req, res, next) => {
    try {
      const response = await createPaymentExpiryEvents(
        res.locals.parsedReq.body,
      );
      res.json(response);
    } catch (error) {
      return next(
        new ServerError({
          message: "Failed to create payment expiry events",
          cause: error,
        }),
      );
    }
  };

export const createSessionReminderEventController: CreateSessionEmailEventController =
  async (_req, res, next) => {
    try {
      const response = await createSessionReminderEvent(
        res.locals.parsedReq.body,
      );
      res.json(response);
    } catch (error) {
      return next(
        new ServerError({
          message: "Failed to create session reminder event",
          cause: error,
        }),
      );
    }
  };

export const createSessionExpiryEventController: CreateSessionEmailEventController =
  async (_req, res, next) => {
    try {
      const response = await createSessionExpiryEvent(
        res.locals.parsedReq.body,
      );
      res.json(response);
    } catch (error) {
      return next(
        new ServerError({
          message: "Failed to create session expiry event",
          cause: error,
        }),
      );
    }
  };

export const createSessionDeleteEventController: CreateSessionDeleteEventController =
  async (_req, res, next) => {
    try {
      const response = await createSessionDeleteEvent(
        res.locals.parsedReq.body,
      );
      res.json(response);
    } catch (error) {
      return next(
        new ServerError({
          message: "Failed to create session delete event",
          cause: error,
        }),
      );
    }
  };

export const deleteSessionController: DeleteSessionController = async (
  _req,
  res,
  next,
) => {
  const { sessionId } = res.locals.parsedReq.body.payload;
  try {
    await softDeleteSession(sessionId);
    return res
      .status(200)
      .send({ message: `Successfully marked session ${sessionId} as deleted` });
  } catch (error) {
    return next(
      new ServerError({
        message: `Failed to delete session ${sessionId}`,
        cause: error,
      }),
    );
  }
};

export const sanitiseApplicationDataController: SanitiseApplicationData =
  async (_req, res, next) => {
    try {
      res.status(202).json({ message: "Sanitation job started" });

      sanitiseApplicationData().catch((error) => {
        console.error("Unhandled error in sanitiseApplicationData", error);
      });
    } catch (error) {
      return next(
        new ServerError({
          message: "Failed to sanitise application data",
          cause: error,
        }),
      );
    }
  };

export const analyzeSessionsController: AnalyzeSessions = async (
  _req,
  res,
  next,
) => {
  try {
    const { operationFailed, results } = await analyzeSessions();
    if (operationFailed) res.status(500);
    return res.json(results);
  } catch (error) {
    return next(
      new ServerError({
        message: "Failed to update session analytics",
        cause: error,
      }),
    );
  }
};

export const isCleanJSONBController: IsCleanJSONBController = async (
  _req,
  res,
  next,
) => {
  try {
    const { isClean } = res.locals.parsedReq.body;

    return isClean
      ? res.status(200).send()
      : res.status(400).json({
          message: "Invalid HTML content",
        });
  } catch (error) {
    return next(
      new ServerError({
        message: "Failed to validate application data",
        cause: error,
      }),
    );
  }
};

export const updateTemplatedFlowEditsController: UpdateTemplatedFlowEditsController =
  async (_req, res, next) => {
    const { flowId, templatedFrom, data } = res.locals.parsedReq.body.payload;

    try {
      if (isNull(templatedFrom)) {
        return res.status(200).send({
          message: `Not a templated flow, skipping updates (${flowId})`,
        });
      }

      const response = await updateTemplatedFlowEdits(
        flowId,
        templatedFrom,
        data,
      );
      return res.status(200).send({
        message: `Successfully updated templated flow edits (${flowId})`,
        data: response,
      });
    } catch (error) {
      return next(
        new ServerError({
          message: `Failed to update templated flow edits ${flowId}`,
          cause: error,
        }),
      );
    }
  };

export const failedSubmissionsController: FailedSubmissionController = async (
  _req,
  res,
  next,
) => {
  try {
    if (process.env.APP_ENVIRONMENT !== "production") {
      return res.status(200).send({
        message: `Not production, skipping failed submissions notification`,
      });
    }

    const response = await getDailyFailedSubmissions();
    return res.status(200).send({
      message: response,
    });
  } catch (error) {
    return next(
      new ServerError({
        message: `Failed to log submission failures today`,
        cause: error,
      }),
    );
  }
};

export const reconcilePaymentsController: ReconcilePaymentsController = async (
  _req,
  res,
  next,
) => {
  try {
    const response = await reconcilePayments();
    return res.status(200).send(response);
  } catch (error) {
    return next(
      new ServerError({
        message: `Failed to reconcile payments`,
        cause: error,
      }),
    );
  }
};

export const paymentStatusEventsController: PaymentStatusEventsController =
  async (_req, res, next) => {
    const { payload, deliveryInfo } = res.locals.parsedReq.body;
    const { stripePaymentId, stripeStatus, paymentMethod } = payload;

    if (stripeStatus !== "succeeded" || !stripePaymentId) {
      return res.status(200).send({
        message: "Not a succeeded Stripe payment, skipping",
      });
    }

    try {
      await handlePaymentSucceeded(stripePaymentId, paymentMethod);
      return res.status(200).send({
        message: `Processed succeeded payment for PaymentIntent ${stripePaymentId}`,
      });
    } catch (error) {
      if (isFinalAttempt(deliveryInfo)) {
        await alertPaymentSucceededFailed(stripePaymentId, error);
        return res.status(200).send({
          message: `Failed to process succeeded payment for PaymentIntent ${stripePaymentId} on the final attempt - PlanX alerted`,
        });
      }

      return next(
        new ServerError({
          message: `Failed to process succeeded payment for PaymentIntent ${stripePaymentId}`,
          cause: error,
        }),
      );
    }
  };

export const delayedPaymentSendEventsController: DelayedPaymentSendEventsController =
  async (_req, res, next) => {
    const { payload, deliveryInfo } = res.locals.parsedReq.body;
    const {
      sessionId,
      teamSlug,
      stripePaymentId,
      stripeStatus,
      paymentMethod,
    } = payload;

    // Payments made at checkout (e.g. card) are submitted by the applicant's browser
    if (
      !stripePaymentId ||
      stripeStatus !== "succeeded" ||
      !paymentMethod ||
      !DELAYED_PAYMENT_METHODS.includes(paymentMethod)
    ) {
      return res.status(200).send({
        message: "Not a succeeded delayed Stripe payment, skipping",
      });
    }

    try {
      const result = await submitDelayedPayment({
        sessionId,
        stripePaymentId,
        isRetry: deliveryInfo.currentRetry > 0,
      });
      return res.status(200).send({
        message: `Delayed payment send events for PaymentIntent ${stripePaymentId}: ${result}`,
      });
    } catch (error) {
      if (isFinalAttempt(deliveryInfo)) {
        await alertDelayedPaymentSubmitFailed({
          sessionId,
          teamSlug,
          paymentIntentId: stripePaymentId,
          error,
        });
        return res.status(200).send({
          message: `Failed to submit session ${sessionId} for delayed payment ${stripePaymentId} on the final attempt - PlanX alerted`,
        });
      }

      return next(
        new ServerError({
          message: `Failed to submit session ${sessionId} for delayed payment ${stripePaymentId} - Hasura will retry`,
          cause: error,
        }),
      );
    }
  };

export const sendDailyTransactionsController: DailyTransactionsController =
  async (_req, res, next) => {
    const isProduction = process.env.APP_ENVIRONMENT === "production"; // we only want to send transactions emails on prod
    if (!isProduction)
      return res.status(200).send({
        message: "Not production, no daily transactions emails to send",
        results: [],
      });

    try {
      const results = await sendTransactionsEmailPerCouncil();
      const failures = results.filter((r) => r.status === "failed");
      return res.status(200).send({
        message: failures.length
          ? `Sent daily transactions with ${failures.length} failure(s)`
          : "Sent daily transactions emails",
        results,
      });
    } catch (error) {
      return next(
        new ServerError({
          message: "Failed to send daily transactions emails",
          cause: error,
        }),
      );
    }
  };

export const sendMonthlyReportingController: MonthlyReportingController =
  async (_req, res, next) => {
    const isProduction = process.env.APP_ENVIRONMENT === "production"; // only send reporting emails on prod
    if (!isProduction)
      return res.status(200).send({
        message: "Not production, no monthly reporting email to send",
      });

    try {
      await sendMonthlyReportingEmail();
      return res.status(200).send({ message: "Sent monthly reporting email" });
    } catch (error) {
      return next(
        new ServerError({
          message: "Failed to send monthly reporting email",
          cause: error,
        }),
      );
    }
  };
