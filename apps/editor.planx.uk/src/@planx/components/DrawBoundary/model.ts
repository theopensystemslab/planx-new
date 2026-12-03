import type { Feature } from "geojson";
import { richText } from "lib/yupExtensions";
import type { SchemaOf } from "yup";
import { object, string } from "yup";

import type { BaseNodeData } from "../shared";
import { baseNodeDataValidationSchema, parseBaseNodeData } from "../shared";

export enum DrawBoundaryUserAction {
  Accept = "Accepted the title boundary",
  Amend = "Amended the title boundary",
  Draw = "Drew a custom boundary",
  Upload = "Uploaded a location plan",
}

export interface DrawBoundary extends BaseNodeData {
  title: string;
  description: string;
  titleForUploading: string;
  descriptionForUploading: string;
  fn: string;
}

export const parseDrawBoundary = (
  data: Record<string, any> | undefined,
): DrawBoundary => ({
  ...parseBaseNodeData(data),
  title: data?.title || defaultContent?.["title"],
  description: data?.description || defaultContent?.["description"],
  titleForUploading:
    data?.titleForUploading || defaultContent?.["titleForUploading"],
  descriptionForUploading:
    data?.descriptionForUploading ||
    defaultContent?.["descriptionForUploading"],
  fn: defaultContent?.["fn"], // input is disabled, no need to account for data?.fn
  info: data?.info || defaultContent?.["info"],
  policyRef: data?.policyRef || defaultContent?.["policyRef"],
  howMeasured: data?.howMeasured || defaultContent?.["howMeasured"],
  definitionImg: data?.definitionImg || defaultContent?.["definitionImg"],
});

export const PASSPORT_UPLOAD_KEY = "locationPlan" as const; // not added to editor yet
export const PASSPORT_COMPONENT_ACTION_KEY = "drawBoundary.action" as const; // internal use only

// The Planning Data request URL fails at around 320 boundary points, so this sets a safe limit for boundaries
export const MAX_BOUNDARY_POINTS = 270;

export const countBoundaryPoints = ({ geometry }: Feature): number => {
  if (geometry.type === "Polygon") return geometry.coordinates.flat().length;
  if (geometry.type === "MultiPolygon")
    return geometry.coordinates.flat(2).length;
  return 0;
};

// Default content as of February 2026
//   Rather than editing HTML directly here, try updating component directly via editor rich text inputs then running
//   `copy(window.api.getState().flow["{your node id}"].data)` and pasting here
const defaultContent: DrawBoundary = {
  info: "<p>This outline identifies the location of the proposed changes on a map. It helps us tell you if there are any planning constraints that might affect your project. It is sometimes called a &apos;red line drawing&apos; or &apos;location plan&apos;.</p>",
  title: "Check or amend the outline of your property and works",
  policyRef:
    '<p><a target="_blank" rel="noopener noreferrer nofollow" href="https://www.legislation.gov.uk/uksi/2015/595/article/7">The Town and Country Planning (Development Management Procedure) (England) Order 2015</a>,</p><p><a target="_blank" rel="noopener noreferrer nofollow" href="https://www.gov.uk/government/collections/planning-practice-guidance">Planning Practice Guidance (PPG)</a></p>',
  description:
    "<p>Select continue if the red line includes:</p><ul><li><p>the outline of your property boundary</p></li><li><p>any works outside the property boundary</p></li><li><p>areas that will be closed off or you'll need access to during the works</p></li></ul><p>If the red line is wrong go to <strong>More information</strong> for help.</p>",
  howMeasured:
    '<p>We have pre-populated the map with a red outline that includes the entire property using information from Land Registry.</p><p>In some cases, this outline might not include all the works or the areas that will be closed off. This might be because you\'re proposing works to a public highway (such as a dropped kerb), doing works that involve multiple properties, or works to a building that is part of a larger estate.</p><p>In these cases, you should amend the red outline by dragging the edges, or erase it by clicking the 🗑️-icon on the map and draw a new outline.</p><p></p><h1>How to draw and amend the outline</h1><ol><li><p>Move the cursor to the corner you want to start with and click or tap once.<br><br></p><img src="https://api.editor.planx.uk/file/public/9axlxbxo/Draw%20boundary_step%201.png" alt="Move the cursor to the corner you want to start with and click or tap once."><p><br></p></li><li><p>Move the cursor to the next corner and click or tap.<br><br></p><img src="https://api.editor.planx.uk/file/public/5npyu7aq/Draw%20boundary_step%202.png" alt="Move the cursor to the next corner and click or tap."><p><br></p></li><li><p>Repeat until you have the shape you need.<br><br></p><img src="https://api.editor.planx.uk/file/public/3ddotc4q/Draw%20boundary_step%203.png" alt="Repeat until you have the shape you need."><p><br></p></li><li><p>Click or tap the last corner again to stop drawing.<br><br></p><img src="https://api.editor.planx.uk/file/public/pen82j73/Draw%20boundary_step%204.png" alt="Click or tap the last corner again to stop drawing."><p><br></p></li><li><p>To amend the outline, click or tap on a line and drag it into a new position.<br><br></p><img src="https://api.editor.planx.uk/file/public/ko11wuez/Draw%20boundary_step%205.png" alt="To amend the outline, click or tap on a line and drag it into a new position"><p></p></li></ol><p></p>',
  fn: "proposal.site",
  titleForUploading: "Upload a location plan",
  descriptionForUploading:
    "<p>Your location plan must:</p><ul><li><p>be based on an accurate, recognisable map</p></li><li><p>be drawn to a scale, labelled, and/or marked with a scale bar</p></li><li><p>show the site outline in red</p></li><li><p>include a north point</p></li></ul><p></p>",
};

export const validationSchema: SchemaOf<DrawBoundary> =
  baseNodeDataValidationSchema.concat(
    object({
      title: string().required("Enter a title"),
      description: richText().required("Enter a description"),
      titleForUploading: string().required(
        "Enter a title for the upload section",
      ),
      descriptionForUploading: richText().required(
        "Enter a description for the upload section",
      ),
      fn: string().nullable().required("Enter a data field"),
    }),
  );
