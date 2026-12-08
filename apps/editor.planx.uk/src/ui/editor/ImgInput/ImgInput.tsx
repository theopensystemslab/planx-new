import MoreVert from "@mui/icons-material/MoreVert";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import { styled } from "@mui/material/styles";
import { useMemo, useState } from "react";

import type { AcceptedFileTypes } from "../../shared/PublicFileUploadButton";
import PublicFileUploadButton from "../../shared/PublicFileUploadButton";

const ImageUploadContainer = styled(Box)(() => ({
  height: 50,
  position: "relative",
  flexGrow: 0,
  display: "flex",
  flexDirection: "row-reverse",
  alignItems: "center",
}));

const StyledIconButton = styled(IconButton)(({ theme }) => ({
  backgroundColor: "rgba(0, 0, 0, 0.5)",
  color: theme.vars.palette.common.white,
  marginLeft: theme.spacing(0.5),
}));

const ImageWrapper = styled(Box)(({ theme }) => ({
  width: 50,
  backgroundColor: theme.vars.palette.common.white,
  height: 50,
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
}));

/** Uploads an image and returns corresponding URL */
export default function ImgInput({
  img,
  onChange,
  acceptedFileTypes,
  backgroundColor,
  disabled,
}: {
  img?: string;
  onChange?: (newUrl?: string) => void;
  acceptedFileTypes?: AcceptedFileTypes;
  backgroundColor?: string;
  disabled?: boolean;
}): FCReturn {
  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);

  const menuId = useMemo(() => {
    return `menu-${Math.floor(Math.random() * 1000000)}`;
  }, []);

  const handleRemove = () => {
    onChange && onChange(undefined);
    setAnchorEl(null);
  };

  return img ? (
    <ImageUploadContainer>
      <StyledIconButton
        id={`${menuId}-trigger`}
        color="inherit"
        size="small"
        aria-label="Options"
        onClick={(ev) => {
          setAnchorEl(ev.currentTarget);
        }}
      >
        <MoreVert />
      </StyledIconButton>
      <Menu
        id={`${menuId}`}
        anchorEl={anchorEl}
        keepMounted
        open={Boolean(anchorEl)}
        onClose={() => {
          setAnchorEl(null);
        }}
      >
        <MenuItem component="a" href={img} target="_blank">
          Download
        </MenuItem>
        <MenuItem onClick={handleRemove} disabled={disabled}>
          Remove
        </MenuItem>
      </Menu>
      <ImageWrapper sx={backgroundColor ? { backgroundColor } : undefined}>
        <img
          width={44}
          height={44}
          src={img}
          alt="embedded img"
          style={{ display: "block", height: "auto" }}
        />
      </ImageWrapper>
    </ImageUploadContainer>
  ) : (
    <ImageUploadContainer>
      <PublicFileUploadButton
        aria-label="Upload image"
        tooltipTitle="Drop file here"
        onChange={(newUrl) => {
          setAnchorEl(null);
          onChange && onChange(newUrl);
        }}
        disabled={disabled}
        acceptedFileTypes={acceptedFileTypes}
      />
    </ImageUploadContainer>
  );
}
