import ListItem from "@mui/material/ListItem";
import type { NodeTag } from "@opensystemslab/planx-core/types";
import { ComponentType as TYPES } from "@opensystemslab/planx-core/types";
import { useFormikWithRef } from "@planx/components/shared/useFormikWithRef";
import type { FormikProps } from "formik";
import { ModalFooter } from "ui/editor/ModalFooter";
import ModalSection from "ui/editor/ModalSection";
import ModalSectionContent from "ui/editor/ModalSectionContent";
import { TemplatedNodeInstructions } from "ui/editor/TemplatedNodeInstructions";
import AutocompleteInput from "ui/shared/Autocomplete/AutocompleteInput";
import { RenderGroupHeaderBlock } from "ui/shared/Autocomplete/components/RenderGroupHeaderBlock";
import ErrorWrapper from "ui/shared/ErrorWrapper";
import Input from "ui/shared/Input/Input";
import InputRow from "ui/shared/InputRow";
import { PopupIcon } from "ui/shared/PopUpIcon";

import { validationSchema } from "./model";
import type { Flow, FlowAutocompleteListProps } from "./types";

const renderOption: FlowAutocompleteListProps["renderOption"] = (
  props,
  option,
) => {
  if (option === null) return;
  return (
    <ListItem
      {...props}
      key={option.id}
      id={option.id}
      data-testid={`flow-${option.id}`}
      sx={(theme) => ({ paddingY: `${theme.spacing(1.25)}` })}
    >
      {option.name}
    </ListItem>
  );
};

const renderGroup: FlowAutocompleteListProps["renderGroup"] = (params) => {
  return (
    <RenderGroupHeaderBlock
      key={params.key}
      params={params}
      displayName={params.group}
    />
  );
};

interface ExternalPortalFormData {
  flow: Flow | null;
  flowId: string | null;
  description: string;
  tags: NodeTag[];
  notes: string;
  isTemplatedNode: boolean;
  templatedNodeInstructions: string;
  areTemplatedNodeInstructionsRequired: boolean;
}

const ExternalPortalForm: React.FC<{
  flowId?: string;
  description?: string;
  notes?: string;
  handleSubmit?: (val: any) => void;
  flows?: Array<Flow>;
  tags?: NodeTag[];
  disabled?: boolean;
  isTemplatedNode?: boolean;
  templatedNodeInstructions?: string;
  areTemplatedNodeInstructionsRequired?: boolean;
  formikRef?: {
    current: FormikProps<ExternalPortalFormData> | null;
    onDirtyChange: (dirty: boolean) => void;
  };
}> = ({
  handleSubmit,
  flowId,
  description = "",
  flows = [],
  tags = [],
  notes = "",
  disabled = false,
  isTemplatedNode = false,
  templatedNodeInstructions = "",
  areTemplatedNodeInstructionsRequired = false,
  formikRef,
}) => {
  const formik = useFormikWithRef<ExternalPortalFormData>(
    {
      initialValues: {
        flow: flows.find((flow) => flow.id === flowId) || null,
        flowId: flowId || null,
        description,
        tags,
        notes,
        isTemplatedNode,
        templatedNodeInstructions,
        areTemplatedNodeInstructionsRequired,
      },
      onSubmit: (data) => {
        if (handleSubmit) {
          handleSubmit({ type: TYPES.ExternalPortal, data });
        }
      },
      validationSchema,
    },
    formikRef,
  );

  return (
    <form id="modal" onSubmit={formik.handleSubmit} data-testid="form">
      <TemplatedNodeInstructions
        isTemplatedNode={isTemplatedNode}
        templatedNodeInstructions={templatedNodeInstructions}
        areTemplatedNodeInstructionsRequired={
          areTemplatedNodeInstructionsRequired
        }
      />
      <ModalSection>
        <ModalSectionContent>
          <span>
            Nest all content from another flow inline within this flow. Deleting
            this node does NOT delete the flow that it references.
          </span>
        </ModalSectionContent>
        <ModalSectionContent key={"flow-section"} title="Pick a flow">
          <span>
            Only <em>flows</em> can be nested, not <em>services</em>. If the
            dropdown is missing content you expect to see listed, please ensure
            it is categorised correctly.
          </span>
          <ErrorWrapper error={formik.errors.flowId}>
            <AutocompleteInput<Flow>
              data-testid="flowId"
              id="flowId"
              role="status"
              placeholder=""
              aria-atomic={true}
              aria-live="polite"
              fullWidth
              popupIcon={PopupIcon}
              value={formik.values.flow}
              onChange={(_event, value: string | Flow | null) => {
                if (typeof value !== "string") {
                  formik.setFieldValue("flow", value);
                  value?.id && formik.setFieldValue("flowId", value.id);
                }
              }}
              options={flows}
              groupBy={(option) => option && option.team}
              getOptionLabel={(option: string | Flow | null) => {
                if (typeof option !== "string" && option) {
                  return `${option.team} - ${option?.name}`;
                } else {
                  return "";
                }
              }}
              renderOption={renderOption}
              renderGroup={renderGroup}
              slotProps={{
                listbox: {
                  sx: (theme) => ({
                    paddingY: 0,
                    backgroundColor: theme.vars.palette.background.default,
                  }),
                },
                popper: {
                  placement: "bottom-start",
                  modifiers: [{ name: "flip", enabled: false }],
                },
              }}
              clearOnEscape
              handleHomeEndKeys
              autoHighlight
              forcePopupIcon={true}
              disabled={disabled}
              sx={{ mt: 1 }}
            />
          </ErrorWrapper>
        </ModalSectionContent>
        <ModalSectionContent title="Internal description">
          <InputRow>
            <Input
              name="description"
              onChange={formik.handleChange}
              placeholder="Describe the content of this flow"
              multiline
              rows={3}
              value={formik.values.description}
              disabled={disabled}
            />
          </InputRow>
        </ModalSectionContent>
      </ModalSection>
      <ModalFooter
        formik={formik}
        showMoreInformation={false}
        disabled={disabled}
      />
    </form>
  );
};

export default ExternalPortalForm;
