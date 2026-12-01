import z from "zod";

import type { ValidatedRequestHandler } from "../../../../shared/middleware/validate.js";
import type { SendEmailResponse } from "../../../sendEmail/types.js";

export const transactionsEmailSchema = z.object({
  body: z.object({
    payload: z.array(
      z.object({
        team: z.string(),
        date: z.string(),
        email: z.email(),
      }),
    ),
  }),
});

export type TransactionsEmail = ValidatedRequestHandler<
  typeof transactionsEmailSchema,
  SendEmailResponse
>;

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
