import axios from "axios";

import planningDataClient from "./client";
import type {
  SearchEntityParams,
  SearchEntityResponseExcludeGeom,
  SearchEntityResult,
} from "./types";
import { buildingSafetyLevyRatesResponseSchema } from "./types";
import { type Entity } from "./types";

/**
 * Query the "Search Entity" endpoint
 * Docs: https://www.planning.data.gov.uk/docs#/Search%20entity
 *
 * Geometry is excluded unless requested via `includeGeometry`.
 */
export const searchEntity = async <TParams extends SearchEntityParams>(
  params: TParams,
) => {
  const { includeGeometry } = params;
  const { data } = await planningDataClient.get<SearchEntityResult<TParams>>(
    // `exclude_field` is only honoured by `/entity.json`, not `/entity.geojson`
    includeGeometry ? "/entity.geojson" : "/entity.json",
    {
      params: {
        longitude: params.longitude,
        latitude: params.latitude,
        geometry_relation: "intersects",
        limit: params.limit || 100,
        dataset: params.datasets,
        ...(!includeGeometry && { exclude_field: "geometry,point" }),
      },
      paramsSerializer: {
        indexes: null,
      },
    },
  );

  return data;
};

/**
 * Query the "Search Entity" endpoint with the required parameters to get data for the FindProperty component
 *
 * Only `title-boundary` geometry is fetched - other datasets (eg `region`) have large geometries which we don't use
 *
 * Planning Data includes historic entities by default, needed for pre-merger LADs (eg Wycombe etc for
 * Uniform connector mappings)
 */
export const getFindPropertyData = async (
  params: Pick<SearchEntityParams, "latitude" | "longitude">,
) => {
  const [namedEntities, titleBoundaries] = await Promise.all([
    searchEntity({
      ...params,
      datasets: [
        "local-authority-district",
        "local-planning-authority",
        "region",
        "ward",
        "parish",
        "development-corporation-boundary",
      ],
    }),
    searchEntity({
      ...params,
      includeGeometry: true,
      datasets: ["title-boundary"],
    }),
  ]);

  return {
    entities: namedEntities.entities,
    titleBoundary: titleBoundaries.features.at(0),
  };
};

export const getEntity = async (
  entityId: string,
  format: "geojson" = "geojson",
) => {
  const { data } = await planningDataClient.get<Entity>(
    `/entity/${entityId}.${format}`,
  );
  return data;
};

/**
 * Get all named entities (omitting geometry) in a single dataset to autosuggest data values for `property.{dataset}`
 *
 * Historic entities are included by default (period: "all")
 */
export const getEntityNames = async (dataset: string) => {
  const { data } =
    await planningDataClient.get<SearchEntityResponseExcludeGeom>(
      `/entity.json`,
      {
        params: {
          limit: 500,
          dataset: dataset,
          exclude_field: "geometry,point", // don't return geometry for faster, lighter response
        },
        paramsSerializer: {
          indexes: null,
        },
      },
    );

  return data.entities.map((entity) => entity.name).sort();
};

/**
 * Get Building Safety Levy rates for local authority districts
 */
export const getBuildingSafetyLevyRates = async () => {
  const { data } = await planningDataClient.get(`/entity.json`, {
    params: {
      limit: 500,
      dataset: "building-safety-levy-rate",
      period: "current", // exclude historic entities
      exclude_field: "geometry,point",
    },
  });

  return buildingSafetyLevyRatesResponseSchema.parse(data).entities;
};

/**
 * Get all possible data values for `property.constraints.planning`
 *   Includes granular `articleFour` values for applicable teams
 */
export const getPlanningConstraintsSchema = async (teamSlug?: string) => {
  const { data } = await axios.get<string[]>(`/planning-constraints-schema`, {
    baseURL: import.meta.env.VITE_APP_API_URL,
    ...(teamSlug && {
      params: {
        localAuthority: teamSlug,
      },
    }),
  });

  return data;
};
