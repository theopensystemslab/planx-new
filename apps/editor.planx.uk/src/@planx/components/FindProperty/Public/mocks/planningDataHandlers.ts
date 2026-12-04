import { http, HttpResponse } from "msw";

import buildingSafetyLevyRatesMock from "./buildingSafetyLevyRatesMock";
import localAuthorityMock from "./localAuthorityMock";

type MockFeature = (typeof localAuthorityMock.features)[number];

const isTitleBoundary = (feature: MockFeature) =>
  feature.properties.dataset === "title-boundary";

/** `/entity.geojson` response for the title boundary query */
export const titleBoundaryMock = {
  ...localAuthorityMock,
  features: localAuthorityMock.features.filter(isTitleBoundary),
};

/** `/entity.json` response for the named datasets query, which excludes geometry */
export const entityNamesMock = {
  entities: localAuthorityMock.features
    .filter((feature) => !isTitleBoundary(feature))
    .map((feature) => feature.properties),
};

export const isBuildingSafetyLevyRatesRequest = (request: Request) =>
  new URL(request.url).searchParams.get("dataset") ===
  "building-safety-levy-rate";

export const planningDataHandlers = [
  http.get("https://www.planning.data.gov.uk/entity.geojson", () =>
    HttpResponse.json(titleBoundaryMock),
  ),
  http.get("https://www.planning.data.gov.uk/entity.json", ({ request }) =>
    HttpResponse.json(
      isBuildingSafetyLevyRatesRequest(request)
        ? buildingSafetyLevyRatesMock
        : entityNamesMock,
    ),
  ),
];
