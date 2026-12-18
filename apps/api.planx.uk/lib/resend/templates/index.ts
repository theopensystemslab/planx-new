import type {
  PaymentConfirmedCouncilTemplate,
  PaymentConfirmedPayerTemplate,
} from "./paymentConfirmation.js";
import type {
  DelayedPaymentFailedExpiredPayerTemplate,
  DelayedPaymentFailedPayerTemplate,
} from "./paymentFailed.js";
import type { ReportingTemplate } from "./reporting.js";
import type { SubmitTemplate } from "./submit.js";
import type { TransactionsTemplate } from "./transactions.js";
import type { WelcomeTemplate } from "./welcome.js";

export type EmailTemplate<
  TTemplateName extends string,
  TVariables extends Record<string, string | number>,
> = {
  id: TTemplateName;
  variables: TVariables;
};

export interface TemplateRegistry {
  welcome: WelcomeTemplate;
  submit: SubmitTemplate;
  "payment-confirmed-payer": PaymentConfirmedPayerTemplate;
  "payment-confirmed-council": PaymentConfirmedCouncilTemplate;
  "delayed-payment-failed-payer": DelayedPaymentFailedPayerTemplate;
  "delayed-payment-failed-expired-payer": DelayedPaymentFailedExpiredPayerTemplate;
  reporting: ReportingTemplate;
  transactions: TransactionsTemplate;
}

export type ResendTemplate = keyof TemplateRegistry;
