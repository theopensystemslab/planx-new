import { createLink } from "@tanstack/react-router";
import type {
  AnchorHTMLAttributes,
  ComponentProps,
  ComponentType,
} from "react";

import { MenuButton } from "../styles";
import type { NavLinkOptions } from "../types";

const MenuButtonLink = createLink(MenuButton);

type MenuButtonProps = ComponentProps<typeof MenuButton>;

// styled() drops ButtonBase's `href` typing, but it still renders an <a> when given one
const MenuButtonAnchor = MenuButton as ComponentType<
  MenuButtonProps &
    Pick<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "target" | "rel">
>;

export type MenuButtonTarget =
  | { link: NavLinkOptions; href?: never }
  | { href: string | undefined; link?: never }
  | { link?: never; href?: never };

type Props = Omit<MenuButtonProps, "href"> & MenuButtonTarget;

/** Renders a typed internal `link`, an external `href` (new tab), or a plain button if neither/disabled */
const MenuButtonAction = ({
  link,
  href,
  disabled,
  isActive,
  ...props
}: Props) => {
  if (disabled || (!link && !href)) {
    return <MenuButton isActive={isActive} disabled={disabled} {...props} />;
  }

  const ariaCurrent = isActive ? "page" : undefined;

  if (href) {
    return (
      <MenuButtonAnchor
        isActive={isActive}
        aria-current={ariaCurrent}
        {...props}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
      />
    );
  }

  return (
    <MenuButtonLink
      isActive={isActive}
      aria-current={ariaCurrent}
      {...props}
      {...link}
    />
  );
};

export default MenuButtonAction;
