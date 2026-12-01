import { stringify } from "csv-stringify/sync";
import { format, subDays } from "date-fns";
import { gql } from "graphql-request";

import { $api } from "../../../../client/index.js";
import { sendEmail } from "../../../../lib/resend/index.js";
import type { TemplateRegistry } from "../../../../lib/resend/templates/index.js";
import type { TransactionsEmailResult } from "./types.js";

type DailyTransactions = {
  // feeBreakdown and metadata are also available in the view--for now, omitting json unless requested
  teamSlug: string;
  flowSlug: string;
  sessionId: string;
  paymentId: string;
  eventId: string;
  applicationFee: number;
  applicationFeeVat: number;
  serviceCharge: number;
  serviceChargeVat: number;
  paymentMethod: string;
  paidAt: string;
};

interface GetDailyTransactions {
  dailyTransactions: DailyTransactions[];
}

const getDailyTransactions = async (): Promise<DailyTransactions[]> => {
  const { dailyTransactions } = await $api.client.request<GetDailyTransactions>(
    gql`
      query GetDailyTransactions {
        dailyTransactions: stripe_daily_transactions {
          eventId: event_id
          applicationFee: application_fee
          applicationFeeVat: application_fee_vat
          flowSlug: flow_slug
          paidAt: paid_at
          paymentId: payment_id
          paymentMethod: payment_method
          sessionId: session_id
          teamSlug: team_slug
        }
      }
    `,
    {},
  );

  return dailyTransactions;
};

interface GetTeamEmailDetails {
  teams: {
    name: string;
    invoiceDetails: {
      emailAddress: string;
    };
  }[];
}

type TeamEmailDetails = {
  name: string;
  emailAddress: string;
};

const getTeamEmailDetails = async (
  teamSlug: string,
): Promise<TeamEmailDetails> => {
  const { teams } = await $api.client.request<GetTeamEmailDetails>(
    gql`
      query GetTeamEmailDetails($teamSlug: String!) {
        teams(where: { slug: { _eq: $teamSlug } }) {
          name
          invoiceDetails: invoice_details {
            emailAddress: email_address
          }
        }
      }
    `,
    { teamSlug },
  );

  const name = teams[0].name;
  const emailAddress = teams[0].invoiceDetails.emailAddress;
  return { name, emailAddress };
};

const buildCsv = (transactions: DailyTransactions[]): string => {
  const rows = transactions.map((t) => ({
    paidAt: t.paidAt,
    sessionId: t.sessionId,
    paymentId: t.paymentId,
    flowSlug: t.flowSlug,
    applicationFee: t.applicationFee.toFixed(2), // these figures are in pounds already
    applicationFeeVat: t.applicationFeeVat.toFixed(2),
    serviceCharge: t.serviceCharge.toFixed(2),
    serviceChargeVat: t.serviceChargeVat.toFixed(2),
    paymentMethod: t.paymentMethod,
  }));

  return stringify(rows, {
    header: true,
    columns: [
      { key: "paidAt", header: "Paid at" },
      { key: "sessionId", header: "Session ID" },
      { key: "paymentId", header: "Payment ID" },
      { key: "flowSlug", header: "Service" },
      { key: "applicationFee", header: "Fee (£)" },
      { key: "applicationFeeVat", header: "Fee VAT (£)" },
      { key: "serviceCharge", header: "Service charge (£)" },
      { key: "serviceChargeVat", header: "Service charge VAT (£)" },
      { key: "paymentMethod", header: "Payment method" },
    ],
  });
};

const sendTransactionsEmail = async (
  teamSlug: string,
  transactions: DailyTransactions[],
) => {
  const { name, emailAddress } = await getTeamEmailDetails(teamSlug);
  if (!emailAddress) {
    console.warn(
      `No invoice email configured for team ${teamSlug}, skipping transactions email`,
    );
    return;
  }

  const total = Number(
    transactions.reduce((sum, t) => sum + t.applicationFee, 0).toFixed(2),
  );
  const csv = buildCsv(transactions);
  const variables: TemplateRegistry["transactions"]["variables"] = {
    date: format(subDays(new Date(), 1), "dd/MM/yyyy"),
    team: name,
    total,
    transactions: transactions.length,
  };

  const sendEmailResult = await sendEmail(
    "transactions",
    emailAddress,
    variables,
    {
      attachments: [
        {
          filename: `${teamSlug}-transactions-${variables.date}.csv`,
          content: Buffer.from(csv),
        },
      ],
    },
  );

  return sendEmailResult.message;
};

export const sendTransactionsEmailPerCouncil = async (): Promise<
  TransactionsEmailResult[]
> => {
  const dailyTransactions = await getDailyTransactions();
  const teamSlugs = [
    ...new Set(dailyTransactions.map((transaction) => transaction.teamSlug)),
  ];
  const results = await Promise.allSettled(
    teamSlugs.map((teamSlug) =>
      sendTransactionsEmail(
        teamSlug,
        dailyTransactions.filter((t) => t.teamSlug === teamSlug),
      ),
    ),
  );

  return results.map((result, i) => {
    const teamSlug = teamSlugs[i];
    if (result.status === "fulfilled") {
      return { teamSlug, status: result.value ? "sent" : "skipped" };
    }
    console.error(
      `Failed to send transactions email for ${teamSlug}`,
      result.reason,
    );
    return {
      teamSlug,
      status: "failed",
      error: String(result.reason),
    };
  });
};
