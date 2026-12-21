import { ComponentType } from "@opensystemslab/planx-core/types";
import supertest from "supertest";

import app from "../../../server.js";
import { queryMock } from "../../../tests/graphqlQueryMock.js";
import { mockIsTokenRevokedQuery } from "../../../tests/setup/graphQL.js";
import type { Flow } from "../../../types.js";

/**
 * Describes what happens today when a council customises a templated folder
 * and the source template is then published again
 *
 * Each test runs one full sync cycle through the two real webhooks -
 *   1. The council edits its templated flow, and `update-templated-flow-edits` records the edits
 *   2. The source is published, and `update-templated-flow` merges the edits onto the new source
 */

const SOURCE_FLOW_ID = "source-flow-id";
const TEMPLATED_FLOW_ID = "templated-flow-id";

type FlowData = Flow["data"];

const content = (text: string) => ({
  type: ComponentType.Content,
  data: { content: text },
});

const customisableFolder = (edges: string[]) => ({
  type: ComponentType.InternalPortal,
  data: { text: "Local requirements", isTemplatedNode: true },
  edges,
});

/** Source v1 - a customisable folder that contains two source nodes, A and B */
const sourceV1 = (): FlowData => ({
  _root: { edges: ["Intro", "Folder"] },
  Intro: content("Intro"),
  Folder: customisableFolder(["A", "B"]),
  A: content("A"),
  B: content("B"),
});

const resetMocks = () => {
  queryMock.reset();
  queryMock.mockQuery(mockIsTokenRevokedQuery);
};

const variablesOf = (operationName: string) =>
  queryMock.getCalls().find((call) => call.id === operationName)?.variables;

/**
 * Step 1: the council has edited its flow, so Hasura sends the new `flows.data` to the API
 * Returns the edits the API writes to `templated_flow_edits` ({} if it writes nothing)
 */
const recordCouncilEdits = async ({
  publishedSource,
  councilFlow,
}: {
  publishedSource: FlowData;
  councilFlow: FlowData;
}): Promise<FlowData> => {
  resetMocks();
  queryMock.mockQuery({
    name: "GetMostRecentPublishedFlow",
    matchOnVariables: false,
    data: { flow: { publishedFlows: [{ data: publishedSource }] } },
  });
  queryMock.mockQuery({
    name: "UpsertTemplatedFlowEdits",
    matchOnVariables: false,
    data: { insert_templated_flow_edits_one: { id: 1 } },
  });

  await supertest(app)
    .post("/webhooks/hasura/update-templated-flow-edits")
    .set({ Authorization: process.env.HASURA_PLANX_API_KEY! })
    .send({
      createdAt: new Date().toISOString(),
      payload: {
        flowId: TEMPLATED_FLOW_ID,
        templatedFrom: SOURCE_FLOW_ID,
        data: councilFlow,
      },
    })
    .expect(200);

  return variablesOf("UpsertTemplatedFlowEdits")?.data ?? {};
};

/**
 * Step 2: the source is published, so Hasura calls the API for this templated flow
 * Returns the `flows.data` the API writes to the templated flow
 */
const pushSourceUpdate = async ({
  source,
  edits,
}: {
  source: FlowData;
  edits: FlowData;
}): Promise<FlowData> => {
  resetMocks();
  queryMock.mockQuery({
    name: "GetFlowData",
    variables: { id: SOURCE_FLOW_ID },
    data: {
      flow: {
        data: source,
        teamId: 1,
        publishedFlows: [{ data: source, summary: "v2", publisherId: 1 }],
      },
    },
  });
  queryMock.mockQuery({
    name: "GetFlowData",
    variables: { id: TEMPLATED_FLOW_ID },
    data: { flow: { data: {}, teamId: 2, publishedFlows: [] } },
  });
  queryMock.mockQuery({
    name: "GetTemplatedFlowEdits",
    matchOnVariables: false,
    data: { edits: [{ data: edits }] },
  });
  queryMock.mockQuery({
    name: "UpdateTemplatedFlowTransaction",
    matchOnVariables: false,
    data: { flow: { data: {} }, comment: { id: 1 }, notification: { id: 1 } },
  });

  await supertest(app)
    .post(`/flows/${SOURCE_FLOW_ID}/update-templated-flow/${TEMPLATED_FLOW_ID}`)
    .set({ Authorization: process.env.HASURA_PLANX_API_KEY! })
    .send({
      payload: {
        sourceFlowId: SOURCE_FLOW_ID,
        templatedFlowId: TEMPLATED_FLOW_ID,
      },
    })
    .expect(200);

  return variablesOf("UpdateTemplatedFlowTransaction")?.data;
};

