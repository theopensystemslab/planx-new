import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import type { Palette, Theme } from "@mui/material/styles";
import { styled } from "@mui/material/styles";
import type SvgIcon from "@mui/material/SvgIcon";
import Typography from "@mui/material/Typography";
import { getContrastTextColor } from "styleUtils";
import { styleForEachColorScheme } from "theme";

interface BannerColor {
  background: string;
  text: string;
}

interface BannerProps {
  heading?: string;
  headingId?: string;
  Icon?: typeof SvgIcon;
  iconTitle?: string;
  /**
   * Fixed colours, or a function selecting colours from the active colour scheme's palette
   * e.g. `(palette) => ({ background: palette.info.light, text: palette.text.primary })`
   */
  color?: BannerColor | ((palette: Palette) => BannerColor);
  children?: React.ReactNode;
}

interface RootProps {
  bannerColor?: BannerProps["color"];
}

const Root = styled(Box, {
  shouldForwardProp: (prop) => prop !== "bannerColor",
})<RootProps>(({ theme, bannerColor }) => ({
  display: "flex",
  justifyContent: "center",
  textAlign: "left",
  padding: theme.spacing(6, 0),
  position: "relative",
  width: "100%",
  minHeight: theme.spacing(10),
  // The link colour is calculated from the background, so is generated for each colour scheme
  ...styleForEachColorScheme(theme, (palette) => {
    const color =
      typeof bannerColor === "function" ? bannerColor(palette) : bannerColor;
    const background = color?.background || palette.background.paper;

    return {
      backgroundColor: background,
      color: color?.text || "currentColor",
      // Ensure the contrast text colour is applied for links
      "&& a": {
        color: getContrastTextColor(background, palette.primary.main),
      },
    };
  }),
}));

function Banner(props: BannerProps) {
  return (
    <Root bannerColor={props.color}>
      <Container
        maxWidth="contentWrap"
        sx={{ display: "flex", flexDirection: "column", gap: 2 }}
      >
        {props.Icon && (
          <props.Icon
            sx={{
              marginBottom: (theme: Theme) => theme.spacing(1),
              height: (theme: Theme) => theme.spacing(5),
              width: (theme: Theme) => theme.spacing(5),
              border: "3px solid",
              borderRadius: "50%",
            }}
            titleAccess={props.iconTitle}
          />
        )}
        {props.heading && (
          <Typography
            variant="h1"
            id={props.headingId}
            sx={{ textWrap: "balance" }}
          >
            {props.heading}
          </Typography>
        )}
        {props.children}
      </Container>
    </Root>
  );
}

export default Banner;
