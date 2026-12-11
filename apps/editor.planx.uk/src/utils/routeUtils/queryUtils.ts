import { gql } from "@apollo/client";
import type { FlowStatus } from "@opensystemslab/planx-core/types";
import { ComponentType as TYPES } from "@opensystemslab/planx-core/types";
import { notFound } from "@tanstack/react-router";
import { sortBy } from "lodash";
import natsort from "natsort";
import mapAccum from "ramda/src/mapAccum";
import type { Flow } from "types";

import { client } from "../../lib/graphql";
import type { Store } from "../../pages/FlowEditor/lib/store";
import { useStore } from "../../pages/FlowEditor/lib/store";
import type { NodeSearchParams } from "../../routes/_authenticated/app/$team/$flow/_flowEditor/nodes/route";

export interface FlowEditorData {
  id: string;
  flowStatus: FlowStatus;
  templatedFrom: string;
  isTemplate: boolean;
  isService: boolean;
  isPattern: boolean;
  isFlowPublished: boolean;
  template?: {
    id: string;
    team: {
      name: string;
    };
    publishedFlows: {
      publishedAt: string;
      summary: string;
    }[];
  };
}

export interface GetFlowEditorDataResponse {
  flows: {
    id: string;
    status: FlowStatus;
    templatedFrom: string;
    isTemplate: boolean;
    isService: boolean;
    isPattern: boolean;
    publishedFlowsAggregate: {
      aggregate: {
        count: number;
      };
    };
    template: {
      id: string;
      team: {
        name: string;
      };
      publishedFlows: {
        publishedAt: string;
        summary: string;
      }[];
    } | null;
  }[];
}

export interface BasicFlowData {
  id: string;
  name: string;
}

export interface BasicFlowResponse {
  flows: BasicFlowData[];
}

/**
 * Fetch comprehensive flow editor metadata including template info, publish status, etc.
 */
export const getFlowEditorData = async (
  flowSlug: string,
  teamSlug: string,
): Promise<FlowEditorData> => {
  const { data } = await client.query<GetFlowEditorDataResponse>({
    query: gql`
      query GetFlowMetadata($slug: String!, $team_slug: String!) {
        flows(
          limit: 1
          where: { slug: { _eq: $slug }, team: { slug: { _eq: $team_slug } } }
        ) {
          id
          status
          templatedFrom: templated_from
          isTemplate: is_template
          isService: is_service
          isPattern: is_pattern
          publishedFlowsAggregate: published_flows_aggregate {
            aggregate {
              count
            }
          }
          template {
            id
            team {
              name
            }
            publishedFlows: published_flows(
              order_by: { created_at: desc }
              limit: 1
            ) {
              publishedAt: created_at
              summary
            }
          }
        }
      }
    `,
    variables: {
      slug: flowSlug,
      team_slug: teamSlug,
    },
  });

  const flow = data.flows[0];
  if (!flow) {
    throw notFound();
  }

  return {
    id: flow.id,
    flowStatus: flow.status,
    templatedFrom: flow.templatedFrom,
    isTemplate: flow.isTemplate,
    isService: flow.isService,
    isPattern: flow.isPattern,
    isFlowPublished: flow.publishedFlowsAggregate?.aggregate.count > 0,
    template: flow.template || undefined,
  };
};

/**
 * Fetch basic flow information (id, name) for initial setup
 */
export const getBasicFlowData = async (
  flowSlug: string,
  teamSlug: string,
): Promise<BasicFlowData> => {
  const { data } = await client.query<BasicFlowResponse>({
    query: gql`
      query GetFlow($flowSlug: String!, $teamSlug: String!) {
        flows(
          limit: 1
          where: {
            slug: { _eq: $flowSlug }
            team: { slug: { _eq: $teamSlug } }
          }
        ) {
          id
          name
        }
      }
    `,
    variables: {
      flowSlug,
      teamSlug,
    },
  });

  const flow = data.flows[0];
  if (!flow) {
    throw notFound();
  }

  return flow;
};

/**
 * For non admins, external portal (aka nested flow) selection should return:
 *   - All flows in my team or `opensystemslab`
 *   - Flows set to copiable by others
 *   - Not source templates
 *   - Not patterns
 *   - Not the parent flow I am currently nesting within
 *   - Not services
 */
