import { useQuery } from "@apollo/client";
import EmailIcon from "@mui/icons-material/Email";
import GavelIcon from "@mui/icons-material/Gavel";
import HelpIcon from "@mui/icons-material/Help";
import InfoIcon from "@mui/icons-material/Info";
import PrivacyTipIcon from "@mui/icons-material/PrivacyTip";
import StarIcon from "@mui/icons-material/Star";
import VisibilityIcon from "@mui/icons-material/Visibility";
import { linkOptions, useParams } from "@tanstack/react-router";
import { BREADCRUMBS_HEIGHT } from "components/Breadcrumbs";
import { useStore } from "pages/FlowEditor/lib/store";

import SettingsLayout, { type SettingsLink } from "../SettingsLayout";
import { GET_FLOW_TEMPLATE_STATUS } from "./Template/queries";
import type { GetFlowTemplateStatus } from "./Template/types";
import { useGetIsService } from "./Visibility/IsService/queries";

interface Props {
  children: React.ReactNode;
}

const FlowSettingsLayout: React.FC<Props> = ({ children }) => {
  const [flowId, isPattern] = useStore((state) => [state.id, state.isPattern]);
  const { team, flow } = useParams({ from: "/_authenticated/app/$team/$flow" });

  const { data: templateData } = useQuery<GetFlowTemplateStatus>(
    GET_FLOW_TEMPLATE_STATUS,
    {
      variables: { flowId },
    },
  );

  const isTemplated = templateData?.flow.templatedFrom !== null;

  const { data: isServiceData } = useGetIsService(flowId);
  const isService = isServiceData?.flow.isService;

  const flowParams = { team, flow };

  const visibility: SettingsLink = {
    label: "Visibility",
    link: linkOptions({
      to: "/app/$team/$flow/settings/visibility",
      params: flowParams,
    }),
    icon: VisibilityIcon,
  };

  const about: SettingsLink = {
    label: "About",
    link: linkOptions({
      to: "/app/$team/$flow/settings/about",
      params: flowParams,
    }),
    icon: InfoIcon,
  };

  const legalDisclaimer: SettingsLink = {
    label: "Legal disclaimer",
    link: linkOptions({
      to: "/app/$team/$flow/settings/legal-disclaimer",
      params: flowParams,
    }),
    icon: GavelIcon,
  };

  const helpPage: SettingsLink = {
    label: "Help page",
    link: linkOptions({
      to: "/app/$team/$flow/settings/pages/help",
      params: flowParams,
    }),
    icon: HelpIcon,
  };

  const privacyPage: SettingsLink = {
    label: "Privacy page",
    link: linkOptions({
      to: "/app/$team/$flow/settings/pages/privacy",
      params: flowParams,
    }),
    icon: PrivacyTipIcon,
  };

  const templates: SettingsLink = {
    label: "Templates",
    link: linkOptions({
      to: "/app/$team/$flow/settings/templates",
      params: flowParams,
    }),
    icon: StarIcon,
    condition: Boolean(templateData?.flow.templatedFrom),
  };

  const emails: SettingsLink = {
    label: "Emails",
    link: linkOptions({
      to: "/app/$team/$flow/settings/emails",
      params: flowParams,
    }),
    icon: EmailIcon,
  };

  const serviceSettingsLinks = [
    visibility,
    about,
    legalDisclaimer,
    helpPage,
    privacyPage,
    templates,
    emails,
  ];

  const flowSettingsLinks =
    isTemplated === false ? [] : [visibility, templates];

  const patternsSettingsLinks = [visibility, about];

  const getSettingsLinks = (isPattern: boolean, isService?: boolean) => {
    if (isPattern) return patternsSettingsLinks;
    if (isService) return serviceSettingsLinks;
    return flowSettingsLinks;
  };

  return (
    <SettingsLayout
      title="Flow settings"
      settingsLinks={getSettingsLinks(isPattern, isService)}
      topOffset={BREADCRUMBS_HEIGHT}
    >
      {children}
    </SettingsLayout>
  );
};

export default FlowSettingsLayout;
