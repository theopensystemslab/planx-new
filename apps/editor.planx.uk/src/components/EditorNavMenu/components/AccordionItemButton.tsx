import NorthEastIcon from "@mui/icons-material/NorthEast";
import Box from "@mui/material/Box";
import Tooltip from "@mui/material/Tooltip";

import { MenuTitle, StyledChip } from "../styles";
import MenuButtonAction from "./MenuButtonAction";

interface Props {
  title: string;
  disabled?: boolean;
  isNew?: boolean;
  isActive: boolean;
  isExternal: boolean;
  href?: string;
  onClick?: () => void;
}

const AccordionItemButton = ({
  title,
  disabled,
  isNew,
  isActive,
  isExternal,
  href,
  onClick,
}: Props) => {
  const showExternalIcon = isExternal && !disabled;

  const button = (
    <MenuButtonAction
      isActive={isActive}
      disabled={disabled}
      disableRipple
      href={href}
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