export const getExternalPortals = async (
  currentTeam: string,
  currentFlow: string,
) => {
  const { data } = await client.query({
    query: gql`
      query GetFlows {
        flows(
          order_by: { slug: asc }
          where: { archived_at: { _is_null: true }, is_service: { _eq: false } }
        ) {
          id
          slug
          name
          isTemplate: is_template
          canCreateFromCopy: can_create_from_copy
          isPattern: is_pattern
          team {
            slug
            name
          }
        }
      }
    `,
  });

  // Always filter out patterns and the parent flow I am currently nesting within
  let filteredFlows = data.flows.filter(
    (flow: Flow) =>
      !flow.isPattern ||
      (flow.team &&
        `${currentTeam}/${currentFlow}` !== `${flow.team.slug}/${flow.slug}`),
  );

  // For non admins, also filter out: source templates, flows not copiable by others, and flows not in my team (excl OSL) for a less-overwhelming selection
  const isPlatformAdmin = useStore.getState().user?.isPlatformAdmin;
  if (!isPlatformAdmin) {
    filteredFlows = filteredFlows.filter(
      (flow: Flow) =>
        !flow.isTemplate &&
        (flow.canCreateFromCopy ||
          flow.team.slug === currentTeam ||
          flow.team.slug === "opensystemslab"),
    );
  }

  filteredFlows = filteredFlows.map(({ id, team, slug, name }: Flow) => ({
    id,
    name,
    slug,
    team: team.name,
  }));

  const flowsSortedByTeam = sortBy(filteredFlows, [(flow: Flow) => flow.team]);

  return flowsSortedByTeam;
};

const sorter = natsort({ insensitive: true });
export const sortFlows = (a: { text: string }, b: { text: string }) =>
  sorter(a.text.replace(/\W|\s/g, ""), b.text.replace(/\W|\s/g, ""));

// Type definitions for calculateExtraProps function
export interface ExternalPortalFlow {
  id: string;
  name: string;
  slug: string;
  team: string;
}

export interface InternalPortalFlow {
  id: string;
  text: string;
}

export interface GroupedOption {
  title: string;
  children: Store.Node[];
}

export interface CalculateExtraPropsOptions {
  nodeId?: string;
  node?: Store.Node;
  isEdit?: boolean;
}

export interface ExtraProps {
  flows?: ExternalPortalFlow[] | InternalPortalFlow[];
  options?: Store.Node[];
  groupedOptions?: GroupedOption[];
}

/**
 * Calculates extraProps for FormModal based on node type and context
 * Used by both new node creation and edit node routes
 */
export const calculateExtraProps = async (
  type: NonNullable<NodeSearchParams["type"]>,
  team: string,
  flow: string,
  options?: CalculateExtraPropsOptions,
): Promise<ExtraProps> => {
  const extraProps: ExtraProps = {};

  // Handle external portals - both new nested-flow type and existing ExternalPortal nodes
  if (type === "nested-flow" || options?.node?.type === TYPES.ExternalPortal) {
    extraProps.flows = await getExternalPortals(team, flow);
  }

  // Handle folder type - both new and type changes
  if (type === "folder") {
    extraProps.flows = Object.entries(useStore.getState().flow)
      .filter(
        ([id, v]: [string, Store.Node]) =>
          v.type === TYPES.InternalPortal &&
          !window.location.pathname.includes(id) &&
          v.data?.text,
      )
      .map(([id, { data }]: [string, Store.Node]) => ({ id, text: data?.text }))
      .sort(sortFlows);
  }

  const hasChildren = [
    "checklist",
    "responsive-checklist",
    "question",
    "responsive-question",
  ].includes(type);

  // Handle checklist and question groupedOptions/options (edit only)
  if (options?.isEdit && options?.nodeId && hasChildren) {
    const childNodes = useStore.getState().childNodesOf(options.nodeId);
    if (options.node?.data?.categories) {
      extraProps.groupedOptions = mapAccum(
        (index: number, category: { title: string; count: number }) => [
          index + category.count,
          {
            title: category.title,
            children: childNodes.slice(index, index + category.count),
          },
        ],
        0,
        options.node.data.categories,
      )[1] as GroupedOption[];
    } else {
      extraProps.options = childNodes;
    }
  }

  return extraProps;
};
