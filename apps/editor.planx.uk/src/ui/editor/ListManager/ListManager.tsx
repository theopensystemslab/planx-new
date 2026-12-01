import type {
  DraggableProvided,
  DroppableProvided,
  DropResult,
} from "@hello-pangea/dnd";
import { DragDropContext, Draggable, Droppable } from "@hello-pangea/dnd";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutlined";
import Delete from "@mui/icons-material/Delete";
import DragHandle from "@mui/icons-material/DragHandle";
import ExpandLess from "@mui/icons-material/ExpandLess";
import ExpandMore from "@mui/icons-material/ExpandMore";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Collapse from "@mui/material/Collapse";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import { styled } from "@mui/material/styles";
import Tooltip from "@mui/material/Tooltip";
import { arrayMoveImmutable } from "array-move";
import type { FormikErrors } from "formik";
import { nanoid } from "nanoid";
import { useStore } from "pages/FlowEditor/lib/store";
import React, { useRef, useState } from "react";
import { TransitionGroup } from "react-transition-group";
import ErrorWrapper from "ui/shared/ErrorWrapper";

import { insertAt, removeAt, setAt } from "../../../utils";
import { ListManagerHeader } from "./ListManagerHeader";
import { useScrollToOptionOrGroup } from "./useScrollToOptionOrGroup";

export interface EditorProps<T> {
  index: number;
  errors: string | string[] | FormikErrors<T> | undefined;
  value: T;
  onChange: (newValue: T) => void;
  disabled?: boolean;
  isCollapsed?: boolean;
}

export interface Props<T, EditorExtraProps = {}> {
  values: Array<T>;
  errors?: string | string[] | FormikErrors<T>[] | undefined;
  onChange: (newValues: Array<T>) => void;
  newValue: () => T;
  itemName?: string;
  Editor: React.FC<EditorProps<T> & (EditorExtraProps | {})>;
  editorExtraProps?: EditorExtraProps;
  noDragAndDrop?: boolean;
  isFieldDisabled?: (item: T, index: number) => boolean;
  maxItems?: number;
  disabled?: boolean;
  isTemplatedNode?: boolean;
  // Workspaces covering multiple councils need to customise the authority check in templates
  isLocalAuthorityDistrictNode?: boolean;
  /**
   * Allow list items to be skipped from the list
   * @example Presenting two filtered lists (e.g. GovPayMetadata)
   */
  isFieldDisplayed?: (item: T) => boolean;
  /**
   * Enable collapse/expand functionality for list items
   * @default false
   */
  collapsible?: boolean;
}

const Item = styled(Box)(() => ({
  display: "flex",
}));

const DRAG_HANDLE_GUTTER = 5;

const InsertButtonRoot = styled(ButtonBase)(({ theme }) => ({
  justifyContent: "space-between",
  width: `calc(100% - ${theme.spacing(4.8)})`,
  marginLeft: theme.spacing(4.8),
  height: theme.spacing(3),
  color: "transparent",
  transition:
    "opacity 0.4s cubic-bezier(0.4, 0, 0.2, 1), color 0.4s cubic-bezier(0.4, 0, 0.2, 1)",
  "&:hover": {
    opacity: 1,
    color: theme.vars.palette.primary.main,
    "& hr": {
      opacity: 1,
    },
  },
}));

const StyledDivider = styled(Divider)(({ theme }) => ({
  border: `1px dashed ${theme.vars.palette.primary.main}`,
  width: "100%",
  opacity: 0,
  margin: 0,
  transition: "inherit",
}));

export const StyledAddButton = styled(Button)(({ theme }) => ({
  marginTop: theme.spacing(2),
  [theme.breakpoints.up("md")]: {
    width: "100%",
  },
  border: `2px dotted ${theme.vars.palette.text.primary}`,
  color: theme.vars.palette.primary.main,
  textDecoration: "none",
  boxShadow: "none",
  "&:hover": {
    borderStyle: "dashed",
    borderColor: theme.vars.palette.primary.main,
    textDecoration: "none",
    boxShadow: "none",
  },
}));

const InsertButton: React.FC<{
  handleClick: () => void;
  disabled: boolean;
  isDragging: boolean;
  insertLabel: string;
}> = ({ handleClick, disabled, isDragging, insertLabel }) => {
  return (
    <Tooltip title={insertLabel} placement="bottom">
      <InsertButtonRoot
        onClick={handleClick}
        disabled={disabled}
        disableRipple
        aria-label={insertLabel}
        sx={{
          opacity: isDragging ? 0 : 1,
          visibility: isDragging ? "hidden" : "visible",
        }}
      >
        <StyledDivider variant="middle" />
        <Box
          sx={(theme) => ({
            width: "34px",
            position: "absolute",
            transform: "translateX(-50%)",
            left: "50%",
            background: theme.vars.palette.background.paper,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          })}
        >
          <AddCircleOutlineIcon />
        </Box>
      </InsertButtonRoot>
    </Tooltip>
  );
};

