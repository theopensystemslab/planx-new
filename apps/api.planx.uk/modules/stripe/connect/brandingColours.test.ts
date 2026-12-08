import type { Mock } from "vitest";

import { reportError } from "../../pay/helpers.js";
import { stripe } from "../client.js";
import { setBrandingColoursFromTheme } from "./brandingColours.js";
import { getTeamBySlug } from "./service.js";

vi.mock("../client.js", () => ({
  stripe: { accounts: { retrieve: vi.fn(), update: vi.fn() } },
}));
vi.mock("./service.js", () => ({ getTeamBySlug: vi.fn() }));
vi.mock("../../pay/helpers.js", () => ({ reportError: vi.fn() }));

const mockAccountsRetrieve = stripe.accounts.retrieve as unknown as Mock;
const mockAccountsUpdate = stripe.accounts.update as unknown as Mock;
const mockGetTeamBySlug = getTeamBySlug as unknown as Mock;
const mockReportError = reportError as unknown as Mock;

const theme = { primaryColour: "#0B0C0C", actionColour: "#1D70B8" };

const accountWithColours = (
  primary_color: string | null,
  secondary_color: string | null,
) => ({
  id: "acct_abc",
  settings: { branding: { primary_color, secondary_color } },
});

beforeEach(() => {
  mockGetTeamBySlug.mockResolvedValue({ id: 1, slug: "lambeth", theme });
  mockAccountsUpdate.mockResolvedValue({});
});

afterEach(() => {
  vi.resetAllMocks();
});

describe("setBrandingColoursFromTheme", () => {
  it("replaces Stripe's default colours with the team's primary and action colours", async () => {
    mockAccountsRetrieve.mockResolvedValue(
      accountWithColours("#525f7f", "#0074d4"),
    );

    await setBrandingColoursFromTheme("lambeth", "acct_abc");

    expect(mockGetTeamBySlug).toHaveBeenCalledWith("lambeth");
    expect(mockAccountsRetrieve).toHaveBeenCalledWith("acct_abc");
    expect(mockAccountsUpdate).toHaveBeenCalledWith("acct_abc", {
      settings: {
        branding: { primary_color: "#0B0C0C", secondary_color: "#1D70B8" },
      },
    });
  });

  it("sets colours which are missing", async () => {
    mockAccountsRetrieve.mockResolvedValue(accountWithColours(null, null));

    await setBrandingColoursFromTheme("lambeth", "acct_abc");

    expect(mockAccountsUpdate).toHaveBeenCalledWith("acct_abc", {
      settings: {
        branding: { primary_color: "#0B0C0C", secondary_color: "#1D70B8" },
      },
    });
  });

  it("leaves colours the council has chosen alone", async () => {
    mockAccountsRetrieve.mockResolvedValue(
      accountWithColours("#FF0000", "#0074d4"),
    );

    await setBrandingColoursFromTheme("lambeth", "acct_abc");

    expect(mockAccountsUpdate).toHaveBeenCalledWith("acct_abc", {
      settings: { branding: { secondary_color: "#1D70B8" } },
    });
  });

  it("doesn't update the account if there's nothing to change", async () => {
    mockAccountsRetrieve.mockResolvedValue(
      accountWithColours("#FF0000", "#00FF00"),
    );

    await setBrandingColoursFromTheme("lambeth", "acct_abc");

    expect(mockAccountsUpdate).not.toHaveBeenCalled();
  });

  it("skips theme colours which aren't valid hex colours", async () => {
    mockGetTeamBySlug.mockResolvedValue({
      id: 1,
      slug: "lambeth",
      theme: { primaryColour: "rgb(0, 0, 0)", actionColour: null },
    });
    mockAccountsRetrieve.mockResolvedValue(
      accountWithColours("#525f7f", "#0074d4"),
    );

    await setBrandingColoursFromTheme("lambeth", "acct_abc");

    expect(mockAccountsUpdate).not.toHaveBeenCalled();
  });

  it("reports, rather than throws, if Stripe refuses the update", async () => {
    mockAccountsRetrieve.mockResolvedValue(
      accountWithColours("#525f7f", "#0074d4"),
    );
    const error = new Error("not permitted");
    mockAccountsUpdate.mockRejectedValue(error);

    await expect(
      setBrandingColoursFromTheme("lambeth", "acct_abc"),
    ).resolves.toBeUndefined();
    expect(mockReportError).toHaveBeenCalledWith({
      error,
      context: expect.objectContaining({
        teamSlug: "lambeth",
        accountId: "acct_abc",
      }),
    });
  });
});
