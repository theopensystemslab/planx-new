import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import DeleteIcon from "@mui/icons-material/Delete";
import ErrorOutlineOutlined from "@mui/icons-material/ErrorOutlineOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog, { dialogClasses } from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import { styled } from "@mui/material/styles";
import Tabs, { tabsClasses } from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import { ComponentType as TYPES } from "@opensystemslab/planx-core/types";
import { type BaseNodeData, parseFormValues } from "@planx/components/shared";
import { ROOT_NODE_KEY } from "@planx/graph";
import { useNavigate, useParams } from "@tanstack/react-router";
import { AppErrorBoundary } from "components/Error/AppErrorBoundary";
import type { FormikProps } from "formik";
import { selectIndexedNode } from "pages/FlowEditor/lib/store/selectors";
import {
  nodeIsChildOfTemplatedInternalPortal,
  nodeIsTemplatedInternalPortal,
} from "pages/FlowEditor/utils";
import React, { useMemo, useState } from "react";
import type { NodeSearchParams } from "routes/_authenticated/app/$team/$flow/_flowEditor/nodes/route";
import StyledTab from "ui/editor/StyledTab";
import { CloseButton } from "ui/shared/CloseButton";
import { Switch } from "ui/shared/Switch";
import { WarningContainer } from "ui/shared/WarningContainer/WarningContainer";
import { getNodeRoute } from "utils/routeUtils/utils";

import { SLUGS } from "../../../data/types";
import { useStore } from "../../../lib/store";
import ChangeComponentHeader from "./ChangeComponentHeader";
import ComponentHistory from "./ComponentHistory";
import Resources from "./Resources";

const StyledDialog = styled(Dialog)(({ theme }) => ({
  // Target all modal sections (the direct child is the backdrop, hence the double child selector)
  "& > * > *": {
    backgroundColor: theme.vars.palette.background.paper,
  },
  // Keep the modal at a consistent full height, regardless of tab content
  [`& .${dialogClasses.paper}`]: {
    height: "calc(100% - 64px)",
  },
}));

const TabList = styled(Box)(() => ({
  position: "relative",
  marginLeft: "-6px",
  "& > div": {
    minHeight: "0px",
  },
  [`& .${tabsClasses.indicator}`]: {
    display: "none",
  },
}));

type ModalTab = "edit" | "history" | "resources";

const MODAL_TABS: {
  label: string;
  value: ModalTab;
}[] = [
  { label: "Edit", value: "edit" },
  { label: "History", value: "history" },
  {
    label: "About this component",
    value: "resources",
  },
];

/**
 * TextInput and EnhancedTextInput are uniquely controlled via a toggle,
 * and not the standard Select component
 *
 * Component is styled to appears as an element within the child component
 */
const TextInputToggle: React.FC<{
  type: string;
  parent?: string;
  before?: string;
}> = ({ type, parent, before }) => {
  const navigate = useNavigate();
  const { flow, team } = useParams({ from: "/_authenticated/app/$team/$flow" });

  if (!["text-input", "enhanced-text-input"].includes(type)) return null;

  // Ensure toggle stays in sync with component state
  const checked = type === "enhanced-text-input";

  const toggleTextInput = () => {
    const destinationType =
      type === "text-input" ? TYPES.EnhancedTextInput : TYPES.TextInput;

    navigate({
      to: getNodeRoute(parent, before),
      params: {
        team,
        flow,
        ...(parent && { parent }),
        ...(before && { before }),
      },
      search: (prev) => ({
        ...prev,
        type: SLUGS[destinationType] as NodeSearchParams["type"],
      }),
      state: (prev) => prev,
    });
  };

  return (
    <Box sx={{ px: 6, height: 0, py: 1.5 }}>
      <Switch
        label={
          <>
            <AutoAwesomeIcon sx={{ mr: 1 }} />
            AI enhanced
          </>
        }
        onChange={toggleTextInput}
        checked={checked}
      />
    </Box>
  );
};

interface FormModalProps {
  type: string;
  handleDelete?: () => void;
  Component: React.ComponentType<any>;
  node?: any;
  id?: string;
  before?: string;
  parent?: string;
  extraProps?: any;
}

