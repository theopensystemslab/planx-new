import ArticleIcon from "@mui/icons-material/Article";
import MapIcon from "@mui/icons-material/Map";
import PaletteIcon from "@mui/icons-material/Palette";
import { linkOptions } from "@tanstack/react-router";
import { setup } from "test/utils";
import { vi } from "vitest";

import SettingsLayout, { type SettingsLink } from "./SettingsLayout";

const { mockMatchRoute } = vi.hoisted(() => ({
  mockMatchRoute: vi.fn(),
}));

vi.mock("@tanstack/react-router", async () => {
  const actual = await vi.importActual("@tanstack/react-router");
  return {
    ...actual,
    useMatchRoute: vi.fn(() => mockMatchRoute),
  };
});

/** Mock the current route, so only the link to `activeTo` matches */
const setActiveRoute = (activeTo: string | undefined) =>
  mockMatchRoute.mockImplementation(({ to }: { to: string }) =>
    to === activeTo ? {} : false,
  );

const team = "test-team";

const settingsLinks: SettingsLink[] = [
  {
    label: "Contact information",
    link: linkOptions({ to: "/app/$team/settings/contact", params: { team } }),
    icon: ArticleIcon,
  },
  {
    label: "GIS data",
    link: linkOptions({ to: "/app/$team/settings/gis-data", params: { team } }),
    icon: MapIcon,
  },
  {
    label: "Design",
    link: linkOptions({ to: "/app/$team/settings/design", params: { team } }),
    icon: PaletteIcon,
    condition: false,
  },
];

const renderLayout = () =>
  setup(
    <SettingsLayout title="Team settings" settingsLinks={settingsLinks}>
      <p>Settings content</p>
    </SettingsLayout>,
  );

afterEach(() => {
  vi.clearAllMocks();
});

describe("SettingsLayout", () => {
  it("renders each settings link as a link with a resolved href", async () => {
    setActiveRoute("/app/$team/settings/contact");
    const { getByRole } = await renderLayout();

    expect(getByRole("tab", { name: "Contact information" })).toHaveAttribute(
      "href",
      "/app/test-team/settings/contact",
    );
    expect(getByRole("tab", { name: "GIS data" })).toHaveAttribute(
      "href",
      "/app/test-team/settings/gis-data",
    );
  });

  it("hides links whose condition is false", async () => {
    setActiveRoute("/app/$team/settings/contact");
    const { queryByRole } = await renderLayout();

    expect(queryByRole("tab", { name: "Design" })).not.toBeInTheDocument();
  });

  it("marks the link for the current route as active", async () => {
    setActiveRoute("/app/$team/settings/gis-data");
    const { getByRole } = await renderLayout();

    const activeTab = getByRole("tab", { name: "GIS data" });
    const inactiveTab = getByRole("tab", { name: "Contact information" });

    expect(activeTab).toHaveAttribute("aria-selected", "true");
    expect(activeTab).toHaveAttribute("aria-current", "page");
    expect(inactiveTab).toHaveAttribute("aria-selected", "false");
    expect(inactiveTab).not.toHaveAttribute("aria-current");
    expect(mockMatchRoute).toHaveBeenCalledWith(
      expect.objectContaining({ fuzzy: true }),
    );
  });

  it("falls back to the first link when no route matches", async () => {
    setActiveRoute(undefined);
    const { getByRole } = await renderLayout();

    expect(getByRole("tab", { name: "Contact information" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("renders its children", async () => {
    setActiveRoute("/app/$team/settings/contact");
    const { getByText } = await renderLayout();

    expect(getByText("Settings content")).toBeInTheDocument();
  });
});
