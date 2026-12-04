import { ComponentType } from "@opensystemslab/planx-core/types";
import type { Option } from "@planx/components/Option/model";
import { optionValidationSchema } from "@planx/components/Option/model";
import { richText } from "lib/yupExtensions";
import { array, object, string } from "yup";

import type { BaseNodeData } from "..";
import { baseNodeDataValidationSchema, parseBaseNodeData } from "..";
import type { Child } from "../types";

/**
 * Base fields shared between Question and ResponsiveQuestion components
 */
export interface BaseQuestion extends BaseNodeData {
  fn?: string;
  text?: string;
  description?: string;
  img?: string;
}

export const baseQuestionValidationSchema = baseNodeDataValidationSchema.concat(
  object({
    text: string().required("Enter a question"),
    description: richText(),
    img: string(),
    fn: string().nullable(),
    options: array(optionValidationSchema).required(),
  }),
);

/**
 * Build child nodes from generated options
 */
export const buildChildren = (options: Option[]): Child[] =>
  options
    .filter((o) => o.data.text)
    .map((o) => ({
      id: o.id || undefined,
      type: ComponentType.Answer,
      data: o.data,
    }));

export const parseBaseQuestion = (
  data: Record<string, any> | undefined,
): BaseQuestion => ({
  fn: data?.fn || "",
  text: data?.text || "",
  description: data?.description || "",
  img: data?.img || "",
  ...parseBaseNodeData(data),
});

export enum QuestionLayout {
  Basic,
  Images,
  Descriptions,
}
