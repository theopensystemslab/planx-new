import {
  baseNodeDataValidationSchema,
  moreInformationSchema,
} from "@planx/components/shared";
import {
  isEncodedFilenameTooLong,
  isFilenameTooLong,
  MAX_FILENAME_LENGTH,
} from "@planx/file-upload";
import { richText } from "lib/yupExtensions";
import type { TestContext } from "vitest";
import type { SchemaOf } from "yup";
import { array, boolean, mixed, object, string, ValidationError } from "yup";

import type { Rule } from "../shared/RuleBuilder/types";
import { Condition, Operator } from "../shared/RuleBuilder/types";
import { checkIfConditionalRule } from "../shared/RuleBuilder/utils";
import type {
  FileList,
  FileType,
  FileUploadAndLabel,
  FileUploadAndLabelSlot,
} from "./model";

const valFnSchema = mixed().when("condition", {
  is: checkIfConditionalRule,
  then: (schema) => schema.required(),
  otherwise: (schema) => schema.equals([undefined]),
});

const operatorSchema = mixed().when("condition", {
  is: checkIfConditionalRule,
  then: (schema) => schema.equals([Operator.Equals]).required(),
  otherwise: (schema) => schema.equals([undefined]),
});

export const ruleSchema: SchemaOf<Rule> = object({
  condition: mixed().oneOf(Object.values(Condition)).required(),
  operator: operatorSchema,
  val: valFnSchema,
  fn: valFnSchema,
});

export const fileTypeSchema: SchemaOf<FileType> = object({
  name: string().required("Name is required for all files"),
  fn: string().required("Data field is required for all files"),
  rule: ruleSchema,
  moreInformation: moreInformationSchema.optional(),
});

export const fileUploadAndLabelSchema: SchemaOf<FileUploadAndLabel> =
  baseNodeDataValidationSchema.concat(
    object({
      title: string().required("Enter a title"),
      description: richText(),
      fn: string(),
      fileTypes: array()
        .of(fileTypeSchema)
        .required("Add at least one file type")
        .min(1),
      hideDropZone: boolean(),
      showDrawingNumber: boolean().test({
        name: "notDrawingNumberAndHideDropZone",
        message:
          "Cannot both show a drawing number input and hide the drop zone",
        test: (value, { parent }) => !(value && parent.hideDropZone),
      }),
    }),
  );

interface SlotsSchemaTestContext extends TestContext {
  fileList: FileList;
}

export const slotsSchema = array()
  .required()
  .test({
    name: "minFileUploaded",
    test: (slots, ctx) => {
      const { context } = ctx.options;
      if (!context) throw new Error("Missing context for slotsSchema");
      if (!slots) throw new Error("Missing slots for slotsSchema");

      const { fileList } = context as SlotsSchemaTestContext;
      const noFilesAreRequired = Boolean(!fileList.required.length);
      if (noFilesAreRequired) return true;

      const isAtLeastOneFileUploaded = slots.length > 0;
      if (isAtLeastOneFileUploaded) return true;

      const requiredNames = fileList.required
        .map((type) => type.name)
        .join(", ");
      return ctx.createError({
        message: `Upload at least one file for: ${requiredNames}`,
      });
    },
  })
  .test({
    name: "nonUploading",
    message: "Please wait for upload to complete",
    test: (slots) => {
      const isAnyUploadInProgress = Boolean(
        slots?.some((slot) => slot.status === "uploading"),
      );
      return !isAnyUploadInProgress;
    },
  })
  .test({
    name: "errorStatus",
    message: "Remove files which failed to upload",
    test: (slots) => {
      const didAnyUploadFail = slots?.some((slot) => slot.status === "error");
      return !didAnyUploadFail;
    },
  })
  .test({
    name: "allFilesTagged",
    test: (slots, { createError }) => {
      if (!slots) return true;
      const errors: ValidationError[] = [];
      slots.forEach((slot) => {
        if (!slot.tags || slot.tags.length === 0) {
          errors.push(
            createError({
              path: slot.id,
              message: `File ${slot.file.name} is not labeled`,
            }),
          );
        }
      });

      return errors.length ? new ValidationError(errors) : true;
    },
  })
  .test({
    name: "allRequiredFilesUploaded",
    test: (slots, ctx) => {
      const fileList = ctx.options.context?.fileList as FileList;
      if (!fileList) return true;

      if (!slots || slots.length === 0) return true;

      const assignedTags = new Set(
        slots?.flatMap((s) => (s as FileUploadAndLabelSlot).tags || []),
      );

      const missingRequiredNames = fileList.required
        .filter((type) => !assignedTags.has(type.name))
        .map((type) => type.name);

      if (!missingRequiredNames.length) return true;

      return ctx.createError({
        message: `Upload and label files containing: ${missingRequiredNames.join(", ")}`,
      });
    },
  })
  .test({
    name: "fileLength",
    message: `Please ensure all file names are under ${MAX_FILENAME_LENGTH} characters long`,
    test: (slots?: Array<FileUploadAndLabelSlot>) => {
      return Boolean(
        slots &&
        slots.every((slot) => !isFilenameTooLong(slot.file?.path ?? "")),
      );
    },
  })
  .test({
    name: "encodedFileLength",
    message: "Please reduce the length of the file name and try again",
    test: (slots?: Array<FileUploadAndLabelSlot>) => {
      return Boolean(
        slots &&
        slots.every((slot) => !isEncodedFilenameTooLong(slot.file?.path ?? "")),
      );
    },
  });

/**
 * Helper to format the combined errors for the reducer
 */
export const formatValidationErrors = (err: ValidationError) => {
  const fileLabel: Record<string, string> = {};
  let fileList: string | undefined;

  err.inner.forEach((error) => {
    if (!error.path) {
      fileList = error.message;
    } else {
      fileLabel[error.path] = error.message;
    }
  });

  return { fileLabel, fileList };
};
