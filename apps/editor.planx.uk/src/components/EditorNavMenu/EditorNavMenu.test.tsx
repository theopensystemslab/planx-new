import type { User } from "@opensystemslab/planx-core/types";
import * as TanStackRouter from "@tanstack/react-router";
import { within } from "@testing-library/react";
import { getUserRoleForTeam } from "pages/FlowEditor/lib/store/user";
import { mockUserWithRole } from "test/mockUser";
import { setup } from "test/utils";
import { vi } from "vitest";

import EditorNavMenu from "./EditorNavMenu";

vi.mock("@tanstack/react-router", async () => {
  const actual = await vi.importActual("@tanstack/react-router");
  return {
    ...actual,
    useLocation: vi.fn(),
    useNavigate: vi.fn(() => vi.fn()),
    useParams: vi.fn(() => ({})),
    useMatch: vi.fn(),
    useLoaderData: vi.fn(() => ({ teams: [] })),
  };
});

const mockUseLocation = vi.mocked(TanStackRouter.useLocation);

let mockAnalyticsLink: string | undefined = undefined;
const mockGetTeam = vi.fn();
const mockSetIsNavMenuVisible = vi.fn();

let mockUser: User = {
  firstName: "Test",
  lastName: "User",
  isPlatformAdmin: false,
  isAnalyst: false,
  teams: [],
  id: 123,
  email: "test@example.com",
  defaultTeamId: 1,
};

vi.mock("pages/FlowEditor/lib/store", async () => ({
  useStore: vi.fn((selector) =>
    selector({
      getUserRole: vi.fn(),
      getTeam: mockGetTeam,
      setIsNavMenuVisible: mockSetIsNavMenuVisible,
      canUserEditTeam: vi.fn(() => true),
      user: mockUser,
    }),
  ),
}));

vi.mock("hooks/analyticsLinks/useFlowAnalyticsLink", () => ({
  useFlowAnalyticsLink: vi.fn(() => mockAnalyticsLink),
}));

/**
 * Helper to manage route context across test setups
 */
const setRouteContext = (
  pathname: string,
  routeIds: string[],
  params: Record<string, string> = {},
) => {
  mockUseLocation.mockReturnValue({
    pathname,
  } as TanStackRouter.ParsedLocation);

  vi.spyOn(TanStackRouter, "useMatches").mockReturnValue(
    routeIds.map(
      (id) =>
        ({ routeId: id }) as TanStackRouter.RouteMatch<
          unknown,
          unknown,
          unknown,
          unknown,
          unknown,
          unknown,
          unknown
        >,
    ),
  );
  vi.spyOn(TanStackRouter, "useParams").mockReturnValue(params);

  // Mirror the $team route's context, which resolves the user's role for the team
  vi.spyOn(TanStackRouter, "useMatch").mockImplementation(((opts: {
    select: (match: unknown) => unknown;
  }) =>
    params.team
      ? opts.select({
          context: { role: getUserRoleForTeam(mockUser, params.team) },
        })
      : undefined) as typeof TanStackRouter.useMatch);
};

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
  mockAnalyticsLink = undefined;
});

describe("globalLayoutRoutes", () => {
  beforeEach(() => {
    setRouteContext("/", ["app"]);
  });

  it("shows menu for teamEditors (only 1 accessible route)", async () => {
    mockUser = mockUserWithRole("teamEditor");

    const { getAllByRole } = await setup(<EditorNavMenu />);
    const menuItems = getAllByRole("listitem");
    expect(menuItems).toHaveLength(1);
    expect(within(menuItems[0]).getByText("Select a team")).toBeInTheDocument();
  });

  it("displays for platformAdmins", async () => {
    mockUser = mockUserWithRole("platformAdmin");

    const { getAllByRole } = await setup(<EditorNavMenu />);
    const menuItems = getAllByRole("listitem");
    expect(menuItems).toHaveLength(4);
    expect(within(menuItems[0]).getByText("Select a team")).toBeInTheDocument();
  });
});

