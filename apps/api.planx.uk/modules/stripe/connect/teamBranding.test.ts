import Stripe from "stripe";
import type { Mock } from "vitest";

import { reportError } from "../../pay/helpers.js";
import { stripe } from "../client.js";
import { getTeamBySlug } from "./service.js";
import { applyTeamBranding, getTeamBrandingUpdate } from "./teamBranding.js";

vi.mock("../client.js", () => ({
  stripe: {
    accounts: { retrieve: vi.fn(), update: vi.fn() },
    files: { retrieve: vi.fn() },
  },
}));
vi.mock("./service.js", () => ({ getTeamBySlug: vi.fn() }));
vi.mock("../../pay/helpers.js", () => ({ reportError: vi.fn() }));

const mockAccountsRetrieve = stripe.accounts.retrieve as unknown as Mock;
const mockAccountsUpdate = stripe.accounts.update as unknown as Mock;
const mockFilesRetrieve = stripe.files.retrieve as unknown as Mock;
const mockGetTeamBySlug = getTeamBySlug as unknown as Mock;
const mockReportError = reportError as unknown as Mock;

const team = { theme: { primaryColour: "#0B0C0C", actionColour: "#1D70B8" } };

const buildAccount = (
  branding: Partial<{
    logo: string | null;
    icon: string | null;
    primary_color: string | null;
    secondary_color: string | null;
  }>,
) =>
  ({
    id: "acct_abc",
    settings: {
      branding: {
        logo: null,
        icon: null,
        primary_color: "#525f7f",
        secondary_color: "#0074d4",
        ...branding,
      },
    },
  }) as unknown as Stripe.Account;

/** The file belongs to the platform, so isn't found on the connected account */
const platformFile = () =>
  mockFilesRetrieve.mockRejectedValue(
    new Stripe.errors.StripeInvalidRequestError({
      message: "No such file upload",
    }),
  );

afterEach(() => {
  vi.resetAllMocks();
});

describe("getTeamBrandingUpdate", () => {
  it("replaces Stripe's default colours with the team's primary and action colours", async () => {
    await expect(
      getTeamBrandingUpdate(team as never, buildAccount({})),
    ).resolves.toEqual({
      primary_color: "#0B0C0C",
      secondary_color: "#1D70B8",
    });
  });

  it("sets colours which are missing", async () => {
    await expect(
      getTeamBrandingUpdate(
        team as never,
        buildAccount({ primary_color: null, secondary_color: null }),
      ),
    ).resolves.toEqual({
      primary_color: "#0B0C0C",
      secondary_color: "#1D70B8",
    });
  });

  it("leaves colours the council has chosen alone", async () => {
    await expect(
      getTeamBrandingUpdate(
        team as never,
        buildAccount({ primary_color: "#FF0000" }),
      ),
    ).resolves.toEqual({ secondary_color: "#1D70B8" });
  });

  it("skips theme colours which aren't valid hex colours", async () => {
    await expect(
      getTeamBrandingUpdate(
        {
          theme: { primaryColour: "rgb(0, 0, 0)", actionColour: null },
        } as never,
        buildAccount({}),
      ),
    ).resolves.toEqual({});
  });

  it("removes a PlanX logo and icon inherited from the platform", async () => {
    platformFile();

    await expect(
      getTeamBrandingUpdate(
        team as never,
        buildAccount({
          logo: "file_platform_logo",
          icon: "file_platform_icon",
          primary_color: "#FF0000",
          secondary_color: "#00FF00",
        }),
      ),
    ).resolves.toEqual({ logo: "", icon: "" });
  });

  it("keeps a logo and icon the council uploaded", async () => {
    mockFilesRetrieve.mockResolvedValue({ id: "file_council" });

    await expect(
      getTeamBrandingUpdate(
        team as never,
        buildAccount({
          logo: "file_council_logo",
          icon: "file_council_icon",
          primary_color: "#FF0000",
          secondary_color: "#00FF00",
        }),
      ),
    ).resolves.toEqual({});
  });
});

describe("applyTeamBranding", () => {
  beforeEach(() => {
    mockGetTeamBySlug.mockResolvedValue(team);
    mockAccountsUpdate.mockResolvedValue({});
  });

  it("updates the account with the team's branding", async () => {
    mockAccountsRetrieve.mockResolvedValue(
      buildAccount({ logo: "file_platform_logo" }),
    );
    platformFile();

    await applyTeamBranding("lambeth", "acct_abc");

    expect(mockGetTeamBySlug).toHaveBeenCalledWith("lambeth");
    expect(mockAccountsRetrieve).toHaveBeenCalledWith("acct_abc");
    expect(mockAccountsUpdate).toHaveBeenCalledWith("acct_abc", {
      settings: {
        branding: {
          logo: "",
          primary_color: "#0B0C0C",
          secondary_color: "#1D70B8",
        },
      },
    });
  });

  it("doesn't update the account if there's nothing to change", async () => {
    mockAccountsRetrieve.mockResolvedValue(
      buildAccount({ primary_color: "#FF0000", secondary_color: "#00FF00" }),
    );

    await applyTeamBranding("lambeth", "acct_abc");

    expect(mockAccountsUpdate).not.toHaveBeenCalled();
  });

  it("reports, rather than throws, if Stripe refuses the update", async () => {
    mockAccountsRetrieve.mockResolvedValue(buildAccount({}));
    const error = new Error("not permitted");
    mockAccountsUpdate.mockRejectedValue(error);

    await expect(
      applyTeamBranding("lambeth", "acct_abc"),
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