const FormModal: React.FC<FormModalProps> = ({
  type,
  Component,
  handleDelete,
  id,
  before,
  parent,
  extraProps,
}) => {
  const navigate = useNavigate();

  const [showUnsavedWarning, setShowUnsavedWarning] = useState(false);
  const [isFormDirty, setIsFormDirty] = useState(false);

  const formikRef = useMemo<{
    current: FormikProps<BaseNodeData & unknown> | null;
    onDirtyChange: (dirty: boolean) => void;
  }>(() => ({ current: null, onDirtyChange: setIsFormDirty }), []);

  const [activeTab, setActiveTab] = useState<ModalTab>("edit");
  const isStaging = import.meta.env.VITE_APP_ENV === "staging";
  const { team: teamSlug, flow: flowSlug } = useParams({
    from: "/_authenticated/app/$team/$flow",
  });

  const [
    addNode,
    updateNode,
    flow,
    makeUnique,
    connect,
    isTemplatedFrom,
    isClone,
  ] = useStore((store) => [
    store.addNode,
    store.updateNode,
    store.flow,
    store.makeUnique,
    store.connect,
    store.isTemplatedFrom,
    store.isClone,
  ]);

  const node = id ? flow[id] : undefined;
  const isEditingExistingNode = Boolean(handleDelete);

  const hasUnsavedChanges = (): boolean => {
    return isFormDirty;
  };

  const handleClose = () => {
    if (hasUnsavedChanges()) {
      setShowUnsavedWarning(true);
    } else {
      navigate({
        to: "/app/$team/$flow",
        params: {
          team: teamSlug,
          flow: flowSlug,
        },
      });
    }
  };

  const handleConfirmClose = () => {
    setShowUnsavedWarning(false);
    navigate({
      to: "/app/$team/$flow",
      params: {
        team: teamSlug,
        flow: flowSlug,
      },
    });
  };

  const handleCancelClose = () => {
    setShowUnsavedWarning(false);
  };

  // Nodes should be disabled when:
  //  1. The user doesn't have any edit access to this team
  //  2. The user has edit access to this team, but it is:
  //    - a templated flow
  //    - and the node itself is not marked "isTemplatedNode" or a child of an internal portal marked "isTemplatedNode"
  //  3. The form is being updated and not dirty
  const canUserEditNode = (teamSlug: string) => {
    return useStore.getState().canUserEditTeam(teamSlug);
  };

  const indexedParent = useStore(selectIndexedNode(parent ?? ROOT_NODE_KEY));
  const parentIsTemplatedInternalPortal = nodeIsTemplatedInternalPortal(
    flow,
    indexedParent,
  );
  const parentIsChildOfTemplatedInternalPortal =
    nodeIsChildOfTemplatedInternalPortal(flow, indexedParent);

  const canUserEditTemplatedNode =
    canUserEditNode(teamSlug) &&
    (Boolean(node?.data?.isTemplatedNode) ||
      parentIsTemplatedInternalPortal ||
      parentIsChildOfTemplatedInternalPortal);

  const isDisabledTemplatedNode =
    isTemplatedFrom &&
    Boolean(node?.data?.isTemplatedNode) &&
    (!parentIsTemplatedInternalPortal ||
      !parentIsChildOfTemplatedInternalPortal);

  const userCannotEdit = isTemplatedFrom
    ? !canUserEditTemplatedNode
    : !canUserEditNode(teamSlug);

  // Don't allow modal actions when the resources tab is active
  const isViewingResources = activeTab === "resources";

  const isSubmitDisabled =
    userCannotEdit ||
    (isEditingExistingNode && !isFormDirty) ||
    isViewingResources;

  const showDeleteButton = id && !isDisabledTemplatedNode;

  const showTemplatedNodeInstructions =
    isTemplatedFrom && Boolean(node?.data?.isTemplatedNode);

  const showMakeUniqueButton = id && isClone(id) && !isDisabledTemplatedNode;

  const disabled = isTemplatedFrom
    ? !canUserEditTemplatedNode
    : !canUserEditNode(teamSlug);

  const changeNodeType = (type: TYPES) => {
    navigate({
      to: getNodeRoute(parent, before),
      params: {
        team: teamSlug,
        flow: flowSlug,
        ...(parent && { parent }),
        ...(before && { before }),
      },
      search: (prev) => ({
        ...prev,
        type: SLUGS[type] as NodeSearchParams["type"],
      }),
      state: (prev) => prev,
    });
  };

  return (
    <>
      <StyledDialog
        open
        fullWidth
        disableScrollLock
        onClose={(_event, reason) => {
          if (reason === "escapeKeyDown") {
            handleClose();
          }
        }}
      >
        <DialogTitle
          sx={{
            py: 1,
            px: 2.5,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <ChangeComponentHeader
            type={type}
            onChange={changeNodeType}
            canChange={!handleDelete}
          />

          <CloseButton onClick={handleClose} sx={{ marginRight: -1 }} />
        </DialogTitle>
        <TabList sx={{ px: 2.5 }}>
          <Tabs
            onChange={(_event, newValue: ModalTab) => setActiveTab(newValue)}
            value={activeTab}
            aria-label="Component editor tabs"
          >
            {MODAL_TABS.map(({ label, value }) => (
              <StyledTab key={value} value={value} label={label} />
            ))}
          </Tabs>
        </TabList>
        <DialogContent
          dividers
          sx={{ p: 0, position: "relative", flexGrow: 1, overflowY: "auto" }}
        >
          <Box sx={{ display: activeTab === "edit" ? "block" : "none" }}>
            {isStaging && (
              <Box sx={{ px: 2, pt: 2 }}>
                <WarningContainer
                  sx={{
                    m: 0,
                    mb: showTemplatedNodeInstructions ? 2 : -2,
                  }}
                  icon={ErrorOutlineOutlined}
                >
                  Changes you make here will be lost overnight. Edit on
                  production to keep your changes.
                </WarningContainer>
              </Box>
            )}
            {!handleDelete && (
              <TextInputToggle type={type} parent={parent} before={before} />
            )}
            <AppErrorBoundary>
              <Component
                formikRef={formikRef}
                node={node}
                {...node?.data}
                {...extraProps}
                id={id}
                disabled={disabled}
                handleSubmit={(
                  data: { data?: Record<string, unknown> },
                  children:
                    Array<Record<string, unknown>> | undefined = undefined,
                ) => {
                  // Handle internal portals
                  if (typeof data === "string" && parent) {
                    connect(parent, data, { before });
                  } else {
                    const parsedData = parseFormValues(Object.entries(data));
                    const parsedChildren =
                      children?.map((o) =>
                        parseFormValues(Object.entries(o)),
                      ) || undefined;

                    if (handleDelete) {
                      updateNode(
                        { id, ...parsedData },
                        { children: parsedChildren },
                      );
                    } else {
                      addNode(parsedData, {
                        children: parsedChildren,
                        parent,
                        before,
                      });
                    }
                  }

                  navigate({
                    to: "/app/$team/$flow",
                    params: {
                      team: teamSlug,
                      flow: flowSlug,
                    },
                  });
                }}
              />
            </AppErrorBoundary>
          </Box>
          {activeTab === "history" && (
            <Box sx={{ p: 2.5 }}>
              {id ? (
                <ComponentHistory nodeId={id} />
              ) : (
                <Typography variant="body2" sx={{ color: "text.secondary" }}>
                  History is not available yet.
                </Typography>
              )}
            </Box>
          )}
          {activeTab === "resources" && (
            <Box
              sx={{ p: 2.5, minHeight: "100%", bgcolor: "background.default" }}
            >
              <Resources type={type} />
            </Box>
          )}
        </DialogContent>
        <DialogActions
          disableSpacing
          sx={{ justifyContent: "flex-start", alignItems: "stretch" }}
        >
          {showDeleteButton && (
            <Button
              color="secondary"
              variant="contained"
              onClick={() => {
                handleDelete && handleDelete();
                navigate({
                  to: "/app/$team/$flow",
                  params: {
                    team: teamSlug,
                    flow: flowSlug,
                  },
                });
              }}
              disabled={disabled || isViewingResources}
              sx={{ gap: 1 }}
            >
              <DeleteIcon sx={{ color: "warning.dark" }} fontSize="medium" />
              Delete
            </Button>
          )}
          <Box
            sx={{
              display: "flex",
              alignItems: "stretch",
              marginLeft: "auto",
              gap: 1,
            }}
          >
            {showMakeUniqueButton && (
              <Button
                variant="contained"
                color="secondary"
                onClick={() => {
                  if (id) makeUnique(id, parent);
                  navigate({
                    to: "/app/$team/$flow",
                    params: {
                      team: teamSlug,
                      flow: flowSlug,
                    },
                  });
                }}
                disabled={disabled}
              >
                Make unique
              </Button>
            )}
            <Button
              type="submit"
              variant="contained"
              color="primary"
              form="modal"
              disabled={isSubmitDisabled}
              // Switch to edit tab on submit, so any validation errors are visible
              onClick={() => setActiveTab("edit")}
            >
              {handleDelete ? `Update` : `Create`}
            </Button>
          </Box>
        </DialogActions>
      </StyledDialog>
      <Dialog
        open={showUnsavedWarning}
        onClose={handleCancelClose}
        aria-labelledby="unsaved-changes-dialog-title"
        aria-describedby="unsaved-changes-dialog-description"
        maxWidth="md"
      >
        <DialogTitle
          id="unsaved-changes-dialog-title"
          variant="h3"
          component="h1"
        >
          Unsaved changes
        </DialogTitle>
        <DialogContent dividers>
          <Box id="unsaved-changes-dialog-description">
            You have unsaved changes. Are you sure you want to close without
            saving?
          </Box>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={handleCancelClose}
            variant="contained"
            color="secondary"
          >
            Continue editing
          </Button>
          <Button
            onClick={handleConfirmClose}
            variant="contained"
            color="warning"
          >
            Discard changes
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default FormModal;
