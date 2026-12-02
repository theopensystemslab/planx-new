import * as math from "mathjs";
import { object, string } from "yup";

import type { BaseNodeData } from "../shared";
import { baseNodeDataValidationSchema, parseBaseNodeData } from "../shared";

export interface Calculate extends BaseNodeData {
  title?: string;
  fn: string;
  defaults: Record<string, number>;
  formula: string;
}

export interface Input {
  dataField: string;
  defaultValue: string;
}

export const parseCalculate = (
  data: Record<string, any> | undefined,
): Calculate => ({
  ...parseBaseNodeData(data),
  fn: data?.fn || "",
  defaults: data?.defaults || {},
  formula: data?.formula || "",
  title: data?.title || "",
});

export const validationSchema = baseNodeDataValidationSchema.concat(
  object({
    fn: string().nullable().required("Set a data field for the result"),
    formula: string().required("Enter a formula"),
  }),
);

export function getVariables(input: string): Set<string> {
  const vars = new Set();
  const ast = math.parse(input);
  const _code = ast
    .transform((node: any) => {
      if (
        // variables that have nested fields
        node instanceof math.AccessorNode
      ) {
        vars.add(node.toString());
        return new math.SymbolNode(serialize(node.toString()));
      } else if (
        // variables at the root level don't become `AccessorNode` but `SymbolNode` instead
        node.isSymbolNode &&
        // ignore nodes like `sqrt()` which represent functions not variables
        !math[node.toString()]
      ) {
        // e.g. node = variable
        vars.add(node.toString());
        return node;
      }
      return node;
    })
    .compile();
  return vars as Set<string>;
}

export function evaluate(input: string, scope = {}, defaults = {}): number {
  const ast = math.parse(input);
  const code = ast.transform(flattenVariables).compile();
  // Prevent any front-end Mathjs errors by falling back to NaN
  try {
    return code.evaluate(serializeKeys(applyDefaults(scope, defaults)));
  } catch {
    return NaN;
  }

  function flattenVariables(node: any) {
    if (node instanceof math.AccessorNode) {
      // flatten the nested AccessorNode into a SymbolNode to avoid iterating its children
      return new math.SymbolNode(
        // serialize dot notation
        serialize(node.toString()),
      );
    }
    return node;
  }

  function serializeKeys(object: any): object {
    return Object.fromEntries(
      Object.entries(object).map(([key, value]) => [serialize(key), value]),
    );
  }

  // Allow "true" or "false" passport values (and defaults) to be used in calculations
  function parseBoolean(value: unknown) {
    if (value === "true") return true;
    if (value === "false") return false;
    return value;
  }

  function applyDefaults(object: any, defaults: any) {
    const keys = new Set([...Object.keys(object), ...Object.keys(defaults)]);
    return Object.fromEntries(
      [...keys].map((key) => {
        // Unwrap single-item lists
        const value =
          Array.isArray(object[key]) && object[key].length === 1
            ? object[key][0]
            : object[key];
        // Ensure that value === 0 isn't incorrectly falling back to default
        return [
          key,
          parseBoolean(value === 0 ? value : value || defaults[key]),
        ];
      }),
    );
  }
}

// Plain numbers are stored as numbers, everything else as lists of strings for future automation
export function formatResult(result: any): number | string[] {
  if (typeof result === "number" && Number.isFinite(result)) return result;
  if (math.isMatrix(result)) return result.toArray().flat(Infinity).map(String);
  if (math.isResultSet(result))
    return formatResult(
      result.entries.length === 1 ? result.entries[0] : result.entries,
    );
  if (Array.isArray(result)) return result.flat(Infinity).map(String);
  return [String(result)];
}

// Serialization is only necessary internally.
// Mathjs can't handle keys with dots in their names e.g. `property.number`
// This complexity should never be exposed to this component's consumers.
function serialize(x: string) {
  return x.replace(/\./g, "_");
}
