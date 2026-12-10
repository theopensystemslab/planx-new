import type { SxProps, Theme } from "@mui/material/styles";
import { styled } from "@mui/material/styles";
import React, { Fragment } from "react";
import { FONT_WEIGHT_BOLD } from "theme";

export interface DescriptionListItem {
  term: string;
  details: React.ReactNode;
}

export type DescriptionListSpacing = "default" | "compact";

interface DescriptionListProps {
  data: DescriptionListItem[];
  spacing?: DescriptionListSpacing;
  hideLastBorder?: boolean;
  sx?: SxProps<Theme>;
}

interface ListProps {
  spacing: DescriptionListSpacing;
  hideLastBorder: boolean;
}

const List = styled("dl", {
  shouldForwardProp: (prop) => prop !== "spacing" && prop !== "hideLastBorder",
})<ListProps>(({ theme, spacing, hideLastBorder }) => ({
  display: "grid",
  gridTemplateColumns: "1fr 2fr",
  "& > *": {
    borderBottom: "1px solid",
    borderColor: theme.vars.palette.divider,
    paddingBottom: theme.spacing(spacing === "compact" ? 1 : 2),
    paddingTop: theme.spacing(spacing === "compact" ? 1 : 2),
    verticalAlign: "top",
    margin: 0,
  },
  ...(spacing === "compact" && {
    "& > dt": {
      ...theme.typography.body2,
      fontWeight: "normal",
    },
  }),
  ...(hideLastBorder && {
    "& > *:nth-last-of-type(1)": { borderBottom: "none" },
  }),
}));

const Term = styled("dt")(() => ({
  fontWeight: FONT_WEIGHT_BOLD,
}));

const Details = styled("dd")(() => ({
  paddingLeft: "10px",
}));

export const DescriptionList: React.FC<DescriptionListProps> = ({
  data,
  spacing = "default",
  hideLastBorder = false,
  sx,
}) => (
  <List spacing={spacing} hideLastBorder={hideLastBorder} sx={sx}>
    {data.map(({ term, details }, index) => (
      <Fragment key={index}>
        <Term>{term}</Term>
        <Details>{details}</Details>
      </Fragment>
    ))}
  </List>
);
