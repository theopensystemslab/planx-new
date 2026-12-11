import type { Components, Theme } from "@mui/material/styles";
import type {} from "@mui/x-data-grid/themeAugmentation";

import { buttonComponents } from "./buttons";
import { cssBaselineComponents } from "./cssBaseline";
import { dataDisplayComponents } from "./dataDisplay";
import { inputComponents } from "./inputs";
import { surfaceComponents } from "./surfaces";

// MUI component default props and style overrides
export const components: Components<Omit<Theme, "components">> = {
  ...cssBaselineComponents,
  ...buttonComponents,
  ...dataDisplayComponents,
  ...inputComponents,
  ...surfaceComponents,
};
