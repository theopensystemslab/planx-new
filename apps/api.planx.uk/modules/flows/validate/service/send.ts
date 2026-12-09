import {
  ComponentType,
  type FlowGraph,
} from "@opensystemslab/planx-core/types";

import { isComponentType } from "../../helpers.js";
import { numberOfComponentType } from "../helpers.js";
import type { FlowValidationResponse } from "./index.js";

export const validateSend = (flowGraph: FlowGraph): FlowValidationResponse => {
  const numberSends = numberOfComponentType(flowGraph, ComponentType.Send);
  const hasActivePay = hasActivePayComponent(flowGraph);

  if (numberSends > 1) {
    return {
      title: "Send",
      status: "Fail",
      message: `Flows cannot have more than one Send component`,
    };
  }

  if (numberSends === 1) {
    return {
      title: "Send",
      status: "Pass",
      message: `Flow correctly has exactly one Send component`,
    };
  }

  if (numberSends === 0 && hasActivePay) {
    return {
      title: "Send",
      status: "Fail",
      message: "When using Pay, your flow must also have a Send component",
    };
  }

  return {
    title: "Send",
    status: "Not applicable",
    message: "Your flow is not a submission service",
  };
};

/**
 * Check that the flow has a Pay component not in informationOnly mode (hidePay: true)
 */
const hasActivePayComponent = (flowGraph: FlowGraph): boolean =>
  Object.entries(flowGraph)
    .filter((entry) => isComponentType(entry, ComponentType.Pay))
    .some(([_nodeId, node]) => !node.data?.hidePay);
