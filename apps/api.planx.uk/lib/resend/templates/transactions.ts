import type { EmailTemplate } from "./index.js";

/**
 * Daily transactions emails to councils
 */
export type TransactionsTemplate = EmailTemplate<
  "transactions",
  {
    date: string;
    team: string;
    total: number;
    transactions: number;
  }
>;
