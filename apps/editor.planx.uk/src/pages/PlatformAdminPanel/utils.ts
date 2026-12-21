import { capitalize } from "lodash";
import type { AdminPanelData } from "types";

export const getFlowNamesForFilter = (data: AdminPanelData[]) => {
  const flattenedFlowNames = data
    .flatMap((teamData) => teamData.liveFlows?.map(({ name }) => name))
    .filter(Boolean);

  // Sort strings alphabetically, transform to title case and remove trailing spaces
  const formattedFlowNames = flattenedFlowNames
    .map((name) => capitalize(name?.toLowerCase()?.trim()))
    .sort();

  // Remove duplicates
  return [...new Set(formattedFlowNames)];
};

export const formatDate = (timestamp: string) =>
  new Date(timestamp).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "2-digit",
    year: "2-digit",
  });

export const TEAM_STATUSES = ["Trial", "Guidance", "Full"] as const;

export type TeamStatus = (typeof TEAM_STATUSES)[number];

/**
 * Trial takes precedence over guidance only, as trial teams cannot publish any services
 */
export const getTeamStatus = ({
  isTrial,
  isGuidanceOnly,
}: Pick<AdminPanelData, "isTrial" | "isGuidanceOnly">): TeamStatus => {
  if (isTrial) return "Trial";
  if (isGuidanceOnly) return "Guidance";
  return "Full";
};
