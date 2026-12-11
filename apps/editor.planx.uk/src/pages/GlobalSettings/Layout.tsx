import ArticleIcon from "@mui/icons-material/Article";
import ErrorOutlineOutlined from "@mui/icons-material/ErrorOutlineOutlined";
import { linkOptions } from "@tanstack/react-router";
import type { PropsWithChildren } from "react";

import SettingsLayout, {
  type SettingsLink,
} from "../FlowEditor/components/Settings/SettingsLayout";

const GlobalSettingsLayout: React.FC<PropsWithChildren> = ({ children }) => {
  const settingsLinks: SettingsLink[] = [
    {
      label: "Footer elements",
      link: linkOptions({ to: "/app/global-settings/footer" }),
      icon: ArticleIcon,
    },
    {
      label: "Downtime banner",
      link: linkOptions({ to: "/app/global-settings/downtime-banner" }),
      icon: ErrorOutlineOutlined,
    },
  ];

  return (
    <SettingsLayout title="Global settings" settingsLinks={settingsLinks}>
      {children}
    </SettingsLayout>
  );
};

export default GlobalSettingsLayout;
