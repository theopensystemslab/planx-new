import FileIcon from "@mui/icons-material/AttachFile";
import DeleteIcon from "@mui/icons-material/Delete";
import type { BoxProps } from "@mui/material/Box";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { styled } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import { visuallyHidden } from "@mui/utils";
import type { FileUploadSlot } from "@planx/components/FileUpload/model";
import { PREVIEWABLE_MIME_TYPES } from "@planx/file-upload";
import ImagePreview from "components/ImagePreview";
import ErrorWrapper from "ui/shared/ErrorWrapper";
import Input from "ui/shared/Input/Input";

interface Props extends FileUploadSlot {
  removeFile: () => void;
  onChange?: () => void;
  changeLabel?: string;
  changeIcon?: React.ReactNode;
  hideChangeButton?: boolean;
  showDrawingNumber?: boolean;
  onDrawingNumberChange?: (slotId: string, drawingNumber: string) => void;
  FileCardProps?: BoxProps;
}

const FileCardRoot = styled(Box)(({ theme }) => ({
  border: `1px solid ${theme.vars.palette.border.main}`,
  backgroundColor: theme.vars.palette.background.paper,
  padding: theme.spacing(1.5),
  position: "relative",
}));

const FileCard = styled(Box)(({ theme }) => ({
  height: "auto",
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-end",
  gap: theme.spacing(2),
  [theme.breakpoints.up("md")]: {
    flexDirection: "row",
    alignItems: "center",
  },
  "& > *": {
    zIndex: 1,
  },
}));

const FilePreview = styled(Box)(({ theme }) => ({
  height: theme.spacing(9),
  width: theme.spacing(9),
  position: "relative",
  overflow: "hidden",
  backgroundColor: theme.vars.palette.background.default,
  "& img": {
    position: "absolute",
    width: "100%",
    left: "50%",
    top: "50%",
    transform: "translate(-50%, -50%)",
  },
  "& svg": {
    position: "absolute",
    left: "50%",
    top: "50%",
    transform: "translate(-50%, -50%)",
    width: theme.spacing(5),
    height: theme.spacing(5),
  },
}));

const ProgressBar = styled(Box)(({ theme }) => ({
  position: "absolute",
  height: theme.spacing(0.4),
  left: 0,
  top: 0,
  backgroundColor: theme.vars.palette.border.input,
  zIndex: 0,
  // Width is driven by upload progress state - hide visually but keep the
  // progressbar role and value available to assistive technology
  "@media (prefers-reduced-motion: reduce)": {
    opacity: 0,
  },
}));

const FileSize = styled(Typography)(({ theme }) => ({
  whiteSpace: "nowrap",
  color: theme.vars.palette.text.secondary,
  alignSelf: "flex-end",
}));

const ActionButtons = styled(Box)(({ theme }) => ({
  display: "flex",
  alignItems: "center",
  gap: theme.spacing(1),
  flexShrink: 0,
}));

export const UploadedFileCard: React.FC<Props> = ({
  id,
  file,
  progress,
  removeFile,
  onChange,
  changeLabel = "Edit",
  changeIcon,
  hideChangeButton,
  drawingNumber,
  status,
  FileCardProps,
  showDrawingNumber = false,
  onDrawingNumberChange,
}) => (
  <Box>
    <ErrorWrapper
      error={
        status === "error"
          ? "Upload failed, please remove file and try again"
          : undefined
      }
    >
      <>
        <FileCardRoot {...FileCardProps}>
          <ProgressBar
            sx={{ width: `${Math.min(Math.ceil(progress * 100), 100)}%` }}
            role="progressbar"
            aria-valuenow={progress * 100 || 0}
            aria-label={`Upload progress of file ${getFileDisplayName(file)}`}
          />
          <FileCard>
            <Box
              sx={{
                display: "flex",
                justifyContent: "flex-start",
                gap: 1,
                alignItems: "center",
                width: "100%",
              }}
            >
              <FilePreview>
                {file instanceof File &&
                PREVIEWABLE_MIME_TYPES.has(file.type) ? (
                  <ImagePreview file={file} />
                ) : (
                  <FileIcon />
                )}
              </FilePreview>
              <Box sx={{ mr: 2 }}>
                <Typography
                  variant="body1"
                  sx={{
                    overflowWrap: "break-word",
                    wordBreak: "break-all",
                    pb: "0.25em",
                  }}
                  data-testid={file.name}
                >
                  {getFileDisplayName(file, { includeSize: false })}
                </Typography>
                <FileSize variant="body2">{formatBytes(file.size)}</FileSize>
                {drawingNumber && (
                  <Typography
                    variant="body2"
                    sx={{
                      color: "text.secondary",
                      pt: "0.25em",
                    }}
                  >
                    Drawing number: {drawingNumber}
                  </Typography>
                )}
              </Box>
            </Box>
            <ActionButtons>
              {!hideChangeButton && onChange && (
                <Button
                  variant="contained"
                  color="secondary"
                  startIcon={changeIcon}
                  sx={{
                    minWidth: 120,
                  }}
                  size="small"
                  onClick={onChange}
                  data-testid={`${changeLabel.toLowerCase().replace(/\s/g, "-")}-${file.name}`}
                >
                  {changeLabel}
                  <Box sx={visuallyHidden} component="span">
                    {` what ${getFileDisplayName(file)} shows`}
                  </Box>
                </Button>
              )}
              <Button
                size="small"
                title={`Delete ${getFileDisplayName(file)}`}
                onClick={removeFile}
                sx={{ gap: 1 }}
                data-testid={`delete-${file.name}`}
                variant="contained"
                color="secondary"
              >
                <DeleteIcon sx={{ color: "warning.dark" }} fontSize="small" />
                Remove{" "}
                <span style={visuallyHidden}>{getFileDisplayName(file)}</span>
              </Button>
            </ActionButtons>
          </FileCard>
          {showDrawingNumber && onDrawingNumberChange && (
            <Box sx={{ mt: 1 }}>
              <Typography
                variant="h3"
                sx={{ display: "inline-block", pb: 0.5 }}
                id={`drawing-number-label-${id}`}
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
                id={`drawing-number-${id}`}
                value={drawingNumber || ""}
                onChange={(e) => onDrawingNumberChange(id, e.target.value)}
                fullWidth
                aria-labelledby={`drawing-number-label-${id}`}
                bordered
                sx={{ maxWidth: 400 }}
              />
            </Box>
          )}
        </FileCardRoot>
      </>
    </ErrorWrapper>
  </Box>
);

export function getFileDisplayName(
  file: { name?: string; size: number },
  { includeSize = true }: { includeSize?: boolean } = {},
) {
  if (file.name) return file.name;
  return includeSize
    ? `unnamed document - ${formatBytes(file.size)}`
    : "unnamed document";
}

function formatBytes(a: number, b = 2) {
  if (0 === a) return "0 Bytes";
  const c = 0 > b ? 0 : b,
    d = Math.floor(Math.log(a) / Math.log(1024));
  return (
    parseFloat((a / Math.pow(1024, d)).toFixed(c)) +
    " " +
    ["Bytes", "KB", "MB", "GB", "TB", "PB", "EB", "ZB", "YB"][d]
  );
}
