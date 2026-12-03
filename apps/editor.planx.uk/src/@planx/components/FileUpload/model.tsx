import type { BaseNodeData } from "@planx/components/shared";
import {
  baseNodeDataValidationSchema,
  parseBaseNodeData,
} from "@planx/components/shared";
import {
  isEncodedFilenameTooLong,
  isFilenameTooLong,
  MAX_FILENAME_LENGTH,
} from "@planx/file-upload";
import { richText } from "lib/yupExtensions";
import type { FileWithPath } from "react-dropzone";
import type { SchemaOf } from "yup";
import { array, boolean, number, object, string } from "yup";

export interface FileUpload extends BaseNodeData {
  title: string;
  fn: string;
  description?: string;
  maxFiles?: number;
  showDrawingNumber?: boolean;
}

export interface FileUploadSlot {
  file: FileWithPath;
  status: "success" | "error" | "uploading";
  progress: number;
  id: string;
  url?: string;
  drawingNumber: string | undefined;
  cachedSlot?: Omit<FileUploadSlot, "cachedSlot">;
}

export const parseFileUpload = (
  data: Record<string, any> | undefined,
): FileUpload => ({
  definitionImg: data?.definitionImg,
  description: data?.description || "",
  fn: data?.fn || "",
  howMeasured: data?.howMeasured,
  info: data?.info,
  notes: data?.notes || "",
  policyRef: data?.policyRef,
  title: data?.title || "",
  maxFiles: data?.maxFiles,
  showDrawingNumber: data?.showDrawingNumber || false,
  ...parseBaseNodeData(data),
});

export const slotsSchema = array()
  .required()
  .test({
    name: "minFileUploaded",
    message: "Upload at least one file",
    test: (slots?: Array<FileUploadSlot>) => {
      const isAtLeastOneFileUploaded = slots && slots.length > 0;
      return Boolean(isAtLeastOneFileUploaded);
    },
  })
  .test({
    name: "nonUploading",
    message: "Please wait for upload to complete",
    test: (slots?: Array<FileUploadSlot>) => {
      return Boolean(
        slots &&
        slots.length > 0 &&
        !slots.some((slot) => slot.status === "uploading"),
      );
    },
  })
  .test({
    name: "errorStatus",
    message: "Remove files which failed to upload",
    test: (slots?: Array<FileUploadSlot>) => {
      return Boolean(
        slots &&
        slots.length > 0 &&
        !slots.some((slot) => slot.status === "error"),
      );
    },
  })
  .test({
    name: "fileLength",
    message: `Please ensure your file name is under ${MAX_FILENAME_LENGTH} characters long`,
    test: (slots?: Array<FileUploadSlot>) => {
      return Boolean(
        slots &&
        slots.every((slot) => !isFilenameTooLong(slot.file?.path ?? "")),
      );
    },
  })
  .test({
    name: "encodedFileLength",
    message: "Please reduce the length of the file name and try again",
    test: (slots?: Array<FileUploadSlot>) => {
      return Boolean(
        slots &&
        slots.every((slot) => !isEncodedFilenameTooLong(slot.file?.path ?? "")),
      );
    },
  });

export const validationSchema: SchemaOf<FileUpload> =
  baseNodeDataValidationSchema.concat(
    object({
      description: richText(),
      title: string().required("Enter a title"),
      fn: string().nullable().required("Enter a data field"),
      maxFiles: number().optional(),
      showDrawingNumber: boolean().optional(),
    }),
  );

export const fileUploadValidationSchema = ({
  required,
}: {
  required: boolean;
}) =>
  array().when([], {
    is: () => required,
    then: slotsSchema,
    otherwise: array().optional(),
  });
