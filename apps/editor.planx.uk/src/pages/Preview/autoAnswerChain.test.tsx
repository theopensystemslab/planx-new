import { ComponentType as TYPES } from "@opensystemslab/planx-core/types";
import { act, waitFor } from "@testing-library/react";
import { PreviewBrowser } from "pages/FlowEditor/components/Sidebar/PreviewBrowser";
import type { FullStore, Store } from "pages/FlowEditor/lib/store";
import { useStore } from "pages/FlowEditor/lib/store";
import { setup } from "test/utils";
import { vi } from "vitest";

import Questions from "./Questions";

const { getState, setState } = useStore;

/** Construct a long flow which consists of pairs of auto-answered SetValue + Question on a shared fn, then a visible Content node at the end */
const buildAutoAnsweredFlow = (pairCount: number): Store.Flow => {
  const flow: Store.Flow = { _root: { edges: [] } };

  for (let i = 0; i < pairCount; i++) {
    const setValueId = `setValue${i}`;
    const questionId = `question${i}`;

    flow[setValueId] = {
      type: TYPES.SetValue,
      data: { fn: `chain.value${i}`, val: "x", operation: "replace" },
    };
    flow[questionId] = {
      type: TYPES.Question,
      data: { fn: `chain.value${i}`, text: `Question ${i}` },
      edges: [`${questionId}x`, `${questionId}y`],
    };
    flow[`${questionId}x`] = {
      type: TYPES.Answer,
      data: { val: "x", text: "X" },
    };
    flow[`${questionId}y`] = {
      type: TYPES.Answer,
      data: { val: "y", text: "Y" },
    };
    flow._root.edges!.push(setValueId, questionId);
  }

  flow._root.edges!.push("end");
  flow.end = { type: TYPES.Content, data: { content: "End of chain" } };
  return flow;
};

let initialState: FullStore;
beforeAll(() => (initialState = getState()));
afterEach(() => act(() => setState(initialState)));

const traverseFlow = async (
  pairCount: number,
  environment: "standalone" | "editor",
) => {
  const errorSpy = vi
    .spyOn(console, "error")
    .mockImplementation(() => undefined);

  act(() =>
    setState({ flow: buildAutoAnsweredFlow(pairCount), breadcrumbs: {} }),
  );

  const recordSpy = vi.spyOn(getState(), "record");

  await setup(
    environment === "standalone" ? (
      <Questions previewEnvironment="standalone" />
    ) : (
      <PreviewBrowser />
    ),
  );

  await waitFor(() => expect(getState().currentCard?.id).toBe("end"));

  const hitDepthLimit = errorSpy.mock.calls.some((args) =>
    args.some((arg) => String(arg).includes("Maximum update depth")),
  );
  errorSpy.mockRestore();

  const submittedNodeIds = recordSpy.mock.calls.map(([nodeId]) => nodeId);
  const duplicateSubmits = submittedNodeIds.filter(
    (nodeId, index) => submittedNodeIds.indexOf(nodeId) !== index,
  );
  recordSpy.mockRestore();

  return {
    hitDepthLimit,
    recordedCount: Object.keys(getState().breadcrumbs).length,
    duplicateSubmits,
  };
};

describe.each(["standalone", "editor"] as const)(
  "long chains of auto-answered nodes (%s preview)",
  (environment) => {
    // React's nested recursive update limit is 50. 75 puts us at 150 pairs of nodes (updates)
    it.each([10, 75])(
      "records %i SetValue + Question pairs once each and reaches the end",
      async (pairCount) => {
        const result = await traverseFlow(pairCount, environment);

        expect(result.hitDepthLimit).toBe(false);
        expect(result.recordedCount).toBe(pairCount * 2);
        expect(result.duplicateSubmits).toEqual([]);
      },
    );
  },
);
