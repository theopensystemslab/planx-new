import type z from "zod";

import type { ValidatedRequestHandler } from "../../../../shared/middleware/validate.js";

export type TransactionsEmailResult = {
  teamSlug: string;
  status: "sent" | "skipped" | "failed";
  error?: string;
};

export interface DailyTransactionsResponse {
  message: string;
  results: TransactionsEmailResult[];
}

export type DailyTransactionsController = ValidatedRequestHandler<
  z.ZodUndefined,
  DailyTransactionsResponse
>;
