import NorthEastIcon from "@mui/icons-material/NorthEast";
import type { ChipProps } from "@mui/material/Chip";
import type { SxProps, Theme } from "@mui/material/styles";

import { BadgeChip, MenuTitle, StyledChip } from "../styles";
import type { Route } from "../types";
import type { MenuButtonTarget } from "./MenuButtonAction";
import MenuButtonAction from "./MenuButtonAction";

export type NavMenuButtonProps = MenuButtonTarget & {
  title: string;
  Icon: Route["Icon"];
  disabled?: boolean;
  isNew?: boolean;
  badgeCount?: string | number;
  badgeColor?: ChipProps["color"];
  isActive: boolean;
  onClick?: () => void;
  sx?: SxProps<Theme>;
};

const NavMenuButton = ({
  title,
  Icon,
  disabled,
  isNew,
  badgeCount,
  badgeColor = "info",
  isActive,
  onClick,
  sx,
  ...target
}: NavMenuButtonProps) => {
  const showExternalIcon = Boolean(target.href) && !disabled;
  return (
    <MenuButtonAction
      isActive={isActive}
      disabled={disabled}
      disableRipple
      {...target}
      onClick={onClick}
      sx={sx}
    >
      <Icon fontSize="small" />
      <MenuTitle variant="body3" sx={{ pt: 0.15 }}>
        {title}
      </MenuTitle>
      {isNew && <StyledChip label="new" size="small" color="success" />}
      {badgeCount !== undefined ? (
        <BadgeChip label={badgeCount} color={badgeColor} />
      ) : null}
      {showExternalIcon && (
        <NorthEastIcon sx={{ fontSize: "0.875rem", ml: "auto", mt: 0.2 }} />
      )}
    </MenuButtonAction>
  );
};

export default NavMenuButton;
