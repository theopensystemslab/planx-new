import Stripe from "stripe";
import type { Mock } from "vitest";

import { stripe } from "../client.js";
import { getAccountBranding, getColourBranding } from "./branding.js";

vi.mock("../client.js", () => ({
  stripe: { files: { retrieve: vi.fn() } },
}));

const mockFilesRetrieve = stripe.files.retrieve as unknown as Mock;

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
        primary_color: null,
        secondary_color: null,
        ...branding,
      },
    },
  }) as unknown as Stripe.Account;

const noSuchFile = () =>
  new Stripe.errors.StripeInvalidRequestError({
    message: "No such file upload",
  });

afterEach(() => {
  mockFilesRetrieve.mockReset();
});

describe("getColourBranding", () => {
  it.each([
    {
      value: "#0B0C0C",
      expected: { status: "custom", value: "#0B0C0C" },
    },
    {
      value: "#525F7F",
      expected: { status: "default", value: "#525F7F" },
    },
    { value: null, expected: { status: "missing", value: null } },
  ])("returns $expected.status for $value", ({ value, expected }) => {
    expect(getColourBranding(value, "#525f7f")).toEqual(expected);
  });
});

describe("getAccountBranding", () => {
  it("returns custom for a logo, icon and colours set on the account", async () => {
    mockFilesRetrieve.mockResolvedValue({ id: "file_x" });

    await expect(
      getAccountBranding(
        buildAccount({
          logo: "file_logo",
          icon: "file_icon",
          primary_color: "#0B0C0C",
          secondary_color: "#1D70B8",
        }),
      ),
    ).resolves.toEqual({
      logo: "custom",
      icon: "custom",
      primaryColour: { status: "custom", value: "#0B0C0C" },
      secondaryColour: { status: "custom", value: "#1D70B8" },
    });
    expect(mockFilesRetrieve).toHaveBeenCalledWith("file_logo", undefined, {
      stripeAccount: "acct_abc",
    });
    expect(mockFilesRetrieve).toHaveBeenCalledWith("file_icon", undefined, {
      stripeAccount: "acct_abc",
    });
  });

  it("treats a logo which isn't on the connected account as the inherited PlanX logo", async () => {
    mockFilesRetrieve.mockRejectedValue(noSuchFile());

    const branding = await getAccountBranding(
      buildAccount({ logo: "file_platform_logo" }),
    );

    expect(branding.logo).toBe("default");
  });

  it("treats Stripe's default colours as default", async () => {
    const branding = await getAccountBranding(
      buildAccount({ primary_color: "#525f7f", secondary_color: "#0074D4" }),
    );

    expect(branding.primaryColour).toEqual({
      status: "default",
      value: "#525f7f",
    });
    expect(branding.secondaryColour).toEqual({
      status: "default",
      value: "#0074D4",
    });
  });

  it("returns missing for branding which isn't set, without looking up files", async () => {
    await expect(getAccountBranding(buildAccount({}))).resolves.toEqual({
      logo: "missing",
      icon: "missing",
      primaryColour: { status: "missing", value: null },
      secondaryColour: { status: "missing", value: null },
    });
    expect(mockFilesRetrieve).not.toHaveBeenCalled();
  });

  it("rethrows other errors looking up branding files", async () => {
    mockFilesRetrieve.mockRejectedValue(new Error("Stripe is down"));

    await expect(
      getAccountBranding(buildAccount({ logo: "file_x" })),
    ).rejects.toThrow("Stripe is down");
  });
});