/** One full sync cycle - record the council's edits against v1, then push v2 */
const syncCycle = async ({
  councilFlow,
  nextSource,
}: {
  councilFlow: FlowData;
  nextSource: FlowData;
}) => {
  const edits = await recordCouncilEdits({
    publishedSource: sourceV1(),
    councilFlow,
  });
  const result = await pushSourceUpdate({ source: nextSource, edits });
  return { edits, result };
};

/** The council added node X to the end of the folder */
const councilAddedX = (): FlowData => ({
  ...sourceV1(),
  Folder: customisableFolder(["A", "B", "X"]),
  X: content("X"),
});

/** Ids of nodes that some edge points to, but that do not exist */
const danglingEdges = (flow: FlowData) =>
  Object.values(flow)
    .flatMap((node) => node.edges ?? [])
    .filter((nodeId) => !flow[nodeId]);

/** Ids of nodes (other than `_root`) that have no component type */
const nodesWithoutType = (flow: FlowData) =>
  Object.entries(flow)
    .filter(([nodeId, node]) => nodeId !== "_root" && node.type === undefined)
    .map(([nodeId]) => nodeId);

describe("how council edits are recorded", () => {
  it("stores the folder's whole child list, not only the change", async () => {
    const edits = await recordCouncilEdits({
      publishedSource: sourceV1(),
      councilFlow: councilAddedX(),
    });

    expect(edits).toEqual({
      Folder: { edges: ["A", "B", "X"] },
      X: content("X"),
    });
  });

  it("never stores `_root`, even when the council flow's root differs from the source", async () => {
    const councilFlow: FlowData = {
      ...councilAddedX(),
      _root: { edges: ["Folder", "Intro"] },
    };

    const edits = await recordCouncilEdits({
      publishedSource: sourceV1(),
      councilFlow,
    });

    expect(edits).not.toHaveProperty("_root");
  });
});

describe("council changes to a customisable folder, with no source change", () => {
  it("keeps a node the council added", async () => {
    const { result } = await syncCycle({
      councilFlow: councilAddedX(),
      nextSource: sourceV1(),
    });

    expect(result.Folder.edges).toEqual(["A", "B", "X"]);
    expect(result.X).toEqual(content("X"));
  });

  it("keeps a source node removed after the council removes it", async () => {
    const councilFlow: FlowData = {
      ...sourceV1(),
      Folder: customisableFolder(["A"]),
    };
    delete councilFlow.B;

    const { result } = await syncCycle({
      councilFlow,
      nextSource: sourceV1(),
    });

    expect(result.Folder.edges).toEqual(["A"]);
    expect(result).not.toHaveProperty("B");
  });

  it("keeps the council's order", async () => {
    const councilFlow: FlowData = {
      ...sourceV1(),
      Folder: customisableFolder(["B", "A"]),
    };

    const { result } = await syncCycle({
      councilFlow,
      nextSource: sourceV1(),
    });

    expect(result.Folder.edges).toEqual(["B", "A"]);
  });
});

