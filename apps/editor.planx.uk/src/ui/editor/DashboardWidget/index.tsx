import Box from "@mui/material/Box";
import type { SxProps, Theme } from "@mui/material/styles";
import { styled } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import type { LinkOptions, RegisteredRouter } from "@tanstack/react-router";
import { BadgeChip } from "components/EditorNavMenu/styles";
import { cardBoxShadow, FONT_WEIGHT_SEMI_BOLD } from "theme";
import { CustomLink } from "ui/shared/CustomLink/CustomLink";

type WidgetLinkOptions = LinkOptions<RegisteredRouter> & { label: string };

type HeaderSlot =
  | { link?: never; headerAction?: never }
  | { link: WidgetLinkOptions; headerAction?: never }
  | { headerAction: React.ReactNode; link?: never };

type DashboardWidgetProps = {
  title: string;
  subtitle?: string;
  count?: number;
  children: React.ReactNode;
  sx?: SxProps<Theme>;
} & HeaderSlot;

const Root = styled(Box)(({ theme }) => ({
  backgroundColor: theme.vars.palette.background.default,
  border: `1px solid ${theme.vars.palette.border.light}`,
  borderRadius: theme.shape.borderRadius,
  boxShadow: cardBoxShadow,
  display: "flex",
  flexDirection: "column",
  height: "400px",
  zIndex: 1,
}));

const Header = styled(Box)(({ theme }) => ({
  display: "flex",
  alignItems: "baseline",
  justifyContent: "space-between",
  padding: theme.spacing(2),
}));

const StyledWidgetLink = styled(CustomLink)(({ theme }) => ({
  fontSize: theme.typography.body2.fontSize,
  color: theme.vars.palette.text.primary,
  fontWeight: FONT_WEIGHT_SEMI_BOLD,
  "&:hover": {
    textDecorationThickness: "2px",
  },
})) as typeof CustomLink;

export const WidgetLink = ({ label, ...linkProps }: WidgetLinkOptions) => (
  <StyledWidgetLink
    {...(linkProps as React.ComponentProps<typeof StyledWidgetLink>)}
  >
    {label}
  </StyledWidgetLink>
);

export const DashboardWidget: React.FC<DashboardWidgetProps> = ({
  title,
  subtitle,
  count,
  link,
  headerAction,
  children,
  sx,
}) => (
  <Root sx={sx}>
    <Header sx={headerAction ? { alignItems: "center", py: 1 } : undefined}>
      <Box sx={{ display: "flex", alignItems: "baseline", gap: 1 }}>
        <Typography variant="h3" component="h2">
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="body2" color="textSecondary">
            {subtitle}
          </Typography>
        )}
        {count !== undefined && count > 0 && (
          <BadgeChip
            label={count}
            color="info"
            sx={{ transform: "translateY(-4px)" }}
          />
        )}
      </Box>
      {headerAction}
      {link && <WidgetLink {...link} />}
    </Header>
    {children}
  </Root>
);
