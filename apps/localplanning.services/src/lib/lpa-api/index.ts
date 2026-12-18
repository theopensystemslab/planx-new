import { GET_LPAS_QUERY } from "@lib/lpa-api/query";
import { getLocalPlanningAuthorityReferences } from "@lib/planning-data";
import { PUBLIC_PLANX_BUILD_TIME_GRAPHQL_API_URL } from "astro:env/client";
import { print } from "graphql";

export interface Service {
  name: string;
  slug: string;
  summary: string | null;
}

export interface LPA {
  name: string;
  slug: string;
  theme: {
    logo: string;
    primaryColour: string;
  };
  applyServices: Service[];
  guidanceServices: Service[];
  notifyServices: Service[];
  domain: string | null;
  /** Planning Data LPA references (e.g. "E60000188"), from `reference_code` */
  lpaReferences: string[];
}

interface LPAQueryResult extends Omit<LPA, "lpaReferences"> {
  settings: { referenceCode: string | null } | null;
}

export async function fetchAllLPAs(): Promise<LPA[]> {
  const results = await fetchLPAsFromHasura();
  return Promise.all(results.map(withLpaReferences));
}

async function fetchLPAsFromHasura(): Promise<LPAQueryResult[]> {
  try {
    const response = await fetch(PUBLIC_PLANX_BUILD_TIME_GRAPHQL_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: print(GET_LPAS_QUERY),
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `GraphQL query failed: ${response.status} ${response.statusText} - ${errorText}`,
      );
    }

    const json = await response.json();

    if (json.errors) {
      throw new Error(`GraphQL errors: ${JSON.stringify(json.errors)}`);
    }

    const results: LPAQueryResult[] = json.data.lpas;

    if (!results || !results.length) {
      throw Error("No LPAs found - please check GraphQL API and database.");
    }

    return results;
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error occurred";
    // Network errors keep the detail in `cause`
    const cause =
      error instanceof Error && error.cause instanceof Error
        ? ` (${error.cause.message})`
        : "";

    throw new Error(
      `Error fetching LPAs from ${PUBLIC_PLANX_BUILD_TIME_GRAPHQL_API_URL}: ${errorMessage}${cause}`,
      { cause: error },
    );
  }
}

// Warn once per team, not once per page
const warnedSlugs = new Set<string>();

async function withLpaReferences({
  settings,
  ...lpa
}: LPAQueryResult): Promise<LPA> {
  const referenceCode = settings?.referenceCode;
  const lpaReferences =
    await getLocalPlanningAuthorityReferences(referenceCode);

  if (!lpaReferences.length && !warnedSlugs.has(lpa.slug)) {
    warnedSlugs.add(lpa.slug);
    console.warn(
      `[LPA] "${lpa.slug}" has ${referenceCode ? `an unrecognised reference code ("${referenceCode}")` : "no reference code"} - it won't be matched by address search. Set it in the editor's team GIS settings.`,
    );
  }

  return { ...lpa, lpaReferences };
}

/** LPA reference => team slug */
export const getLpaReferenceLookup = (lpas: LPA[]): Record<string, string> =>
  Object.fromEntries(
    lpas.flatMap(({ slug, lpaReferences }) =>
      lpaReferences.map((reference) => [reference, slug]),
    ),
  );

/** An LPA is "live" on Local Planning Services once it lists at least one service */
export const hasListedServices = (lpa: LPA): boolean =>
  Boolean(
    lpa.applyServices.length ||
    lpa.guidanceServices.length ||
    lpa.notifyServices.length,
  );
