import { graphql, HttpResponse } from "msw";
import { useStore } from "pages/FlowEditor/lib/store";
import server from "test/mockServer";

import { getExternalPortals } from "./queryUtils";

const { setState } = useStore;

const mockFlows = [
  {
    id: "a",
    slug: "is-copiable",
    name: "Is copiable",
    isTemplate: false,
    canCreateFromCopy: true,
    isPattern: false,
    isService: false,
    team: { slug: "my-team", name: "My Team" },
  },
  {
    id: "b",
    slug: "not-copiable",
    name: "Not copiable",
    isTemplate: false,
    canCreateFromCopy: false,
    isPattern: false,
    isService: false,
    team: { slug: "other-team", name: "Other Team" },
  },
  {
    id: "c",
    slug: "is-source-template",
    name: "Is source template",
    isTemplate: true,
    canCreateFromCopy: false,
    isPattern: false,
    isService: false,
    team: { slug: "other-team", name: "Other Team" },
  },
  {
    id: "d",
    slug: "current-flow",
    name: "Current flow",
    isTemplate: false,
    canCreateFromCopy: false,
    isPattern: false,
    isService: false,
    team: { slug: "my-team", name: "My Team" },
  },
  {
    id: "e",
    slug: "is-pattern",
    name: "Is pattern",
    isTemplate: false,
    canCreateFromCopy: false,
    isPattern: true,
    isService: false,
    team: { slug: "other-team", name: "Other Team" },
  },
  {
    id: "f",
    slug: "is-service",
    name: "Is service",
    isTemplate: false,
    canCreateFromCopy: false,
    isPattern: false,
    isService: true,
    team: { slug: "other-team", name: "Other Team" },
  },
];

const getFlowsHandler = graphql.query("GetFlows", () =>
  HttpResponse.json({ data: { flows: mockFlows } }),
);

beforeEach(() => {
  server.use(getFlowsHandler);
  setState({ jwt: "test-jwt", user: { isPlatformAdmin: false } as any });
});

describe("getExternalPortals", () => {
  it("shows copiable flows, exludes non-copiable flows", async () => {
    const result = await getExternalPortals("my-team", "current-flow");
    expect(result.map((f) => f.slug)).toContain("is-copiable");
    expect(result.map((f) => f.slug)).not.toContain("not-copiable");
  });

  it("excludes source templates", async () => {
    const result = await getExternalPortals("my-team", "current-flow");
    expect(result.map((f) => f.slug)).not.toContain("is-source-template");
  });

  it("excludes patterns", async () => {
    const result = await getExternalPortals("my-team", "current-flow");
    expect(result.map((f) => f.slug)).not.toContain("is-pattern");
  });

  it("excludes the flow I am currently editing", async () => {
    const result = await getExternalPortals("my-team", "current-flow");
    expect(result.map((f) => f.slug)).not.toContain("current-flow");
  });

  it("excludes services", async () => {
    const result = await getExternalPortals("my-team", "current-flow");
    expect(result.map((f) => f.slug)).not.toContain("is-service");
  });
});
