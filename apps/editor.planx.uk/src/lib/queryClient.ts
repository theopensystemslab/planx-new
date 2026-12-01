import { QueryCache, QueryClient } from "@tanstack/react-query";
import { logger } from "airbrake";

declare module "@tanstack/react-query" {
  interface Register {
    queryMeta: {
      logErrorParams?: Record<string, unknown>;
    };
  }
}

export const createQueryCache = () =>
  new QueryCache({
    onError: (error, query) => {
      const params = query.meta?.logErrorParams;
      if (!params) return;

      logger.notify({ error, params });
    },
  });

export const queryClient = new QueryClient({ queryCache: createQueryCache() });
