import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import type {
  StripeAccountBranding,
  StripeBrandingColour,
  StripeBrandingItemStatus,
} from "lib/api/stripe/types";
import React from "react";
import type { DescriptionListItem } from "ui/public/DescriptionList";
import { DescriptionList } from "ui/public/DescriptionList";

import { BRANDING_STATUS_DISPLAY } from "./constants";

interface BrandingStatusProps {
  status: StripeBrandingItemStatus;
  defaultLabel?: string;
  colour?: string | null;
}

const BrandingStatus: React.FC<BrandingStatusProps> = ({
  status,
  defaultLabel,
  colour,
}) => {
  const display = BRANDING_STATUS_DISPLAY[status];
  const chipLabel =
    status === "default" && defaultLabel ? defaultLabel : display.label;

  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
      <Chip label={chipLabel} color={display.color} size="small" />
      {colour && (
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
          <Box
            aria-hidden
            sx={{
              width: 16,
              height: 16,
              borderRadius: 0.5,
              border: 1,
              borderColor: "border.main",
              backgroundColor: colour,
            }}
          />
          <Typography variant="body2" sx={{ color: "text.secondary" }}>
            {colour}
          </Typography>
        </Box>
      )}
    </Box>
  );
};

const colourDetails = (colour: StripeBrandingColour) => (
  <BrandingStatus
    status={colour.status}
    defaultLabel="Stripe default"
    colour={colour.value}
  />
);

interface BrandingProps {
  branding: StripeAccountBranding;
  brandingSettingsUrl: string;
}

export const Branding: React.FC<BrandingProps> = ({
  branding,
  brandingSettingsUrl,
}) => {
  const brandingData: DescriptionListItem[] = [
    {
      term: "Logo",
      details: (
        <BrandingStatus status={branding.logo} defaultLabel="PlanX logo" />
      ),
    },
    { term: "Icon", details: <BrandingStatus status={branding.icon} /> },
    { term: "Brand colour", details: colourDetails(branding.primaryColour) },
    {
      term: "Accent colour",
      details: colourDetails(branding.secondaryColour),
    },
  ];

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
      <Typography variant="body1">Branding</Typography>
      <DescriptionList
        data={brandingData}
        sx={{
          "& > *": { py: 1 },
          "& > dt": { fontWeight: "normal" },
          "& > *:nth-last-of-type(1)": { borderBottom: "none" },
        }}
      />
      <Box>
        <Link
          href={brandingSettingsUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          Set your branding in the Stripe dashboard (opens in a new tab)
        </Link>
      </Box>
      <Typography variant="caption" sx={{ color: "text.secondary" }}>
        Shown on Checkout pages, and in emails directly from Stripe to the
        payer. Plan✕ sets the colours automatically for you but the logo must be
        set manually.
      </Typography>
    </Box>
  );
};

export default Branding;
