import { format, subMonths } from "date-fns";
import supertest from "supertest";

import type * as resend from "../../../../lib/resend/index.js";
import { sendEmail } from "../../../../lib/resend/index.js";
import app from "../../../../server.js";
import { queryMock } from "../../../../tests/graphqlQueryMock.js";

const mockMonthlyReporting = [
  {
    team: "Test Team",
    invoiceNumber: "2026-INV-TT-00001",
    date: "2026-01-01",
    costPence: 4000,
  },
];

vi.mock("../../../../lib/resend/index.js", async (importOriginal) => ({
  ...(await importOriginal<typeof resend>()),
  sendEmail: vi.fn(),
}));

describe("'reporting' template (Resend)", () => {
  const REPORTING_ENDPOINT = "/webhooks/hasura/send-monthly-reporting-email";
  const fullDate = subMonths(new Date(), 1);
  const formattedDate = format(fullDate, "yyyyMM");
  const emailAddress = "test@email.com";

  beforeEach(() => {
    vi.mocked(sendEmail).mockResolvedValue({
      message: "Sent monthly reporting email",
    });
    queryMock.reset();
    queryMock.mockQuery({
      name: "GetStripeMonthlyReporting",
      data: { stripeMonthlyReporting: mockMonthlyReporting },
      matchOnVariables: false,
    });
    vi.stubEnv("APP_ENVIRONMENT", "production");
    vi.stubEnv("REPORTING_EMAIL_ADDRESS", "test@email.com");
  });

  it("returns 401 if no auth header is provided", async () => {
    await supertest(app).post(REPORTING_ENDPOINT).expect(401);

    expect(sendEmail).not.toHaveBeenCalled();
  });

  it("sends a reporting email when authorised", async () => {
    await supertest(app)
      .post(REPORTING_ENDPOINT)
      .set({ Authorization: process.env.HASURA_PLANX_API_KEY! })
      .expect(200);

    expect(sendEmail).toHaveBeenCalled();
  });

  it("attaches a CSV of the past month's invoices to the reporting email", async () => {
    await supertest(app)
      .post(REPORTING_ENDPOINT)
      .set({ Authorization: process.env.HASURA_PLANX_API_KEY! })
      .expect(200);

    expect(sendEmail).toHaveBeenCalledWith(
      "reporting",
      emailAddress,
      expect.any(Object),
      expect.objectContaining({
        attachments: [
          expect.objectContaining({
            filename: `${formattedDate}_stripe_monthly_reporting.csv`,
            content: expect.any(Buffer),
          }),
        ],
      }),
    );

    const options = vi.mocked(sendEmail).mock.calls[0][3];
    const content = options?.attachments?.[0].content ?? "";
    const csv = content.toString();
    expect(csv).toContain(
      "Team,Date,Invoice number,Price per unit,Total cost,Lot number,Unit of measure,Quantity",
    );
    expect(csv).toContain(
      `Test Team,2026-01-01,2026-INV-TT-00001,40.00,40.00,2,Per Unit,"1,0"`,
    );
  });
});