describe("teamLayoutRoutes", () => {
  beforeEach(() => {
    setRouteContext("/test-team", ["app", "app/$team"], { team: "test-team" });
    mockGetTeam.mockReturnValue({ settings: { referenceCode: null } });
    // Dashboard nav item is only shown in production
    vi.stubEnv("VITE_APP_ENV", "production");
  });

  it("only displays the external link routes for teamViewers", async () => {
    mockUser = mockUserWithRole("teamViewer");

    const { queryAllByRole, getByRole, user } = await setup(<EditorNavMenu />);
    expect(queryAllByRole("listitem")).toHaveLength(5);
    expect(queryAllByRole("listitem")[0]).toHaveTextContent("Dashboard");

    await user.click(getByRole("button", { name: "Data" }));
    expect(getByRole("button", { name: /Planning Data/ })).toBeInTheDocument();
    expect(
      getByRole("button", { name: /Local Planning Services/ }),
    ).toBeInTheDocument();
  });

  it("displays for teamEditors", async () => {
    mockUser = mockUserWithRole("teamEditor");

    const { getAllByRole } = await setup(<EditorNavMenu />);
    const menuItems = getAllByRole("listitem");
    expect(menuItems).toHaveLength(6);
    expect(within(menuItems[0]).getByText("Dashboard")).toBeInTheDocument();
  });

  it("displays for platformAdmins", async () => {
    mockUser = mockUserWithRole("platformAdmin");

    const { getAllByRole, getByRole, user } = await setup(<EditorNavMenu />);
    expect(getAllByRole("listitem")).toHaveLength(6);
    expect(getAllByRole("listitem")[0]).toHaveTextContent("Dashboard");

    await user.click(getByRole("button", { name: "Settings" }));
    expect(getByRole("link", { name: /Team settings/ })).toHaveAttribute(
      "href",
      "/app/test-team/settings",
    );
  });

  it("hides Dashboard outside of production", async () => {
    mockUser = mockUserWithRole("platformAdmin");
    vi.stubEnv("VITE_APP_ENV", "staging");

    const { getAllByRole, queryByText } = await setup(<EditorNavMenu />);
    expect(getAllByRole("listitem")).toHaveLength(5);
    expect(queryByText("Dashboard")).not.toBeInTheDocument();
  });

  it("displays subtitles for sections", async () => {
    mockUser = mockUserWithRole("platformAdmin");

    const { getByText } = await setup(<EditorNavMenu />);
    expect(getByText("Settings")).toBeInTheDocument();
    expect(getByText("Data")).toBeInTheDocument();
    expect(getByText("Documentation")).toBeInTheDocument();
  });
});

describe("teamPlanningDataRoute", () => {
  beforeEach(() => {
    setRouteContext("/test-team", ["app", "app/$team"], { team: "test-team" });
  });

  it("is disabled without a reference code", async () => {
    mockGetTeam.mockReturnValue({ settings: { referenceCode: null } });

    const { getByRole, user } = await setup(<EditorNavMenu />);
    await user.click(getByRole("button", { name: "Data" }));
    expect(getByRole("button", { name: /Planning Data/ })).toBeDisabled();
  });

  it("is enabled with a reference code", async () => {
    mockGetTeam.mockReturnValue({ settings: { referenceCode: "TEST" } });

    const { getByRole, user } = await setup(<EditorNavMenu />);
    await user.click(getByRole("button", { name: "Data" }));
    const link = getByRole("link", { name: /Planning Data/ });
    expect(link).toHaveAttribute(
      "href",
      "https://submit.planning.data.gov.uk/organisations/local-authority:TEST",
    );
    expect(link).toHaveAttribute("target", "_blank");
  });
});