export default function ListManager<T, EditorExtraProps>(
  props: Props<T, EditorExtraProps>,
) {
  const [isTemplate, isPlatformAdmin] = useStore((state) => [
    state.isTemplate,
    state.user?.isPlatformAdmin,
  ]);

  const isLocked = Boolean(
    props.isTemplatedNode &&
    !props.isLocalAuthorityDistrictNode &&
    !isPlatformAdmin &&
    !isTemplate,
  );

  const listError = typeof props.errors === "string" ? props.errors : undefined;
  const isFieldDisplayed = props.isFieldDisplayed ?? (() => true);
  const hasDragHandles =
    !isLocked && !props.noDragAndDrop && props.values.some(isFieldDisplayed);

  // Keep the error border aligned with other fields, and pull the drag handles inside it
  const gutterOffset = listError && hasDragHandles ? DRAG_HANDLE_GUTTER : 0;

  return (
    <ErrorWrapper error={listError}>
      <Box sx={{ pl: gutterOffset }}>
        <ListItems {...props} isLocked={isLocked} />
      </Box>
    </ErrorWrapper>
  );
}

function ListItems<T, EditorExtraProps>(
  props: Props<T, EditorExtraProps> & { isLocked: boolean },
) {
  const {
    Editor,
    maxItems = Infinity,
    disabled,
    isFieldDisplayed = () => true,
    collapsible = false,
    itemName,
  } = props;
  // Initialize a random ID when the component mounts
  const randomId = useRef(nanoid());

  // Generate labels based on itemName
  const buildLabel = (action: string) =>
    itemName ? `${action} ${itemName}` : action;

  const addLabel = buildLabel("Add");
  const insertLabel = buildLabel("Insert");
  const deleteLabel = buildLabel("Delete");

  // Unique keys are required for transition group
  // Index is an unstable key because new items can be inserted into the list
  const [itemKeys, setItemKeys] = useState<string[]>(
    props.values.map(() => nanoid()),
  );

  // Track collapsed state for each item using their keys
  const [collapsedItems, setCollapsedItems] = useState<Set<string>>(new Set());

  const isMaxLength = props.values.length >= maxItems;
  const [isDragging, setIsDragging] = useState(false);

  const itemErrors = Array.isArray(props.errors) ? props.errors : undefined;

  useScrollToOptionOrGroup();

  const toggleCollapse = (key: string) => {
    setCollapsedItems((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(key)) {
        newSet.delete(key);
      } else {
        newSet.add(key);
      }
      return newSet;
    });
  };

  const collapseAll = () => {
    setCollapsedItems(new Set(itemKeys));
  };

  const expandAll = () => {
    setCollapsedItems(new Set());
  };

  // Compute button states - account for filtered items
  const visibleItemCount = props.values.filter(isFieldDisplayed).length;
  const hasItems = visibleItemCount > 0;
  const allCollapsed = hasItems && collapsedItems.size === itemKeys.length;
  const allExpanded = hasItems && collapsedItems.size === 0;

  if (props.isLocked) {
    return (
      <>
        {collapsible && hasItems && (
          <ListManagerHeader
            disabled={disabled}
            hasItems={hasItems}
            allCollapsed={allCollapsed}
            allExpanded={allExpanded}
            onCollapseAll={collapseAll}
            onExpandAll={expandAll}
          />
        )}
        <Box>
          <TransitionGroup>
            {props.values.map((item, index) =>
              isFieldDisplayed(item) ? (
                <Collapse key={itemKeys[index]} sx={{ marginBottom: 2 }}>
                  <Item>
                    {collapsible && (
                      <Box>
                        <IconButton
                          onClick={() => toggleCollapse(itemKeys[index])}
                          aria-label={
                            collapsedItems.has(itemKeys[index])
                              ? "Expand"
                              : "Collapse"
                          }
                          size="large"
                          disabled={disabled}
                        >
                          {collapsedItems.has(itemKeys[index]) ? (
                            <ExpandMore />
                          ) : (
                            <ExpandLess />
                          )}
                        </IconButton>
                      </Box>
                    )}
                    <Box sx={{ flex: 1 }}>
                      <Editor
                        index={index}
                        value={item}
                        onChange={(newItem) => {
                          props.onChange(setAt(index, newItem, props.values));
                        }}
                        {...(props.editorExtraProps || {})}
                        disabled={disabled}
                        errors={itemErrors?.[index]}
                        isCollapsed={
                          collapsible
                            ? collapsedItems.has(itemKeys[index])
                            : false
                        }
                      />
                    </Box>
                  </Item>
                </Collapse>
              ) : null,
            )}
          </TransitionGroup>
        </Box>
      </>
    );
  }

  // `noDragAndDrop` disables reordering, but allows adding and deleting options
  if (props.noDragAndDrop) {
    return (
      <>
        {collapsible && hasItems && (
          <ListManagerHeader
            disabled={disabled}
            hasItems={hasItems}
            allCollapsed={allCollapsed}
            allExpanded={allExpanded}
            onCollapseAll={collapseAll}
            onExpandAll={expandAll}
          />
        )}
        <Box>
          <TransitionGroup>
            {props.values.map((item, index) =>
              isFieldDisplayed(item) ? (
                <Collapse key={itemKeys[index]}>
                  <Item>
                    {collapsible && (
                      <Box>
                        <IconButton
                          onClick={() => toggleCollapse(itemKeys[index])}
                          aria-label={
                            collapsedItems.has(itemKeys[index])
                              ? "Expand"
                              : "Collapse"
                          }
                          size="large"
                          disabled={disabled}
                        >
                          {collapsedItems.has(itemKeys[index]) ? (
                            <ExpandMore />
                          ) : (
                            <ExpandLess />
                          )}
                        </IconButton>
                      </Box>
                    )}
                    <Box sx={{ flex: 1 }}>
                      <Editor
                        index={index}
                        value={item}
                        onChange={(newItem) => {
                          props.onChange(setAt(index, newItem, props.values));
                        }}
                        {...(props.editorExtraProps || {})}
                        disabled={disabled}
                        errors={itemErrors?.[index]}
                        isCollapsed={
                          collapsible
                            ? collapsedItems.has(itemKeys[index])
                            : false
                        }
                      />
                    </Box>
                    <Box sx={{ display: "flex", alignItems: "flex-start" }}>
                      <Tooltip title={deleteLabel} placement="bottom">
                        <IconButton
                          onClick={() => {
                            props.onChange(removeAt(index, props.values));
                            setItemKeys((prev) =>
                              prev.filter((_, i) => i !== index),
                            );
                          }}
                          aria-label={deleteLabel}
                          size="large"
                          disabled={
                            disabled || props?.isFieldDisabled?.(item, index)
                          }
                        >
                          <Delete />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </Item>
                </Collapse>
              ) : null,
            )}
          </TransitionGroup>
        </Box>
        {!isMaxLength && (
          <StyledAddButton
            size="large"
            onClick={() => {
              props.onChange([...props.values, props.newValue()]);
              setItemKeys((prev) => [...prev, nanoid()]);
            }}
            disabled={disabled}
            sx={{ mt: 0 }}
          >
            {addLabel}
          </StyledAddButton>
        )}
      </>
    );
  }

  // Default ListManager supports reordering, adding, and deleting options
  return (
    <>
      {collapsible && hasItems && (
        <ListManagerHeader
          disabled={disabled}
          hasItems={hasItems}
          allCollapsed={allCollapsed}
          allExpanded={allExpanded}
          onCollapseAll={collapseAll}
          onExpandAll={expandAll}
        />
      )}
      <DragDropContext
        onDragStart={() => setIsDragging(true)}
        onDragEnd={(dropResult: DropResult) => {
          setIsDragging(false);
          if (!dropResult.source || !dropResult.destination) {
            return;
          }
          props.onChange(
            arrayMoveImmutable(
              props.values,
              dropResult.source.index,
              dropResult.destination.index,
            ),
          );

          // Adjust keys when dragging
          setItemKeys((prev) => {
            const newKeys = [...prev];
            const [movedKey] = newKeys.splice(dropResult.source.index, 1);
            newKeys.splice(dropResult!.destination!.index!, 0, movedKey);
            return newKeys;
          });
        }}
      >
        <Droppable droppableId={randomId.current}>
          {(provided: DroppableProvided) => (
            <Box ref={provided.innerRef} {...provided.droppableProps}>
              <TransitionGroup>
                {props.values.map((item, index) =>
                  isFieldDisplayed(item) ? (
                    <Collapse key={itemKeys[index]}>
                      <Box>
                        {Boolean(index) && (
                          <InsertButton
                            disabled={disabled || isMaxLength}
                            handleClick={() => {
                              props.onChange(
                                insertAt(index, props.newValue(), props.values),
                              );
                              setItemKeys((prev) => {
                                const newKeys = [...prev];
                                newKeys.splice(index, 0, nanoid());
                                return newKeys;
                              });
                            }}
                            isDragging={isDragging}
                            insertLabel={insertLabel}
                          />
                        )}
                        <Draggable
                          draggableId={String(index)}
                          index={index}
                          key={index}
                        >
                          {(provided: DraggableProvided) => (
                            <Item
                              {...provided.draggableProps}
                              ref={provided.innerRef}
                              sx={{
                                ml: -DRAG_HANDLE_GUTTER,
                                alignItems: "flex-start",
                              }}
                            >
                              <Tooltip title="Drag to reorder" placement="left">
                                <Box
                                  {...(!props.noDragAndDrop
                                    ? provided.dragHandleProps
                                    : {})}
                                  sx={{
                                    display: "inline-flex",
                                    alignItems: "flex-start",
                                    cursor: "grab",
                                    "&:active": {
                                      cursor: props.noDragAndDrop
                                        ? "default"
                                        : "grabbing",
                                    },
                                  }}
                                >
                                  <IconButton
                                    disableRipple
                                    aria-label="Drag"
                                    size="large"
                                    disabled={disabled || props.noDragAndDrop}
                                    sx={{
                                      pointerEvents: "none",
                                    }}
                                  >
                                    <DragHandle />
                                  </IconButton>
                                </Box>
                              </Tooltip>
                              <Box
                                sx={{
                                  width: "100%",
                                  minWidth: "100%",
                                  display: "flex",
                                }}
                              >
                                {collapsible && (
                                  <Box>
                                    <Tooltip
                                      title={
                                        collapsedItems.has(itemKeys[index])
                                          ? "Expand"
                                          : "Collapse"
                                      }
                                      placement="bottom"
                                    >
                                      <IconButton
                                        onClick={() =>
                                          toggleCollapse(itemKeys[index])
                                        }
                                        aria-label={
                                          collapsedItems.has(itemKeys[index])
                                            ? "Expand"
                                            : "Collapse"
                                        }
                                        size="large"
                                        disabled={disabled}
                                      >
                                        {collapsedItems.has(itemKeys[index]) ? (
                                          <ExpandMore />
                                        ) : (
                                          <ExpandLess />
                                        )}
                                      </IconButton>
                                    </Tooltip>
                                  </Box>
                                )}
                                <Box sx={{ flex: 1 }}>
                                  <Editor
                                    index={index}
                                    value={item}
                                    onChange={(newItem) => {
                                      props.onChange(
                                        setAt(index, newItem, props.values),
                                      );
                                    }}
                                    {...(props.editorExtraProps || {})}
                                    disabled={disabled}
                                    errors={itemErrors?.[index]}
                                    isCollapsed={
                                      collapsible
                                        ? collapsedItems.has(itemKeys[index])
                                        : false
                                    }
                                  />
                                </Box>
                                <Box>
                                  <Tooltip
                                    title={deleteLabel}
                                    placement="bottom"
                                  >
                                    <IconButton
                                      onClick={() => {
                                        props.onChange(
                                          removeAt(index, props.values),
                                        );
                                        setItemKeys((prev) =>
                                          prev.filter((_, i) => i !== index),
                                        );
                                      }}
                                      aria-label={deleteLabel}
                                      size="large"
                                      disabled={
                                        disabled ||
                                        props?.isFieldDisabled?.(item, index)
                                      }
                                    >
                                      <Delete />
                                    </IconButton>
                                  </Tooltip>
                                </Box>
                              </Box>
                            </Item>
                          )}
                        </Draggable>
                      </Box>
                    </Collapse>
                  ) : null,
                )}
                {provided.placeholder}
              </TransitionGroup>
            </Box>
          )}
        </Droppable>
        {!isMaxLength && (
          <Box sx={{ display: "flex", justifyContent: "center", pl: "46px" }}>
            <StyledAddButton
              size="medium"
              onClick={() => {
                props.onChange([...props.values, props.newValue()]);
                setItemKeys((prev) => [...prev, nanoid()]);
              }}
              disabled={disabled}
            >
              {addLabel}
            </StyledAddButton>
          </Box>
        )}
      </DragDropContext>
    </>
  );
}
