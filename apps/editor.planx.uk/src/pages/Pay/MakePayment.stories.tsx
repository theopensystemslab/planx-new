import type { Meta, StoryObj } from "@storybook/tanstack-react";
import { graphql, http, HttpResponse } from "msw";
import { useStore } from "pages/FlowEditor/lib/store";

import MakePayment from "./MakePayment";

const meta = {
  title: "Design System/Pages/InviteToPay/NomineePayment",
  component: MakePayment,
  parameters: {
    docs: {
      description: {
        component: `
The nominee's payment page, reached from the link in their invitation email. This is separate from the Pay component used by the applicant within a flow.

**Route:** \`/$team/$flow/pay?paymentRequestId=…\` (or \`/$flow/pay\` on custom domains).

**Not shown on this page:** an unknown payment request, or an unpaid one past its 28-day expiry, redirects to \`pay/not-found\`. A paid request is shown as paid even after the expiry period, until the row is sanitised.

**Provider:** GOV.UK Pay if a GovPay payment has already been started (\`govPayPaymentId\` is set), otherwise the team's payment provider. On Stripe, "Pay now" redirects to hosted Checkout, and the page asks the API for the request's payment on every visit, except when Stripe returns the nominee with \`cancelled\`.

**Retry state:** if a GovPay payment has already been started (\`govPayPaymentId\` is set), the page fetches its status on load and may show "Retry payment".
`,
      },
    },
  },
  decorators: [
    (Story) => {
      useStore.setState({
        flowName: "Apply for a lawful development certificate",
      });

      return <Story />;
    },
  ],
} satisfies Meta<typeof MakePayment>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Unpaid = {
  beforeEach({ msw }) {
    msw.use(
      graphql.query("GetPaymentProvider", () =>
        HttpResponse.json({
          data: { teamSettings: [{ paymentProvider: "govpay" }] },
        }),
      ),
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'No payment has been started. Shows the fee, when the payment request expires, and the "Pay now" button.',
      },
    },
  },
  args: {
    id: "9e13f784-7299-4414-92ff-803bcacdfba8",
    paymentAmount: 12300,
    sessionPreviewData: {
      _address: { title: "45, Greenfield Road, London SE22 7FF" },
      "proposal.projectType": ["extend.rear"],
    },
    paidAt: null,
    createdAt: "2025-12-11",
    govPayPaymentId: null,
    stripePaymentId: null,
  },
} satisfies Story;

export const Paid = {
  parameters: {
    docs: {
      description: {
        story:
          "The payment request has been paid (`paidAt` is set), e.g. when the nominee refreshes or revisits the link. Shows the payment date and reference.",
      },
    },
  },
  args: {
    ...Unpaid.args,
    paidAt: "2025-12-12",
    govPayPaymentId: "qe817o3kds9474rfkfldfHSK874JB",
  },
} satisfies Story;

export const StripePaymentProcessing = {
  beforeEach({ msw }) {
    msw.use(
      graphql.query("GetPaymentProvider", () =>
        HttpResponse.json({
          data: { teamSettings: [{ paymentProvider: "stripe" }] },
        }),
      ),
      http.post("*/stripe/payment-request/:paymentRequestId/fulfil", () =>
        HttpResponse.json({
          paymentStatus: "pending",
          paymentIntentId: "pi_3QxYz2AbCdEfGh1234567890",
        }),
      ),
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          "The nominee has returned from Stripe Checkout after setting up a Bacs Direct Debit. The bank takes the payment later, so the request isn't paid (`paidAt` is null) and the application isn't sent until it is.",
      },
    },
  },
  args: {
    ...Unpaid.args,
    stripeSessionId: "cs_test_123",
  },
} satisfies Story;

export const StripePaymentProcessingRevisit = {
  beforeEach: StripePaymentProcessing.beforeEach,
  parameters: {
    docs: {
      description: {
        story:
          "The nominee opens the payment link again while their Bacs Direct Debit is processing.",
      },
    },
  },
  args: Unpaid.args,
} satisfies Story;
