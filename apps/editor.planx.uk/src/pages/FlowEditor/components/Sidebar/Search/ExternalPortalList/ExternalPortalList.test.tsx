import { ComponentType as TYPES } from "@opensystemslab/planx-core/types";
import { act, waitFor } from "@testing-library/react";
import { graphql, HttpResponse } from "msw";
import type { FullStore } from "pages/FlowEditor/lib/store";
import { useStore } from "pages/FlowEditor/lib/store";
import server from "test/mockServer";
import { setup } from "test/utils";
import { axe } from "vitest-axe";

import Search from "..";
import { flow } from "../mocks/simple";
import { VirtuosoWrapper } from "../testUtils";

const { getState, setState } = useStore;
let initialState: FullStore;

const flowWithExternalPortals = {
  ...flow,
  portalNodeOne: { type: TYPES.ExternalPortal, data: { flowId: "abc" } },
  portalNodeTwo: { type: TYPES.ExternalPortal, data: { flowId: "def" } },
};

const externalPortalsHandler = graphql.query("GetExternalPortals", () =>
  HttpResponse.json({
    data: {
      externalPortals: [
        {
          __typename: "flows",
          id: "abc",
          name: "Portal 1",
          slug: "portalOne",
          team: { __typename: "teams", slug: "myTeam" },
        },
        {
          __typename: "flows",
          id: "def",
          name: "Portal 2",
          slug: "portalTwo",
          team: { __typename: "teams", slug: "myTeam" },
        },
      ],
    },
  }),
);

beforeAll(() => (initialState = getState()));

beforeEach(() => {
  server.use(externalPortalsHandler);
  act(() => setState({ flow: flowWithExternalPortals }));
});

afterEach(() => act(() => setState(initialState)));

it("does not display if there are no external portals in the flow", async () => {
  act(() => setState({ flow }));

  const { getByLabelText, queryByTestId, findByText, user } = await setup(
    <VirtuosoWrapper>
      <Search />
    </VirtuosoWrapper>,
  );

  await user.type(getByLabelText("Search this flow"), "ind");
  await findByText(/results?:|No matches found/);

  expect(queryByTestId("searchExternalPortalList")).not.toBeInTheDocument();
});

it("does not display if there is no search term provided", async () => {
  const { queryByTestId } = await setup(
    <VirtuosoWrapper>
      <Search />
    </VirtuosoWrapper>,
  );

  expect(queryByTestId("searchExternalPortalList")).not.toBeInTheDocument();
});

it("displays a list of external portals if present in the flow, and a search term is provided", async () => {
  const { findByTestId, getByText, getByLabelText, user } = await setup(
    <VirtuosoWrapper>
      <Search />
    </VirtuosoWrapper>,
  );

  await user.type(getByLabelText("Search this flow"), "ind");

  const externalPortalList = await findByTestId("searchExternalPortalList");

  expect(externalPortalList).toBeInTheDocument();
  expect(getByText("myTeam / portalOne")).toBeInTheDocument();
  expect(getByText("myTeam / portalTwo")).toBeInTheDocument();
});

it("allows users to navigate to the external portals", async () => {
  const { findAllByRole, getByLabelText, user } = await setup(
    <VirtuosoWrapper>
      <Search />
    </VirtuosoWrapper>,
  );

  await user.type(getByLabelText("Search this flow"), "ind");

  const [first, second] = await findAllByRole("link");
  expect(first).toHaveAttribute("href", "/app/myTeam/portalOne");
  expect(second).toHaveAttribute("href", "/app/myTeam/portalTwo");
});

it("should not have any accessibility violations on initial load", async () => {
  const { container, getByLabelText, user, findByTestId } = await setup(
    <VirtuosoWrapper>
      <Search />
    </VirtuosoWrapper>,
  );

  await user.type(getByLabelText("Search this flow"), "ind");
  await waitFor(() => findByTestId("searchExternalPortalList"));

  const results = await axe(container);
  expect(results).toHaveNoViolations();
});
