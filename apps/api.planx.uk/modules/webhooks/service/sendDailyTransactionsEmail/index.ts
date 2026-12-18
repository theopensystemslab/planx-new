import type { FeeBreakdown } from "@opensystemslab/planx-core/types";
import { stringify } from "csv-stringify/sync";
import { format, subDays } from "date-fns";
import { gql } from "graphql-request";

import { $api } from "../../../../client/index.js";
import { sendEmail } from "../../../../lib/resend/index.js";
import type { TemplateRegistry } from "../../../../lib/resend/templates/index.js";
import { getFeeLines } from "../../../stripe/feeLines.js";
import type { TransactionsEmailResult } from "./types.js";

type DailyTransactions = {
  // metadata also available in the view--for now, omitting json unless requested
  teamSlug: string;
  flowSlug: string;
  sessionId: string;
  paymentId: string;
  eventId: string;
  feeBreakdown: FeeBreakdown;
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
          feeBreakdown: fee_breakdown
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

export const toPounds = (pence: number): string => {
  return (pence / 100).toFixed(2);
};

const buildCsv = (transactions: DailyTransactions[]): string => {
  const rows = transactions.flatMap((t) => {
    const feeLines = getFeeLines(t.feeBreakdown);
    if (!feeLines) {
      console.warn(
        `Skipping transaction ${t.paymentId}: itemised fees exceed payable total`,
      );
      return [];
    }
    return [
      {
        paidAt: t.paidAt,
        sessionId: t.sessionId,
        paymentId: t.paymentId,
        flowSlug: t.flowSlug,
        applicationFee: toPounds(feeLines[0]?.net ?? 0),
        applicationFeeVat: toPounds(feeLines[0]?.vat ?? 0),
        serviceCharge: toPounds(feeLines[1]?.net ?? 0),
        serviceChargeVat: toPounds(feeLines[1]?.vat ?? 0),
        paymentMethod: t.paymentMethod,
      },
    ];
  });

  return stringify(rows, {
    header: true,
    columns: [
      { key: "paidAt", header: "Paid at" },
      { key: "sessionId", header: "Session ID" },
      { key: "paymentId", header: "Payment ID" },
      { key: "flowSlug", header: "Service" },
      { key: "applicationFee", header: "Application fee (£)" },
      { key: "applicationFeeVat", header: "Application fee VAT (£)" },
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
    // not reusing toPounds() because we want a number here
    (
      transactions.reduce((sum, t) => {
        const feeLines = getFeeLines(t.feeBreakdown);
        return sum + (feeLines?.[0]?.net ?? 0);
      }, 0) / 100
    ).toFixed(2),
  );
  const csv = buildCsv(transactions);
  const variables: TemplateRegistry["transactions"]["variables"] = {
    date: format(subDays(new Date(), 1), "dd/MM/yyyy"),
    team: name,
    total,
    transactions: transactions.length,
  };

  const fileName = `${teamSlug}-transactions-${variables.date}`;
  const sendEmailResult = await sendEmail(
    "transactions",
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
