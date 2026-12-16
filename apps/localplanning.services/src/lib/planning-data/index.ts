/**
 * Resolves team reference codes ("CMD", or "CAB-SCA" for shared services)
 * to Planning Data LPA references ("E60000188") at build time
 */

const PLANNING_DATA_URL = "https://www.planning.data.gov.uk/entity.json";

interface LocalAuthorityEntity {
  reference: string;
  "local-planning-authority"?: string;
}

interface LocalPlanningGroupEntity {
  reference: string;
  /** e.g. "local-authority:CAB;local-authority:SCA" */
  organisations?: string;
}

interface PlanningDataLookup {
  /** e.g. "CMD" => "E60000188" */
  localAuthorities: Map<string, string>;
  /** e.g. "CAB-SCA" => ["CAB", "SCA"] */
  localPlanningGroups: Map<string, string[]>;
}

async function fetchDataset<T>(
  dataset: string,
  fields: string[],
): Promise<T[]> {
  const params = new URLSearchParams({ dataset, limit: "500" });
  fields.forEach((field) => params.append("field", field));

  const response = await fetch(`${PLANNING_DATA_URL}?${params}`);
  if (!response.ok) {
    throw new Error(
      `Planning Data request for "${dataset}" failed: ${response.status} ${response.statusText}`,
    );
  }

  const json: { entities: T[]; count: number } = await response.json();

  // Single page only - fail rather than drop entities
  if (json.entities.length < json.count) {
    throw new Error(
      `Planning Data returned ${json.entities.length} of ${json.count} "${dataset}" entities - pagination required`,
    );
  }

  return json.entities;
}

async function fetchPlanningDataLookup(): Promise<PlanningDataLookup> {
  const [localAuthorities, localPlanningGroups] = await Promise.all([
    fetchDataset<LocalAuthorityEntity>("local-authority", [
      "reference",
      "local-planning-authority",
    ]),
    fetchDataset<LocalPlanningGroupEntity>("local-planning-group", [
      "reference",
      "organisations",
    ]),
  ]);

  return {
    localAuthorities: new Map(
      localAuthorities
        .filter((la) => la["local-planning-authority"])
        .map((la) => [la.reference, la["local-planning-authority"]!]),
    ),
    localPlanningGroups: new Map(
      localPlanningGroups.map((group) => [
        group.reference,
        (group.organisations ?? "")
          .split(";")
          .filter((org) => org.startsWith("local-authority:"))
          .map((org) => org.replace("local-authority:", "")),
      ]),
    ),
  };
}

// Fetch once per build
let lookupPromise: Promise<PlanningDataLookup> | undefined;

const getPlanningDataLookup = () => {
  lookupPromise ??= fetchPlanningDataLookup().catch((error) => {
    lookupPromise = undefined;
    throw error;
  });
  return lookupPromise;
};

/** Team reference code => LPA references (empty if missing or unknown) */
export async function getLocalPlanningAuthorityReferences(
  referenceCode: string | null | undefined,
): Promise<string[]> {
  if (!referenceCode) return [];

  const { localAuthorities, localPlanningGroups } =
    await getPlanningDataLookup();

  const localAuthorityRefs = localPlanningGroups.get(referenceCode) ?? [
    referenceCode,
  ];

  const lpaRefs = localAuthorityRefs
    .map((ref) => localAuthorities.get(ref))
    .filter((ref): ref is string => Boolean(ref));

  return [...new Set(lpaRefs)];
}
