import { useTheme } from "@mui/material/styles";
import type { SvgIconProps } from "@mui/material/SvgIcon";
import SvgIcon from "@mui/material/SvgIcon";

export default function ToggleOverlay(props: SvgIconProps) {
  const theme = useTheme();
  // SVG presentation attributes (e.g. fill="...") don't support CSS variables, so use inline styles
  const inactiveColor = { fill: theme.vars.palette.text.disabled };
  const overlayColor = { fill: theme.vars.palette.background.paper };

  return (
    <SvgIcon {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
      <polygon
        points="0 0 1.45 0 24 22.5 24 24 22.46 24 0 1.52 0 0"
        style={inactiveColor}
      />
      <polygon
        points="1.45 0 4.48 0 24 19.55 24 22.5 1.45 0"
        style={overlayColor}
      />
    </SvgIcon>
  );
}
