import PaymentProcessing from "@planx/components/Pay/Public/PaymentProcessing";
import {
  mockedBreadcrumbs,
  mockedFlow,
} from "@planx/components/Review/Public/mocks/simple";
import type { Meta, StoryObj } from "@storybook/tanstack-react";
import { useStore } from "pages/FlowEditor/lib/store";

import ResumePage, { EmailRequired } from ".";
import {
  InvalidSession,
  LockedSession,
  ValidationSuccess,
} from "./ValidateSession";

const meta = {
  title: "Design System/Pages/Resume",
  component: ResumePage,
} satisfies Meta<typeof ResumePage>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Basic = {
  render: () => (
    <EmailRequired handleSubmit={() => console.log("Submitted!")} />
  ),
} satisfies Story;

export const OnReconciliationSuccess = {
  decorators: [
    (Story) => {
      useStore.setState({
        flow: mockedFlow,
        breadcrumbs: mockedBreadcrumbs,
        isFlowLoaded: true,
      });
      return <Story />;
    },
  ],
  render: () => (
    <ValidationSuccess
      reconciliationResponse={reconciliationMock}
      continueApplication={() => console.log("")}
    />
  ),
} satisfies Story;

export const OnInvalidSession = {
  render: () => <InvalidSession retry={() => console.log("")} />,
} satisfies Story;

export const OnLockedSession = {
  render: () => <LockedSession paymentRequest={paymentRequestMock} />,
} satisfies Story;

export const OnLockedSessionPaymentProcessing = {
  render: () => <PaymentProcessing showViewApplicationLink={false} />,
} satisfies Story;

const reconciliationMock = {
  message: "No content changes since last save point",
  changesFound: false,
  reconciledSessionData: {
    id: "123",
    sessionId: "abc",
    breadcrumbs: mockedBreadcrumbs,
  },
};

const paymentRequestMock = {
  id: "123",
  payeeEmail: "Mx First Last",
  payeeName: "applicant@yahoo.com",
};