describe("flowLayoutRoutes", () => {
  beforeEach(() => {
    setRouteContext(
      "/test-team/test-flow",
      ["app", "app/$team", "app/$team/$flow"],
      {
        team: "test-team",
        flow: "test-flow",
      },
    );
  });

  it("displays for teamEditors", async () => {
    mockUser = mockUserWithRole("teamEditor");

    const { getAllByRole, getByLabelText } = await setup(<EditorNavMenu />);
    const menuItems = getAllByRole("listitem");
    expect(menuItems).toHaveLength(5);
    expect(getByLabelText("Submissions")).toBeInTheDocument();
    expect(getByLabelText("Feedback")).toBeInTheDocument();
  });

  it("displays for platformAdmins", async () => {
    mockUser = mockUserWithRole("platformAdmin");

    const { getAllByRole, getByLabelText } = await setup(<EditorNavMenu />);
    const menuItems = getAllByRole("listitem");
    expect(menuItems).toHaveLength(5);
    expect(getByLabelText("Submissions")).toBeInTheDocument();
    expect(getByLabelText("Feedback")).toBeInTheDocument();
    expect(getByLabelText(/Analytics/)).toBeInTheDocument();
  });
});

describe("flowAnalyticsRoute", () => {
  beforeEach(() => {
    setRouteContext(
      "/test-team/test-flow",
      ["app", "app/$team", "app/$team/$flow"],
      {
        team: "test-team",
        flow: "test-flow",
      },
    );
  });

  it("is disabled without an analytics link", async () => {
    const { getByRole } = await setup(<EditorNavMenu />);
    expect(getByRole("button", { name: /Analytics/ })).toBeDisabled();
  });

  it("is enabled with an analytics link", async () => {
    mockAnalyticsLink = "https://link-to-metabase";

    const { getByRole } = await setup(<EditorNavMenu />);
    const link = getByRole("link", { name: /Analytics/ });
    expect(link).toHaveAttribute("href", "https://link-to-metabase");
    expect(link).toHaveAttribute("target", "_blank");
  });
});

describe("account menu", () => {
  beforeEach(() => {
    setRouteContext("/test-team/test-flow", ["app"], {
      team: "test-team",
      flow: "test-flow",
    });
    mockUser = mockUserWithRole("teamEditor");
  });

  it("displays avatar initials and toggle button", async () => {
    const { getByText, getByLabelText } = await setup(<EditorNavMenu />);
    expect(getByText("TU")).toBeInTheDocument();
    expect(getByLabelText("Toggle Menu")).toBeInTheDocument();
  });
});

describe("layout", () => {
  it("displays in a full mode on global routes", async () => {
    setRouteContext("/", ["app"]);
    mockUser = mockUserWithRole("platformAdmin");

    const { queryAllByRole, queryByLabelText, getByText } = await setup(
      <EditorNavMenu />,
    );
    const menuItems = queryAllByRole("listitem");

    // Tooltip not present
    expect(queryByLabelText("Select a team")).not.toBeInTheDocument();

    // Full text present
    expect(within(menuItems[0]).getByText("Select a team")).toBeInTheDocument();

    // Logo displays full text in non-compact mode
    expect(getByText("Plan✕")).toBeInTheDocument();
  });

  it("displays in a full mode on team routes", async () => {
    setRouteContext("/test-team", ["app", "app/$team"], { team: "test-team" });
    mockUser = mockUserWithRole("platformAdmin");
    mockGetTeam.mockReturnValue({ settings: { referenceCode: null } });
    // Dashboard nav item is only shown in production
    vi.stubEnv("VITE_APP_ENV", "production");

    const { queryAllByRole, queryByLabelText } = await setup(<EditorNavMenu />);
    const menuItems = queryAllByRole("listitem");

    // Tooltip not present
    expect(queryByLabelText("Dashboard")).not.toBeInTheDocument();

    // Full text present
    expect(within(menuItems[0]).getByText("Dashboard")).toBeInTheDocument();
  });

  it("displays in a compact mode on flow routes", async () => {
    setRouteContext(
      "/test-team/test-flow",
      ["app", "app/$team", "app/$team/$flow"],
      {
        team: "test-team",
        flow: "test-flow",
      },
    );
    mockUser = mockUserWithRole("platformAdmin");

    const { queryAllByRole, getByLabelText } = await setup(<EditorNavMenu />);
    const menuItems = queryAllByRole("listitem");

    // Tooltip present
    expect(getByLabelText("Submissions")).toBeInTheDocument();

    // Full text present
    expect(
      within(menuItems[0]).queryByText("Submissions"),
    ).not.toBeInTheDocument();
  });
});
