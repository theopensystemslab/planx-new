import {
  activePlanningConstraints,
  walesActivePlanningConstraints,
} from "@opensystemslab/planx-core/types";
import { richText } from "lib/yupExtensions";
import type { SchemaOf } from "yup";
import { array, object, string } from "yup";

import type { BaseNodeData } from "../shared";
import { baseNodeDataValidationSchema, parseBaseNodeData } from "../shared";

// hardcode wales teams
const WALES_TEAMS = ["bannau-brycheiniog"];

export function isWalesTeam(teamSlug?: string): boolean {
  return teamSlug ? WALES_TEAMS.includes(teamSlug) : false;
}

export interface PlanningConstraints extends BaseNodeData {
  title: string;
  description: string;
  fn: string;
  disclaimer: string;
  dataValues: string[];
}

export const DEFAULT_CONSTRAINT_DATA = ["road.classified"];

export const parseContent = (
  data: Record<string, any> | undefined,
): PlanningConstraints => ({
  title: data?.title || "Planning constraints",
  description:
    data?.description ||
    "Planning constraints might limit how you can develop or use the property",
  fn: data?.fn || DEFAULT_FN,
  disclaimer: data?.disclaimer || DEFAULT_PLANNING_CONDITIONS_DISCLAIMER,
  dataValues: data?.dataValues || DEFAULT_CONSTRAINT_DATA,
  ...parseBaseNodeData(data),
});

export type IntersectingConstraints = Record<string, string[]>;

export const DEFAULT_FN = "property.constraints.planning";

export const DEFAULT_PLANNING_CONDITIONS_DISCLAIMER =
  "<p>This page does not include information about historic planning conditions that may apply to this property.</p>";

interface Dataset {
  text: string;
  val: string;
  source: "Planning Data" | "Ordnance Survey" | "DataMapWales";
  datasets: string[];
  entity?: number;
}

export function getAvailableDatasets(teamSlug?: string): Dataset[] {
  const constraints = isWalesTeam(teamSlug)
    ? walesActivePlanningConstraints
    : activePlanningConstraints;

  return Object.entries(constraints).map(([dataValue, constraint]) => {
    let datasets: string[];
    if (constraint.source === "Planning Data") {
      datasets = constraint["digital-land-datasets"];
    } else if (constraint.source === "DataMapWales") {
      datasets = [constraint["dmw-layer"]];
    } else {
      // Ordnance Survey
      datasets = [constraint["os-dataset"]];
    }

    return {
      text: constraint.name,
      val: dataValue,
      source: constraint.source,
      datasets,
      entity:
        constraint.source === "Planning Data"
          ? constraint["digital-land-entities"]?.[0]
          : undefined,
    };
  });
}

export const validationSchema: SchemaOf<PlanningConstraints> =
  baseNodeDataValidationSchema.concat(
    object({
      title: string().required("Enter a title"),
      description: richText().required("Enter a description"),
      fn: string().nullable().required("Enter a data field"),
      disclaimer: richText().required("Enter a disclaimer"),
      dataValues: array(string().required()).min(
        1,
        "Select at least one constraint",
      ),
    }),
  );