describe("source changes inside a customisable folder", () => {
  it("adds a new source node when the council has not changed the folder's children", async () => {
    // The council only edited the content of A, so the folder's child list is not in the edits
    const councilFlow: FlowData = { ...sourceV1(), A: content("A (council)") };
    const sourceV2: FlowData = {
      ...sourceV1(),
      Folder: customisableFolder(["A", "B", "C"]),
      C: content("C"),
    };

    const { result } = await syncCycle({ councilFlow, nextSource: sourceV2 });

    expect(result.Folder.edges).toEqual(["A", "B", "C"]);
    expect(result.A).toEqual(content("A (council)"));
    expect(result.C).toEqual(content("C"));
  });

  /**
   * Bug: The source node C is lost
   * Cause: the council's stored child list [A, B, X] replaces the source's list [A, B, C], so the merge deletes C as an orphan
   * Question: Where should C go relative to X?
   */
  it.fails(
    "keeps both nodes when the source and the council each add a node to the folder",
    async () => {
      const sourceV2: FlowData = {
        ...sourceV1(),
        Folder: customisableFolder(["A", "B", "C"]),
        C: content("C"),
      };

      const { result } = await syncCycle({
        councilFlow: councilAddedX(),
        nextSource: sourceV2,
      });

      expect(result.Folder.edges).toEqual(
        expect.arrayContaining(["A", "B", "C", "X"]),
      );
      expect(result.C).toEqual(content("C"));
    },
  );

  it("updates the content of a source node in the folder", async () => {
    const sourceV2: FlowData = { ...sourceV1(), A: content("A v2") };

    const { result } = await syncCycle({
      councilFlow: councilAddedX(),
      nextSource: sourceV2,
    });

    expect(result.A).toEqual(content("A v2"));
    expect(result.Folder.edges).toEqual(["A", "B", "X"]);
  });

  it("moves a source node out of the folder", async () => {
    const sourceV2: FlowData = {
      ...sourceV1(),
      _root: { edges: ["Intro", "Folder", "Other"] },
      Folder: customisableFolder(["A"]),
      Other: {
        type: ComponentType.InternalPortal,
        data: { text: "Other" },
        edges: ["B"],
      },
    };

    const { result } = await syncCycle({
      councilFlow: councilAddedX(),
      nextSource: sourceV2,
    });

    expect(result.Folder.edges).toEqual(["A", "X"]);
    expect(result.Other.edges).toEqual(["B"]);
  });

  /**
   * Bug: A corrupted node. The folder keeps an edge to B, but B does not exist
   * Cause: B is not in the source any more, so the merge treats B as a node that the council added, and keeps its edge
   * Symptom: planx-core throws `Referenced node edge "B" not found`
   */
  it.fails(
    "removes a source node from the folder when the source deletes it and the council has added a node",
    async () => {
      const sourceV2: FlowData = {
        ...sourceV1(),
        Folder: customisableFolder(["A"]),
      };
      delete sourceV2.B;

      const { result } = await syncCycle({
        councilFlow: councilAddedX(),
        nextSource: sourceV2,
      });

      expect(danglingEdges(result)).toEqual([]);
      expect(result.Folder.edges).toEqual(["A", "X"]);
    },
  );

  it("removes a source node that the council edited when the source deletes it, and the council has not changed the folder's children", async () => {
    const councilFlow: FlowData = { ...sourceV1(), B: content("B (council)") };
    const sourceV2: FlowData = {
      ...sourceV1(),
      Folder: customisableFolder(["A"]),
    };
    delete sourceV2.B;

    const { result } = await syncCycle({ councilFlow, nextSource: sourceV2 });

    expect(result.Folder.edges).toEqual(["A"]);
    expect(result).not.toHaveProperty("B");
  });

  /**
   * Bug: A corrupted node. B is written back with no type
   * Cause: The edits hold only B's changed `data`, and B is still in the council's stored child list, so the merge keeps B without its type
   * Symptom: The editor shows B as "Corrupted", and planx-core throws `Node is missing a type` (also seen in Airbrake)
   */
  it.fails(
    "removes a source node that the council edited when the source deletes it, and the council has added a node",
    async () => {
      const councilFlow: FlowData = {
        ...councilAddedX(),
        B: content("B (council)"),
      };
      const sourceV2: FlowData = {
        ...sourceV1(),
        Folder: customisableFolder(["A"]),
      };
      delete sourceV2.B;

      const { result } = await syncCycle({ councilFlow, nextSource: sourceV2 });

      expect(nodesWithoutType(result)).toEqual([]);
      expect(result).not.toHaveProperty("B");
    },
  );

  it("does not bring back a source node that the council removed when the source edits it", async () => {
    const councilFlow: FlowData = {
      ...sourceV1(),
      Folder: customisableFolder(["A"]),
    };
    delete councilFlow.B;
    const sourceV2: FlowData = { ...sourceV1(), B: content("B v2") };

    const { result } = await syncCycle({ councilFlow, nextSource: sourceV2 });

    expect(result.Folder.edges).toEqual(["A"]);
    expect(result).not.toHaveProperty("B");
  });
});

describe("source changes to the folder itself", () => {
  it("still applies the council's child list after the source makes the folder not customisable", async () => {
    // What should happen here - if we make a folder non-customisable, should we still apply the changes?
    const sourceV2: FlowData = {
      ...sourceV1(),
      Folder: {
        type: ComponentType.InternalPortal,
        data: { text: "Local requirements" },
        edges: ["A", "B"],
      },
    };

    const { result } = await syncCycle({
      councilFlow: councilAddedX(),
      nextSource: sourceV2,
    });

    expect(result.Folder.data).not.toHaveProperty("isTemplatedNode");
    expect(result.Folder.edges).toEqual(["A", "B", "X"]);
  });
});
