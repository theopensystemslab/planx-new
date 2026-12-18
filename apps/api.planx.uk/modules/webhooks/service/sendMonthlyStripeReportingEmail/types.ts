import type z from "zod";

import type { ValidatedRequestHandler } from "../../../../shared/middleware/validate.js";

export interface MonthlyReportingResponse {
  message: string;
}

export type MonthlyReportingController = ValidatedRequestHandler<
  z.ZodUndefined,
  MonthlyReportingResponse
>;
