import Box from "@mui/material/Box";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { ComponentType as TYPES } from "@opensystemslab/planx-core/types";
import type { EditorProps } from "@planx/components/shared/types";
import { useFormikWithRef } from "@planx/components/shared/useFormikWithRef";
import { getIn } from "formik";
import { useStore } from "pages/FlowEditor/lib/store";
import InputGroup from "ui/editor/InputGroup";
import { ModalFooter } from "ui/editor/ModalFooter";
import ModalSection from "ui/editor/ModalSection";
import ModalSectionContent from "ui/editor/ModalSectionContent";
import RichTextInput from "ui/editor/RichTextInput/RichTextInput";
import { TemplatedNodeInstructions } from "ui/editor/TemplatedNodeInstructions";
import Checkbox from "ui/shared/Checkbox/Checkbox";
import ErrorWrapper from "ui/shared/ErrorWrapper";
import Input from "ui/shared/Input/Input";
import InputRow from "ui/shared/InputRow";

import type { PlanningConstraints } from "./model";
import { getAvailableDatasets, parseContent, validationSchema } from "./model";

type Props = EditorProps<TYPES.PlanningConstraints, PlanningConstraints>;

export default PlanningConstraintsComponent;

function PlanningConstraintsComponent(props: Props) {
  const teamSlug = useStore((state) => state.teamSlug);
  const availableDatasets = getAvailableDatasets(teamSlug);

  const formik = useFormikWithRef<PlanningConstraints>(
    {
      initialValues: parseContent(props.node?.data),
      onSubmit: (newValues) => {
        props.handleSubmit?.({
          type: TYPES.PlanningConstraints,
          data: newValues,
        });
      },
      validationSchema,
    },
    props.formikRef,
  );

  const changeSelectAll =
    (vals: string[] | undefined) =>
    (_event?: React.MouseEvent<HTMLButtonElement, MouseEvent> | undefined) => {
      let newCheckedVals: string[];
      if (vals?.length !== availableDatasets.length) {
        newCheckedVals = availableDatasets.map((d) => d.val);
      } else {
        newCheckedVals = [];
      }
      formik.setFieldValue("dataValues", newCheckedVals);
    };

  const changeDataset =
    (val: string) =>
    (_event?: React.MouseEvent<HTMLButtonElement, MouseEvent> | undefined) => {
      let newCheckedVals;
      if (formik.values.dataValues?.includes(val)) {
        newCheckedVals = formik.values.dataValues.filter((dv) => dv !== val);
      } else {
        newCheckedVals = formik.values.dataValues
          ? [...formik.values.dataValues, val]
          : [val];
      }
      formik.setFieldValue("dataValues", newCheckedVals);
    };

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
          <Typography variant="body2" sx={{ mb: 2 }}>
            Find documentation about{" "}
            <a
              href="https://opensystemslab.notion.site/How-Planning-constraints-work-06b64035fe6b40279387375ef3de49e4?pvs=4"
              target="_blank"
            >
              how constraints work in Plan✕ here
            </a>
            .
          </Typography>
          <InputGroup>
            <InputRow>
              <Input
                format="bold"
                name="title"
                placeholder={formik.values.title}
                value={formik.values.title}
                aria-label="Title"
                onChange={formik.handleChange}
                disabled={props.disabled}
                errorMessage={formik.errors.title}
              />
            </InputRow>
            <InputRow>
              <RichTextInput
                name="description"
                placeholder="Description"
                value={formik.values.description}
                onChange={formik.handleChange}
                disabled={props.disabled}
                errorMessage={formik.errors.description}
                inputProps={{ "aria-label": "Description" }}
              />
            </InputRow>
            <InputRow>
              <Input
                format="data"
                name="fn"
                placeholder={formik.values.fn}
                value={formik.values.fn}
                aria-label="Planning data field"
                disabled
              />
            </InputRow>
          </InputGroup>
          <InputGroup label="Select available constraints you want to check">
            <Typography variant="body2" sx={{ mb: 2 }}>
              Only select constraints that are available on{" "}
              <a href="https://planning.data.gov.uk/" target="_blank">
                Planning Data
              </a>
              . If you select constraints for which your team has not published
              data on Planning Data, the service may return inaccurate results.
              For example, if you select "Listed buildings" but this data is
              unavailable, users will be told that their property is not listed
              even if it is.
            </Typography>
            <ErrorWrapper error={getIn(formik.errors, "dataValues")}>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>
                        <Checkbox
                          id={"all-constraints-checkbox"}
                          checked={
                            availableDatasets.length ===
                            formik.values.dataValues?.length
                          }
                          onChange={changeSelectAll(formik.values.dataValues)}
                          disabled={props.disabled}
                          inputProps={{
                            "aria-label": "Select all constraints",
                          }}
                        />
                      </TableCell>
                      <TableCell
                        sx={{
                          fontSize: (theme) => theme.typography.h4.fontSize,
                        }}
                      >
                        All constraints
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {availableDatasets
                      .sort((a, b) => a.val.localeCompare(b.val))
                      .map((dataset, i: number) => (
                        <TableRow key={i}>
                          <TableCell sx={{ verticalAlign: "top" }}>
                            <Checkbox
                              id={`${dataset.val}-checkbox`}
                              checked={
                                formik.values.dataValues?.includes(
                                  dataset.val,
                                ) || false
                              }
                              onChange={changeDataset(dataset.val)}
                              disabled={props.disabled}
                              inputProps={{ "aria-label": dataset.text }}
                            />
                          </TableCell>
                          <TableCell>
                            <InputGroup>
                              <InputRow>
                                <Input
                                  format="bold"
                                  name="text"
                                  value={dataset.text}
                                  aria-label="Constraint name"
                                  disabled
                                />
                              </InputRow>
                              <InputRow>
                                <Input
                                  format="data"
                                  name="val"
                                  value={dataset.val}
                                  aria-label="Data field value"
                                  disabled
                                />
                              </InputRow>
                            </InputGroup>
                            <Box>
                              <Typography
                                variant="body2"
                                color="GrayText"
                                sx={{ fontSize: ".8em", pb: 1 }}
                              >
                                {`via ${dataset.source}: ${dataset.datasets
                                  .filter(Boolean)
                                  .join(", ")} ${
                                  dataset?.entity
                                    ? `(entity ${dataset.entity})`
                                    : ``
                                }`}
                              </Typography>
                            </Box>
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </ErrorWrapper>
          </InputGroup>
          <InputGroup label="Planning conditions disclaimer">
            <InputRow>
              <RichTextInput
                name="disclaimer"
                placeholder="Planning conditions disclaimer"
                value={formik.values.disclaimer}
                onChange={formik.handleChange}
                disabled={props.disabled}
                errorMessage={formik.errors.disclaimer}
                inputProps={{ "aria-label": "Planning conditions disclaimer" }}
              />
            </InputRow>
          </InputGroup>
        </ModalSectionContent>
      </ModalSection>
      <ModalFooter
        formik={formik}
        showMoreInformation={false}
        disabled={props.disabled}
      />
    </form>
  );
}
