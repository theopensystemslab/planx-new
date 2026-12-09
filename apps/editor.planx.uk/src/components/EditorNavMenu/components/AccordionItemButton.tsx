import NorthEastIcon from "@mui/icons-material/NorthEast";
import Box from "@mui/material/Box";
import Tooltip from "@mui/material/Tooltip";

import { MenuTitle, StyledChip } from "../styles";
import type { MenuButtonTarget } from "./MenuButtonAction";
import MenuButtonAction from "./MenuButtonAction";

type Props = MenuButtonTarget & {
  title: string;
  disabled?: boolean;
  isNew?: boolean;
  isActive: boolean;
  onClick?: () => void;
};

const AccordionItemButton = ({
  title,
  disabled,
  isNew,
  isActive,
  onClick,
  ...target
}: Props) => {
  const showExternalIcon = Boolean(target.href) && !disabled;

  const button = (
    <MenuButtonAction
      isActive={isActive}
      disabled={disabled}
      disableRipple
      {...target}
      onClick={onClick}
      sx={{ px: 1, py: 1.1 }}
    >
      <MenuTitle variant="body3">{title}</MenuTitle>
      {isNew && <StyledChip label="new" size="small" color="success" />}
      {showExternalIcon && (
        <NorthEastIcon sx={{ fontSize: "0.8rem", ml: "auto", mt: 0.2 }} />
      )}
    </MenuButtonAction>
  );

  if (disabled) {
    return (
      <Tooltip title={`${title} unavailable`} placement="right">
        <Box component="span">{button}</Box>
      </Tooltip>
    );
  }

  return button;
};

export default AccordionItemButton;
