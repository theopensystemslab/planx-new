import type { Role } from "@opensystemslab/planx-core/types";
import type { LinkOptions, RegisteredRouter } from "@tanstack/react-router";
import type React from "react";

type AllUsers = "*";

/** Type-safe internal link, validated against the route tree (e.g. `linkOptions({ to, params })`) */
export type NavLinkOptions = LinkOptions<RegisteredRouter>;

interface BaseRoute {
  title: string;
  Icon: React.ElementType;
  accessibleBy: Role[] | AllUsers;
  disabled?: boolean;
  isNew?: boolean;
  badgeCount?: number;
}

export interface InternalRoute extends BaseRoute {
  link: NavLinkOptions;
  /** Also mark as active on nested child routes (e.g. settings/*) */
  matchNested?: boolean;
  href?: never;
}

export interface ExternalRoute extends BaseRoute {
  /** Absolute URL, opened in a new tab. Undefined renders a disabled item */
  href: string | undefined;
  link?: never;
  matchNested?: never;
}

export type Route = InternalRoute | ExternalRoute;

export interface MenuSection {
  subtitle?: string;
  accordion?: boolean;
  icon?: Route["Icon"];
  routes: Route[];
}

export interface RoutesForURL {
  sections: MenuSection[];
  compact: boolean;
}
