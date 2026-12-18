import type { EmailTemplate } from "./index.js";

/** Monthly Stripe invoices  */
export type ReportingTemplate = EmailTemplate<
  "reporting",
  {
    date: string;
  }
>;
