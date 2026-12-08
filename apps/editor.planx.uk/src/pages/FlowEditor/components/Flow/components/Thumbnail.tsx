import Box from "@mui/material/Box";
import type { SxProps, Theme } from "@mui/material/styles";
import { useStore } from "pages/FlowEditor/lib/store";

export const Thumbnail: React.FC<{
  imageSource: string;
  imageAltText?: string;
  sx?: SxProps<Theme>;
}> = ({ imageSource, imageAltText, sx }) => {
  const showImages = useStore((state) => state.showImages);
  if (!showImages) return null;

  return (
    <Box
      sx={[
        {
          display: "block",
          width: "220px",
          height: "220px",
          objectFit: "contain",
          margin: "auto",
          bgcolor: "common.white",
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
      component="img"
      src={imageSource}
      alt={imageAltText}
    />
  );
};
