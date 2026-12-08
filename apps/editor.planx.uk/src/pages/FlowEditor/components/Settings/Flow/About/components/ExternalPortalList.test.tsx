import { ComponentType as TYPES } from "@opensystemslab/planx-core/types";
import { act, screen } from "@testing-library/react";
import { graphql, HttpResponse } from "msw";
import type { FullStore } from "pages/FlowEditor/lib/store";
import { useStore } from "pages/FlowEditor/lib/store";
import server from "test/mockServer";
import { setup } from "test/utils";

import ExternalPortalList from "./ExternalPortalList";

const { getState, setState } = useStore;
let initialState: FullStore;

// The flow graph is loaded, but the editor graph has never been rendered
const flowWithExternalPortals = {
  _root: { edges: ["folder"] },
  folder: {
    type: TYPES.InternalPortal,
    data: { text: "Folder" },
    edges: ["portalInFolder"],
  },
  portalInFolder: { type: TYPES.ExternalPortal, data: { flowId: "abc" } },
};

const externalPortalsHandler = graphql.query(
  "GetExternalPortals",
  ({ variables }) =>
    HttpResponse.json({
      data: {
        externalPortals: variables.ids.includes("abc")
          ? [
              {
                __typename: "flows",
                id: "abc",
                name: "Portal 1",
                slug: "portal-one",
                team: { __typename: "teams", slug: "my-team" },
              },
            ]
          : [],
      },
    }),
);

describe("About page nested flows list", () => {
  beforeAll(() => (initialState = getState()));

  beforeEach(() => server.use(externalPortalsHandler));

  afterEach(() => act(() => setState(initialState)));

  it("lists nested flows from the flow graph, including those inside folders", async () => {
    act(() => setState({ flow: flowWithExternalPortals }));

    const { user } = await setup(<ExternalPortalList />);
    await user.click(screen.getByRole("button", { name: "Show nested flows" }));

    const link = await screen.findByRole("link", {
      name: "my-team / portal-one",
    });
    expect(link).toHaveAttribute("href", "/app/my-team/portal-one");
  });

  it("shows an empty state when the flow has no nested flows", async () => {
    act(() => setState({ flow: { _root: { edges: [] } } }));

    const { user } = await setup(<ExternalPortalList />);
    await user.click(screen.getByRole("button", { name: "Show nested flows" }));

    expect(
      await screen.findByText("This flow does not have any nested flows."),
    ).toBeInTheDocument();
  });
});
