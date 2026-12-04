import RestoreOutlined from "@mui/icons-material/RestoreOutlined";
import Timeline from "@mui/lab/Timeline";
import TimelineConnector from "@mui/lab/TimelineConnector";
import TimelineContent from "@mui/lab/TimelineContent";
import TimelineDot from "@mui/lab/TimelineDot";
import TimelineItem, { timelineItemClasses } from "@mui/lab/TimelineItem";
import TimelineSeparator from "@mui/lab/TimelineSeparator";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { ROOT_NODE_KEY } from "@planx/graph";
import type { OT } from "@planx/graph/types";
import type {
  CommentHistoryItem,
  HistoryItem,
  OperationHistoryItem,
  PublishHistoryItem,
} from "lib/api/publishFlow/types";
import { useStore } from "pages/FlowEditor/lib/store";
import { useState } from "react";
import { FONT_WEIGHT_SEMI_BOLD } from "theme";
import Permission from "ui/editor/Permission";
import { RelativeTime } from "ui/shared/RelativeTime";

import {
  CommentTimelineItem,
  OperationTimelineItem,
  PublishTimelineItem,
} from "./TimelineItems";

interface EditHistoryTimelineProps {
  events: HistoryItem[];
  showRestore?: boolean;
  showDottedConnector?: boolean;
}

export const EditHistoryTimeline = ({
  events = [],
  showRestore = true,
  showDottedConnector = false,
}: EditHistoryTimelineProps) => {
  const [focusedOpIndex, setFocusedOpIndex] = useState<number | undefined>(
    undefined,
  );

  const [flow, undoOperation, deleteFlowComment] = useStore((state) => [
    state.flow,
    state.undoOperation,
    state.deleteFlowComment,
  ]);

  const handleUndo = (i: number) => {
    // Get all events since the selected one, excluding it
    const eventsToUndo = events.slice(0, i);

    const isOperation = (event: HistoryItem): event is OperationHistoryItem =>
      event.type === "operation";
    const operationsToUndo = eventsToUndo.filter(isOperation);

    // Make a flattened list of operations, with the latest operations first
    const operationsData: Array<OT.Op[]> = [];
    operationsToUndo.map((op) => operationsData.unshift(op.data));
    const flattenedOperationsData: OT.Op[] = operationsData?.flat(1);

    // Then undo all operations by applying a single new inverse operation on top
    undoOperation(flattenedOperationsData);

    // Also delete each comment in the undo scope
    const isComment = (event: HistoryItem): event is CommentHistoryItem =>
      event.type === "comment";
    const commentsToDelete = eventsToUndo.filter(isComment);
    commentsToDelete.forEach(async (comment) => {
      await deleteFlowComment(comment.id);
    });
  };

  const inUndoScope = (i: number): boolean => {
    // Is a given operation in the list in scope of also being "undone" if the currently focused button is clicked?
    return focusedOpIndex !== undefined && i < focusedOpIndex;
  };

  const isUndoType = (type: HistoryItem["type"]): boolean => {
    // Only operations and comments will be "undone" when restoring to a point in time, publishes are permanent snapshots
    return ["operation", "comment"].includes(type);
  };

  // Show restore only for editable, undoable operations that have something newer to undo
  const showUndoButton = (event: HistoryItem, i: number): boolean => {
    if (!showRestore || event.type !== "operation") return false;

    const hasNewerOperation = events
      .slice(0, i)
      .some((e) => e.type === "operation");
    if (!hasNewerOperation) return false;

    // Once the flow is already empty, do not allow restoring to the initial "Created flow" operation
    const isInitialOperation = !event.actorId;
    const flowIsEmpty = !flow[ROOT_NODE_KEY]?.edges?.length;
    if (isInitialOperation && flowIsEmpty) return false;

    return true;
  };

  return (
    <Timeline
      sx={{
        padding: 0,
        [`&& .${timelineItemClasses.root}::before`]: {
          display: "none",
        },
      }}
    >
      {events?.map((op: HistoryItem, i: number) => (
        <TimelineItem key={`${op.type}-${op.id}`}>
          <TimelineSeparator>
            <TimelineDot
              sx={{
                padding: "3px",
                boxShadow: "none",
                bgcolor: (theme) =>
                  inUndoScope(i) && isUndoType(op.type)
                    ? theme.vars.palette.grey[300]
                    : theme.vars.palette.text.primary,
              }}
            />
            {i < events?.length - 1 && (
              <TimelineConnector
                sx={{
                  bgcolor: (theme) =>
                    inUndoScope(i) && isUndoType(op.type)
                      ? theme.vars.palette.grey[200]
                      : theme.vars.palette.grey[300],
                  ...(showDottedConnector && {
                    borderLeftStyle: "dotted",
                    borderLeftWidth: "3px",
                    background: "none",
                    borderLeftColor: (theme) => theme.vars.palette.grey[500],
                  }),
                }}
              />
            )}
          </TimelineSeparator>
          <TimelineContent
            sx={{
              paddingBottom: 1.5,
              minWidth: "100%",
              maxWidth: "100%",
            }}
          >
            <Box
              sx={{
                display: "flex",
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Box>
                <Typography
                  variant="body2"
                  sx={{
                    fontWeight: FONT_WEIGHT_SEMI_BOLD,
                    color:
                      inUndoScope(i) && isUndoType(op.type)
                        ? "GrayText"
                        : "inherit",
                  }}
                >
                  {`${
                    op.actorId
                      ? `${op.firstName} ${op.lastName}`
                      : `Created flow`
                  }`}
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    fontSize: "small",
                    pt: 0.25,
                    pb: 0.75,
                    color:
                      inUndoScope(i) && isUndoType(op.type)
                        ? "GrayText"
                        : "text.secondary",
                  }}
                >
                  <strong>{`${
                    {
                      publish: "Published",
                      comment: "Commented",
                      operation: "Edited",
                    }[op.type]
                  }`}</strong>{" "}
                  <RelativeTime date={op.createdAt} placement="right" />
                </Typography>
              </Box>
              {showUndoButton(op, i) && (
                <Permission.CanEdit>
                  <Tooltip title="Restore to this point" placement="left">
                    <IconButton
                      aria-label="Restore to this point"
                      onClick={() => handleUndo(i)}
                      onMouseEnter={() => setFocusedOpIndex(i)}
                      onMouseLeave={() => setFocusedOpIndex(undefined)}
                    >
                      <RestoreOutlined
                        fontSize="medium"
                        color={
                          inUndoScope(i) && isUndoType(op.type)
                            ? "inherit"
                            : "primary"
                        }
                      />
                    </IconButton>
                  </Tooltip>
                </Permission.CanEdit>
              )}
            </Box>
            {
              {
                operation: (
                  <OperationTimelineItem
                    event={op as OperationHistoryItem}
                    i={i}
                    inUndoScope={inUndoScope}
                    flow={flow}
                  />
                ),
                comment: (
                  <CommentTimelineItem
                    event={op as CommentHistoryItem}
                    i={i}
                    inUndoScope={inUndoScope}
                  />
                ),
                publish: op.comment && (
                  <PublishTimelineItem event={op as PublishHistoryItem} />
                ),
              }[op.type]
            }
          </TimelineContent>
        </TimelineItem>
      ))}
    </Timeline>
  );
};
