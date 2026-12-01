import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { logger } from "airbrake";
import { PLANNING_DATA_TIMEOUT_MS } from "lib/planningData/client";
import { createQueryCache } from "lib/queryClient";
import { delay, http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import server from "test/mockServer";

import type { SiteAddress } from "../../model";
import buildingSafetyLevyRatesMock from "../mocks/buildingSafetyLevyRatesMock";
import localAuthorityMock from "../mocks/localAuthorityMock";
import { useFindPropertyData } from "./useFindPropertyData";

const address = {
  latitude: 51.4842536,
  longitude: -0.0764165,
} as SiteAddress;

let findPropertyRequests = 0;

vi.mock("airbrake", () => ({
  logger: {
    notify: vi.fn(),
  },
}));

const renderFindPropertyData = (teamSlug: string) => {
  const queryClient = new QueryClient({
    queryCache: createQueryCache(),
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  return renderHook(() => useFindPropertyData(address, teamSlug), { wrapper });
};

beforeEach(() => {
  findPropertyRequests = 0;
  vi.mocked(logger.notify).mockClear();
  server.use(
    http.get("https://www.planning.data.gov.uk/entity.geojson", () => {
      findPropertyRequests++;
      return HttpResponse.json(localAuthorityMock);
    }),
    http.get("https://www.planning.data.gov.uk/entity.json", () =>
      HttpResponse.json(buildingSafetyLevyRatesMock),
    ),
  );
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useFindPropertyData", () => {
  it("fetches local authority data from Planning Data for English teams", async () => {
    const { result } = renderFindPropertyData("southwark");

    await waitFor(() => expect(result.current.isPending).toBe(false));

    expect(findPropertyRequests).toBe(1);
    expect(result.current.localAuthorityDistricts).toContain("Southwark");
    expect(logger.notify).not.toHaveBeenCalled();
  });

  it("does not query Planning Data for Welsh teams, which it does not cover", async () => {
    const { result } = renderFindPropertyData("bannau-brycheiniog");

    expect(result.current).toEqual({
      localAuthorityDistricts: undefined,
      localPlanningAuthorities: undefined,
      regions: undefined,
      wards: undefined,
      parishes: undefined,
      developmentCorporations: undefined,
      titleBoundary: undefined,
      bslRate: undefined,
      isPending: false,
      error: undefined,
    });
    expect(findPropertyRequests).toBe(0);
  });

  it("stops loading after one retry when Planning Data fails, so the user can continue", async () => {
    server.use(
      http.get("https://www.planning.data.gov.uk/entity.geojson", () => {
        findPropertyRequests++;
        return HttpResponse.error();
      }),
    );

    const { result } = renderFindPropertyData("southwark");

    await waitFor(() => expect(result.current.isPending).toBe(false), {
      timeout: 3_000,
    });

    expect(findPropertyRequests).toBe(2);
    expect(result.current.error).toBeTruthy();
    expect(result.current.localAuthorityDistricts).toBeUndefined();
    expect(logger.notify).toHaveBeenCalledTimes(1);
    expect(logger.notify).toHaveBeenCalledWith({
      error: result.current.error,
      params: { query: "findProperty", teamSlug: "southwark" },
    });
  });

  it("logs a failed Building Safety Levy rates request", async () => {
    server.use(
      http.get("https://www.planning.data.gov.uk/entity.json", () =>
        HttpResponse.error(),
      ),
    );

    const { result } = renderFindPropertyData("southwark");

    await waitFor(() => expect(result.current.isPending).toBe(false), {
      timeout: 3_000,
    });

    expect(result.current.bslRate).toBeUndefined();
    expect(logger.notify).toHaveBeenCalledTimes(1);
    expect(logger.notify).toHaveBeenCalledWith({
      error: expect.any(Error),
      params: { query: "buildingSafetyLevyRates", teamSlug: "southwark" },
    });
  });

  it("times out a hanging Planning Data request", async () => {
    server.use(
      http.get("https://www.planning.data.gov.uk/entity.geojson", async () => {
        await delay("infinite");
      }),
    );
    vi.useFakeTimers({ shouldAdvanceTime: true });

    const { result } = renderFindPropertyData("southwark");

    // Allow time for request, one retry, plus a small buffer
    await vi.advanceTimersByTimeAsync(PLANNING_DATA_TIMEOUT_MS * 2 + 1_000);

    await waitFor(() => expect(result.current.isPending).toBe(false));
    expect(result.current.error).toBeTruthy();
  });
});
