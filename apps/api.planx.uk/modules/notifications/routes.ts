import { Router } from "express";

import { validate } from "../../shared/middleware/validate.js";
import { useHasuraAuth } from "../auth/middleware.js";
import {
  resolveNotificationController,
  resolveNotificationEventSchema,
} from "./controller.js";

const router = Router();

router.post(
  "/resolve-notification",
  useHasuraAuth,
  validate(resolveNotificationEventSchema),
  resolveNotificationController,
);

export default router;
