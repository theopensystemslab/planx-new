import Box from "@mui/material/Box";
import Tooltip from "@mui/material/Tooltip";

import { BadgeChip } from "../styles";
import MenuButtonAction from "./MenuButtonAction";
import type { NavMenuButtonProps } from "./NavMenuButton";
import NavMenuButton from "./NavMenuButton";

interface Props extends NavMenuButtonProps {
  compact: boolean;
}

const NavMenuItem = ({
  title,
  Icon,
  disabled,
  isNew,
  badgeCount,
  badgeColor = "info",
  isActive,
  isExternal,
  compact,
  href,
  onClick,
  sx,
}: Props) => {
  const tooltipTitle = disabled ? `${title} unavailable` : title;
  const showTooltip = compact || disabled;

  const buttonContent = compact ? (
    <MenuButtonAction
      title={title}
      isActive={isActive}
      disabled={disabled}
      disableRipple
      href={href}
      onClick={onClick}
      sx={{ py: 1.25, pl: 2, pr: 2.2, justifyContent: "center", ...sx }}
    >
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 0.25,
        }}
      >
        <Icon sx={{ fontSize: "1.4rem" }} />
        {badgeCount !== undefined ? (
          <BadgeChip
            label={badgeCount}
            color={badgeColor}
            sx={{
              marginLeft: 0,
              "& .MuiChip-label": { padding: "0 4px" },
            }}
          />
        ) : null}
      </Box>
    </MenuButtonAction>
  ) : (
    <NavMenuButton
      title={title}
      Icon={Icon}
      isActive={isActive}
      isExternal={isExternal}
      disabled={disabled}
      isNew={isNew}
      badgeCount={badgeCount}
      badgeColor={badgeColor}
      href={href}
      onClick={onClick}
      sx={sx}
    />
  );

  if (showTooltip) {
    return (
      <Tooltip title={tooltipTitle} placement="right">
        <Box component="span">{buttonContent}</Box>
      </Tooltip>
    );
  }

  return buttonContent;
};

export default NavMenuItem;
