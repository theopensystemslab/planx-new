import { createLink } from "@tanstack/react-router";
import type { ComponentProps } from "react";

import { MenuButton } from "../styles";

const MenuButtonLink = createLink(MenuButton);

export const isExternalLink = (route: string) =>
  route.startsWith("http://") || route.startsWith("https://");

type Props = Omit<ComponentProps<typeof MenuButton>, "href"> & {
  /** Internal route or external URL. When set (and not disabled), renders a real <a> */
  href?: string;
};

/**
 * Renders a MenuButton as a real link when given an href
 */
const MenuButtonAction = ({ href, disabled, isActive, ...props }: Props) => {
  if (!href || disabled) {
    return <MenuButton isActive={isActive} disabled={disabled} {...props} />;
  }

  const externalProps = isExternalLink(href)
    ? { target: "_blank", rel: "noopener noreferrer" }
    : {};

  return (
    <MenuButtonLink
      isActive={isActive}
      aria-current={isActive ? "page" : undefined}
      {...props}
      {...externalProps}
      to={href}
    />
  );
};

export default MenuButtonAction;
