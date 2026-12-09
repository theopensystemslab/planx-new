import { act, screen } from "@testing-library/react";
import type {
  StripeAccountBranding,
  StripeConnectStatus,
} from "lib/api/stripe/types";
import { http, HttpResponse } from "msw";
import type { FullStore } from "pages/FlowEditor/lib/store";
import { useStore } from "pages/FlowEditor/lib/store";
import server from "test/mockServer";
import { setup } from "test/utils";

import { Onboarding } from ".";
import { Branding } from "./Branding";

const API_URL = import.meta.env.VITE_APP_API_URL;

const { getState, setState } = useStore;
let initialState: FullStore;

const branding: StripeAccountBranding = {
  logo: "default",
  icon: "missing",
  primaryColour: { status: "custom", value: "#0B0C0C" },
  secondaryColour: { status: "default", value: "#0074d4" },
};

const statusHandler = (status: Partial<StripeConnectStatus>) =>
  http.get(`${API_URL}/stripe/connect/:teamSlug/status`, () =>
    HttpResponse.json({
      connected: true,
      accountId: "acct_123",
      accountStatus: "active",
      branding,
      mode: "live",
      govPayConfigured: false,
      ...status,
    } satisfies StripeConnectStatus),
  );

describe("Branding", () => {
  it("shows which branding items are set, with the colours", async () => {
    await setup(
      <Branding
        branding={branding}
        brandingSettingsUrl="https://dashboard.stripe.com/settings/branding"
      />,
    );

    const terms = screen.getAllByRole("term");
    const details = screen.getAllByRole("definition");
    expect(terms.map((term) => term.textContent)).toEqual([
      "Logo",
      "Icon",
      "Brand colour",
      "Accent colour",
    ]);
    expect(details.map((detail) => detail.textContent)).toEqual([
      "PlanX logo",
      "Not set",
      "Set#0B0C0C",
      "Stripe default#0074d4",
    ]);
  });

  it("shows a custom logo and icon as set", async () => {
    await setup(
      <Branding
        branding={{ ...branding, logo: "custom", icon: "custom" }}
        brandingSettingsUrl="https://dashboard.stripe.com/settings/branding"
      />,
    );

    const [logo, icon] = screen.getAllByRole("definition");
    expect(logo).toHaveTextContent("Set");
    expect(icon).toHaveTextContent("Set");
  });
});

describe("Branding in Stripe onboarding", () => {
  beforeAll(() => (initialState = getState()));

  beforeEach(() => {
    setState({ teamSlug: "lambeth" });
  });

  afterEach(() => {
    act(() => setState(initialState));
  });

  it.each([
    {
      mode: "test",
      href: "https://dashboard.stripe.com/acct_123/test/settings/branding",
    },
    {
      mode: "live",
      href: "https://dashboard.stripe.com/acct_123/settings/branding",
    },
  ] as const)(
    "links to the $mode mode Stripe branding settings in a new tab",
    async ({ mode, href }) => {
      server.use(statusHandler({ mode }));

      await setup(<Onboarding />);

      const link = await screen.findByRole("link", {
        name: /Set your branding in the Stripe dashboard/,
      });
      expect(link).toHaveAttribute("href", href);
      expect(link).toHaveAttribute("target", "_blank");
    },
  );

  it("doesn't show branding when the account is unavailable", async () => {
    server.use(statusHandler({ accountStatus: "unavailable" }));

    await setup(<Onboarding />);

    await screen.findByText("Disconnected");
    expect(screen.queryByText("Branding")).not.toBeInTheDocument();
  });

  it("doesn't show branding when there's none to show", async () => {
    server.use(statusHandler({ branding: null }));

    await setup(<Onboarding />);

    await screen.findByText("Connected");
    expect(screen.queryByText("Branding")).not.toBeInTheDocument();
  });
});
