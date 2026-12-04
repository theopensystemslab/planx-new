import axios from "axios";

const PLANNING_DATA_URL = "https://www.planning.data.gov.uk" as const;

/**
 * Fail a hanging request instead of waiting on it forever, so we can fall back to content
 */
export const PLANNING_DATA_TIMEOUT_MS = 45_000;

const planningDataClient = axios.create({
  baseURL: PLANNING_DATA_URL,
  adapter: "fetch",
  timeout: PLANNING_DATA_TIMEOUT_MS,
});

export default planningDataClient;
