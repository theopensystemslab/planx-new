import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import AlternateEmailIcon from "@mui/icons-material/AlternateEmail";
import ExtensionIcon from "@mui/icons-material/Extension";
import LockIcon from "@mui/icons-material/Lock";
import MapIcon from "@mui/icons-material/Map";
import PaletteIcon from "@mui/icons-material/Palette";
import { linkOptions, useParams } from "@tanstack/react-router";
import { useStore } from "pages/FlowEditor/lib/store";
import type { PropsWithChildren } from "react";

import SettingsLayout, { type SettingsLink } from "../SettingsLayout";

const TeamSettingsLayout: React.FC<PropsWithChildren> = ({ children }) => {
  const [isPlatformAdmin] = useStore((state) => [state.user?.isPlatformAdmin]);

  const { team } = useParams({ from: "/_authenticated/app/$team" });

  const settingsLinks: SettingsLink[] = [
    {
      label: "Contact information",
      link: linkOptions({
        to: "/app/$team/settings/contact",
        params: { team },
      }),
      icon: AlternateEmailIcon,
    },
    {
      label: "GIS data",
      link: linkOptions({
        to: "/app/$team/settings/gis-data",
        params: { team },
      }),
      icon: MapIcon,
    },
    {
      label: "Payments",
      link: linkOptions({
        to: "/app/$team/settings/payments",
        params: { team },
      }),
      icon: AccountBalanceIcon,
    },
    {
      label: "Integrations",
      link: linkOptions({
        to: "/app/$team/settings/integrations",
        params: { team },
      }),
      icon: ExtensionIcon,
    },
    {
      label: "Design",
      link: linkOptions({ to: "/app/$team/settings/design", params: { team } }),
      icon: PaletteIcon,
    },
    ...(isPlatformAdmin
      ? [
          {
            label: "Advanced",
            link: linkOptions({
              to: "/app/$team/settings/advanced",
              params: { team },
            }),
            icon: LockIcon,
          },
        ]
      : []),
  ];

  return (
    <SettingsLayout title="Team settings" settingsLinks={settingsLinks}>
      {children}
    </SettingsLayout>
  );
};

export default TeamSettingsLayout;
