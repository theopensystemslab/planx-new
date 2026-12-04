import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import FormControl from "@mui/material/FormControl";
import FormLabel from "@mui/material/FormLabel";
import { styled } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import { visuallyHidden } from "@mui/utils";
import { getFileDisplayName } from "@planx/components/shared/PrivateFileUpload/UploadedFileCard";
import { groupBy } from "lodash";
import capitalize from "lodash/capitalize";
import { useMemo } from "react";
import { FONT_WEIGHT_SEMI_BOLD } from "theme";
import ChecklistItem from "ui/shared/ChecklistItem/ChecklistItem";
import Input from "ui/shared/Input/Input";

import type { FileList } from "../model";
import { type FileType, type FileUploadAndLabelSlot } from "../model";

interface ChecklistProps {
  uploadedFile: FileUploadAndLabelSlot;
  fileList: FileList;
  onTagsChange: (tags: string[]) => void;
  showDrawingNumber?: boolean;
  drawingNumber?: string;
  onDrawingNumberChange?: (slotId: string, value: string) => void;
  onSave?: () => void;
}

interface Option extends FileType {
  category: keyof FileList;
}

const Root = styled(Box)(({ theme }) => ({
  width: "100%",
  backgroundColor: theme.vars.palette.background.paper,
  borderColor: theme.vars.palette.border.main,
  borderStyle: "solid",
  borderWidth: "0 1px 1px 1px",
  padding: theme.spacing(2),
}));

const ChecklistGrid = styled(Box)(({ theme }) => ({
  display: "grid",
  gridTemplateColumns: "1fr",
  [theme.breakpoints.up("md")]: {
    gridTemplateColumns: "1fr 1fr",
  },
}));

// Sanitize function to create valid IDs (no spaces)
const sanitizeId = (str: string): string => {
  return str.replace(/\s+/g, "-").replace(/[^a-zA-Z0-9-_]/g, "");
};

export const getFileSelectionTitleId = (slotId: string): string =>
  `file-selection-title-${slotId}`;

export const SelectMultipleFileTypes = (props: ChecklistProps) => {
  const {
    uploadedFile,
    fileList,
    onTagsChange,
    showDrawingNumber,
    drawingNumber,
    onDrawingNumberChange,
    onSave,
  } = props;

  const currentTags = uploadedFile.tags || [];

  const titleId = getFileSelectionTitleId(uploadedFile.id);

  /**
   * Options for checklist
   * FileList with appended "category" property for grouping
   */
  const options: Option[] = useMemo(
    () =>
      (Object.keys(fileList) as Array<keyof typeof fileList>)
        .filter((fileListCategory) => fileList[fileListCategory].length > 0)
        .flatMap((category) =>
          fileList[category].map((fileType) => ({ category, ...fileType })),
        ),
    [fileList],
  );

  /**
   * Group options by category for rendering
   */
  const groupedOptions = useMemo(
    () => groupBy(options, ({ category }) => category),
    [options],
  );

  /**
   * Handle individual checkbox change
   */
  const handleCheckboxChange = (option: Option) => {
    const isCurrentlyChecked = currentTags.includes(option.name);

    if (isCurrentlyChecked) {
      // Remove the tag
      const nextTags = currentTags.filter((tag) => tag !== option.name);
      onTagsChange(nextTags);
    } else {
      // Add the tag
      const nextTags = [...currentTags, option.name];
      onTagsChange(nextTags);
    }
  };

  return (
    <Root>
      <Typography variant="h3" sx={{ mb: 2 }} id={titleId} tabIndex={-1}>
        What does this file show? Select all that apply
        <Box component="span" sx={visuallyHidden}>
          This question refers to file: {getFileDisplayName(uploadedFile.file)}
        </Box>
      </Typography>
      {Object.entries(groupedOptions).map(([category, categoryOptions]) => (
        <FormControl
          key={category}
          component="fieldset"
          sx={{ width: "100%", mb: 1 }}
          aria-describedby={titleId}
        >
          <FormLabel
            component="legend"
            sx={{
              fontWeight: FONT_WEIGHT_SEMI_BOLD,
              color: "text.primary",
            }}
          >
            {capitalize(category)} information
          </FormLabel>

          <ChecklistGrid>
            {categoryOptions.map((option) => (
              <ChecklistItem
                key={`${category}-${option.name}`}
                id={sanitizeId(`${uploadedFile.id}-${category}-${option.name}`)}
                label={option.name}
                checked={currentTags.includes(option.name)}
                onChange={() => handleCheckboxChange(option)}
              />
            ))}
          </ChecklistGrid>
        </FormControl>
      ))}
      {showDrawingNumber && (
        <Box sx={{ mt: 1 }}>
          <Typography
            variant="h3"
            sx={{ display: "inline-block", pb: 0.5 }}
            id={`drawing-number-label-${uploadedFile.id}`}
            component="label"
          >
            Drawing number (optional)
          </Typography>
          <Typography
            variant="body2"
            sx={{
              color: "text.secondary",
              mb: 1,
            }}
          >
            Separate multiple drawing numbers in this file with a comma
          </Typography>
          <Input
            id={`drawing-number-${uploadedFile.id}`}
            value={drawingNumber ?? ""}
            onChange={(e) =>
              onDrawingNumberChange?.(uploadedFile.id, e.target.value)
            }
            fullWidth
            aria-labelledby={`drawing-number-label-${uploadedFile.id}`}
            bordered
            sx={{ maxWidth: 400 }}
          />
        </Box>
      )}
      {onSave && (
        <Button
          variant="contained"
          color="prompt"
          sx={{ mt: 2, minWidth: 140 }}
          size="small"
          onClick={onSave}
          data-testid={`save-${uploadedFile.file.name}`}
        >
          Save{" "}
          <Box sx={visuallyHidden} component="span">
            {`labels for ${getFileDisplayName(uploadedFile.file)}`}
          </Box>
        </Button>
      )}
    </Root>
  );
};
