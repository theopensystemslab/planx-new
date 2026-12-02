import { getValidSchemaValues } from "@opensystemslab/planx-core";
import { ComponentType as TYPES } from "@opensystemslab/planx-core/types";
import { useFormikWithRef } from "@planx/components/shared/useFormikWithRef";
import { ModalFooter } from "ui/editor/ModalFooter";
import ModalSection from "ui/editor/ModalSection";
import ModalSectionContent from "ui/editor/ModalSectionContent";
import RichTextInput from "ui/editor/RichTextInput/RichTextInput";
import { TemplatedNodeInstructions } from "ui/editor/TemplatedNodeInstructions";
import ErrorWrapper from "ui/shared/ErrorWrapper";
import Input from "ui/shared/Input/Input";
import InputRow from "ui/shared/InputRow";
import { Switch } from "ui/shared/Switch";

import { DataFieldAutocomplete } from "../shared/DataFieldAutocomplete";
import type { EditorProps } from "../shared/types";
import type { FileUpload } from "./model";
import { parseFileUpload, validationSchema } from "./model";

type Props = EditorProps<TYPES.FileUpload, FileUpload>;

function Component(props: Props) {
  const formik = useFormikWithRef<FileUpload>(
    {
      initialValues: parseFileUpload(props.node?.data),
      onSubmit: (newValues) => {
        if (props.handleSubmit) {
          props.handleSubmit({ type: TYPES.FileUpload, data: newValues });
        }
      },
      validationSchema,
    },
    props.formikRef,
  );

  // Rather than default to generic `useStore().getFlowSchema()`
  //   File Upload components can specifically suggest based on ODP Schema enum options
  const schema = getValidSchemaValues("FileType") || [];
  // // Additionally ensure that existing initial values are supported & pre-populated on load
  if (formik.initialValues?.fn && !schema?.includes(formik.initialValues.fn))
    schema.push(formik.initialValues.fn);

  return (
    <form onSubmit={formik.handleSubmit} id="modal">
      <TemplatedNodeInstructions
        isTemplatedNode={formik.values.isTemplatedNode}
        templatedNodeInstructions={formik.values.templatedNodeInstructions}
        areTemplatedNodeInstructionsRequired={
          formik.values.areTemplatedNodeInstructionsRequired
        }
      />
      <ModalSection>
        <ModalSectionContent>
          <InputRow>
            <Input
              format="bold"
              placeholder="Title"
              name="title"
              value={formik.values.title}
              onChange={formik.handleChange}
              disabled={props.disabled}
              errorMessage={formik.errors.title}
            />
          </InputRow>
          <InputRow>
            <RichTextInput
              placeholder="Description"
              name="description"
              value={formik.values.description}
              onChange={formik.handleChange}
              disabled={props.disabled}
              errorMessage={formik.errors.description}
            />
          </InputRow>
          <InputRow>
            <ErrorWrapper error={formik.errors.fn}>
              <DataFieldAutocomplete
                schema={schema}
                value={formik.values.fn}
                onChange={(value) => formik.setFieldValue("fn", value)}
                disabled={props.disabled}
                allowCustomValues={false}
              />
            </ErrorWrapper>
          </InputRow>
          <InputRow>
            <Switch
              checked={Boolean(formik.values.maxFiles === 1)}
              onChange={() =>
                formik.setFieldValue(
                  "maxFiles",
                  formik.values.maxFiles === 1 ? 0 : 1,
                )
              }
              label="Limit to one file"
              disabled={props.disabled}
            />
          </InputRow>
          <InputRow>
            <Switch
              checked={formik.values.showDrawingNumber}
              onChange={() =>
                formik.setFieldValue(
                  "showDrawingNumber",
                  !formik.values.showDrawingNumber,
                )
              }
              label="Show an optional drawing number input for each uploaded file"
              disabled={props.disabled}
            />
          </InputRow>
        </ModalSectionContent>
      </ModalSection>
      <ModalFooter formik={formik} disabled={props.disabled} />
    </form>
  );
}

export default Component;
