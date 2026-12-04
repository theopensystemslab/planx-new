import { gql, useQuery } from "@apollo/client";
import { ComponentType as TYPES } from "@opensystemslab/planx-core/types";
import type { Store } from "pages/FlowEditor/lib/store";
import { useStore } from "pages/FlowEditor/lib/store";

export interface ExternalPortal {
  id: string;
  slug: string;
  name: string;
  team: {
    slug: string;
  };
}

const EXTERNAL_PORTAL_FIELDS = gql`
  fragment ExternalPortalFields on flows {
    id
    slug
    name
    team {
      slug
    }
  }
`;

const GET_EXTERNAL_PORTAL = gql`
  ${EXTERNAL_PORTAL_FIELDS}
  query GetExternalPortal($id: uuid!) {
    externalPortal: flows_by_pk(id: $id) {
      ...ExternalPortalFields
    }
  }
`;

const GET_EXTERNAL_PORTALS = gql`
  ${EXTERNAL_PORTAL_FIELDS}
  query GetExternalPortals($ids: [uuid!]!) {
    externalPortals: flows(
      where: { id: { _in: $ids } }
      order_by: [{ team: { slug: asc } }, { slug: asc }]
    ) {
      ...ExternalPortalFields
    }
  }
`;

/**
 * Fetches the flow a single external portal node points to
 */
export const useExternalPortal = (flowId?: string) => {
  const { data, loading } = useQuery<{ externalPortal: ExternalPortal | null }>(
    GET_EXTERNAL_PORTAL,
    {
      variables: { id: flowId },
      skip: !flowId,
    },
  );

  const flow = data?.externalPortal;
  const isCorrupted = !loading && !flow;

  return { flow, loading, isCorrupted };
};

/**
 * Reads the flow IDs of every external portal in the whole graph,
 * so portals inside unopened folders are included
 */
const getExternalPortalFlowIds = (flow: Store.Flow): string[] => {
  const flowIds = Object.values(flow)
    .filter((node) => node.type === TYPES.ExternalPortal)
    .map((node) => node.data?.flowId);

  return [...new Set(flowIds)];
};

/**
 * Fetches every flow nested in the current flow as an external portal
 */
export const useExternalPortals = () => {
  const flow = useStore((state) => state.flow);
  const ids = getExternalPortalFlowIds(flow);

  const { data, loading } = useQuery<{ externalPortals: ExternalPortal[] }>(
    GET_EXTERNAL_PORTALS,
    { variables: { ids }, skip: !ids.length },
  );

  return { externalPortals: data?.externalPortals ?? [], loading };
};
