import { setup } from "test/utils";
import { vi } from "vitest";

import TeamSelect from "./TeamSelect";

const { mockTeams, mockCanUserEditTeam } = vi.hoisted(() => ({
  mockTeams: [
    { id: 1, slug: "team-a", name: "Team A", theme: {}, settings: {} },
    { id: 2, slug: "team-b", name: "Team B", theme: {}, settings: {} },
  ],
  mockCanUserEditTeam: (slug: string) => slug === "team-a",
}));

vi.mock("@tanstack/react-router", async () => {
  const actual = await vi.importActual("@tanstack/react-router");
  return {
    ...actual,
    useLoaderData: vi.fn(() => ({ teams: mockTeams })),
  };
});

vi.mock("pages/FlowEditor/lib/store", async () => ({
  useStore: vi.fn((selector) =>
    selector({ canUserEditTeam: mockCanUserEditTeam }),
  ),
}));

describe("TeamSelect", () => {
  it("renders each team as a focusable link", async () => {
    const { getByRole, user } = await setup(
      <TeamSelect currentTeamSlug="team-a" />,
    );

    await user.click(getByRole("button", { name: /Team A/ }));

    const teamA = getByRole("link", { name: "Team A" });
    const teamB = getByRole("link", { name: "Team B" });

    expect(teamA).toHaveAttribute("href", "/app/team-a");
    expect(teamA).toHaveAttribute("aria-current", "page");
    expect(teamB).toHaveAttribute("href", "/app/team-b");
    expect(teamB).not.toHaveAttribute("aria-current");

    teamA.focus();
    await user.tab();
    expect(teamB).toHaveFocus();
  });
});
