import { act, screen } from "@testing-library/react";
import { graphql, HttpResponse } from "msw";
import type { FullStore } from "pages/FlowEditor/lib/store";
import { useStore } from "pages/FlowEditor/lib/store";
import server from "test/mockServer";
import { setup } from "test/utils";

import Boundary from ".";

const { getState, setState } = useStore;
let initialState: FullStore;

const teamSettingsHandler = graphql.query("GetTeamSettings", () =>
  HttpResponse.json({
    data: {
      teams: [
        {
          id: 1,
          settings: {
            id: 1,
            boundaryUrl: "https://www.planning.data.gov.uk/entity/1234567",
            boundaryBBox: null,
          },
        },
      ],
    },
  }),
);

describe("Boundary", () => {
  beforeAll(() => (initialState = getState()));

  beforeEach(() => server.use(teamSettingsHandler));

  afterEach(() => act(() => setState(initialState)));

  it("lets a standard team edit the boundary URL", async () => {
    setState({ teamId: 1, teamSlug: "lambeth" });

    await setup(<Boundary />);

    expect(await screen.findByLabelText("Boundary URL")).toBeInTheDocument();
    expect(screen.getByTestId("settings-submit-button")).toBeInTheDocument();
  });

  it.each(["strategic-and-local-plan", "tewkesbury"])(
    "shows a read-only joint boundary for the SLP team '%s'",
    async (teamSlug) => {
      setState({ teamId: 1, teamSlug });

      await setup(<Boundary />);

      expect(
        await screen.findByText(/share a Strategic and Local Plan/),
      ).toBeInTheDocument();
      expect(screen.queryByLabelText("Boundary URL")).not.toBeInTheDocument();
      expect(
        screen.queryByTestId("settings-submit-button"),
      ).not.toBeInTheDocument();
    },
  );
});
