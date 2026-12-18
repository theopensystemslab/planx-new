import { stringify } from "csv-stringify/sync";
import { format, subMonths } from "date-fns";
import { gql } from "graphql-request";

import { $api } from "../../../../client/index.js";
import { sendEmail } from "../../../../lib/resend/index.js";
import type { TemplateRegistry } from "../../../../lib/resend/templates/index.js";
import { toPounds } from "../sendDailyTransactionsEmail/index.js";

type InvoiceSummary = {
  team: string;
  invoiceNumber: string;
  date: string;
  costPence: number;
};

interface GetStripeMonthlyReporting {
  stripeMonthlyReporting: InvoiceSummary[];
}

const getStripeMonthlyReporting =
  async (): Promise<GetStripeMonthlyReporting> => {
    const data = await $api.client.request<GetStripeMonthlyReporting>(
      gql`
        query GetStripeMonthlyReporting {
          stripeMonthlyReporting: stripe_monthly_reporting {
            team
            date
            invoiceNumber: invoice_number
            costPence: cost_pence
          }
        }
      `,
      {},
    );

    return data;
  };

const buildCsv = (invoiceSummaries: InvoiceSummary[]): string => {
  const summariesWithConstants = invoiceSummaries.map((i) => ({
    // constant fields to be filled in alongside each entry
    ...i,
    costPence: toPounds(i.costPence),
    lotNumber: 2,
    serviceGroup: "Information and Communications Technology (ICT)",
    unitOfMeasure: "Per Unit",
    quantity: "1,0",
  }));

  return stringify(summariesWithConstants, {
    header: true,
    columns: [
      { key: "team", header: "Team" },
      { key: "date", header: "Date" },
      { key: "invoiceNumber", header: "Invoice number" },
      { key: "costPence", header: "Price per unit" },
      { key: "costPence", header: "Total cost" },
      { key: "lotNumber", header: "Lot number" },
      { key: "unitOfMeasure", header: "Unit of measure" },
      { key: "quantity", header: "Quantity" },
    ],
  });
};

export const sendMonthlyReportingEmail = async () => {
  const { stripeMonthlyReporting } = await getStripeMonthlyReporting();
  const csv = buildCsv(stripeMonthlyReporting);
  const monthYear = format(subMonths(new Date(), 1), "MM/yyyy");
  const variables: TemplateRegistry["reporting"]["variables"] = {
    date: monthYear,
  };
  const yearMonth = format(subMonths(new Date(), 1), "yyyyMM");
  const fileName = `${yearMonth}_stripe_monthly_reporting`;
  const emailAddress = process.env.REPORTING_EMAIL_ADDRESS;
  if (!emailAddress) {
    throw new Error("Please set a REPORTING_EMAIL_ADDRESS env var");
  }

  const sendEmailResult = await sendEmail(
    "reporting",
    emailAddress,
    variables,
    {
      attachments: [
        {
          filename: `${fileName}.csv`,
          content: Buffer.from(csv),
        },
      ],
      idempotencyKey: fileName,
    },
  );

  return sendEmailResult.message;
};
