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

import { BRANDING_STATUS_DISPLAY } from "./constants";

interface BrandingRowProps {
  label: string;
  status: StripeBrandingItemStatus;
  defaultLabel?: string;
  colour?: string | null;
}

const BrandingRow: React.FC<BrandingRowProps> = ({
  label,
  status,
  defaultLabel,
  colour,
}) => {
  const display = BRANDING_STATUS_DISPLAY[status];
  const chipLabel =
    status === "default" && defaultLabel ? defaultLabel : display.label;

  return (
    <Box
      component="li"
      sx={{ display: "flex", alignItems: "center", gap: 1.5 }}
    >
      <Typography variant="body2" sx={{ minWidth: 120 }}>
        {label}
      </Typography>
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

const ColourRow: React.FC<{ label: string; colour: StripeBrandingColour }> = ({
  label,
  colour,
}) => (
  <BrandingRow
    label={label}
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
}) => (
  <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
    <Typography variant="body1">Branding</Typography>
    {/* Two columns - images on the first row, colours on the second */}
    <Box
      component="ul"
      sx={{
        listStyle: "none",
        padding: 0,
        margin: 0,
        display: "grid",
        gridTemplateColumns: { xs: "1fr", sm: "repeat(2, max-content)" },
        columnGap: 4,
        rowGap: 1,
      }}
    >
      <BrandingRow
        label="Logo"
        status={branding.logo}
        defaultLabel="PlanX logo"
      />
      <BrandingRow label="Icon" status={branding.icon} />
      <ColourRow label="Brand colour" colour={branding.primaryColour} />
      <ColourRow label="Accent colour" colour={branding.secondaryColour} />
    </Box>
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
      Shown on Checkout pages, and in emails directly from Stripe to the payer.
      PlanX sets the colours automatically for you but the logo must be set
      manually.
    </Typography>
  </Box>
);

export default Branding;
