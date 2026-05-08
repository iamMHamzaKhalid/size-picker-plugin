import { getResizePlan, ApplyMode, Anchor } from "./resizeMath";

interface CapturePayload {
  type: "capture";
}

interface ApplyPayload {
  type: "apply";
  mode: ApplyMode;
  anchor: Anchor;
  ignoreConstraints: boolean;
  keepOpen: boolean;
}

interface ClearPayload {
  type: "clear";
}

interface ReadyPayload {
  type: "ready";
}

type UIMessage = CapturePayload | ApplyPayload | ClearPayload | ReadyPayload;

interface SelectionInfo {
  count: number;
  firstWidth: number | null;
  firstHeight: number | null;
  firstName: string | null;
}

let capturedTargetIds: string[] = [];

figma.showUI(__html__, { width: 320, height: 540, themeColors: true });

function isResizableNode(
  node: BaseNode | null
): node is SceneNode & { resize: (w: number, h: number) => void } {
  if (!node) return false;
  if (node.type === "DOCUMENT" || node.type === "PAGE") return false;
  // SceneNode shape: must have width, height, x, y and resize().
  const candidate = node as unknown as {
    width?: unknown;
    height?: unknown;
    x?: unknown;
    y?: unknown;
    resize?: unknown;
  };
  if (
    typeof candidate.width !== "number" ||
    typeof candidate.height !== "number" ||
    typeof candidate.x !== "number" ||
    typeof candidate.y !== "number"
  ) {
    return false;
  }
  if (typeof candidate.resize !== "function") return false;
  return true;
}

function getSelectionInfo(): SelectionInfo {
  const sel = figma.currentPage.selection;
  if (sel.length === 0) {
    return { count: 0, firstWidth: null, firstHeight: null, firstName: null };
  }
  const first = sel[0];
  const w = "width" in first ? (first as SceneNode).width : null;
  const h = "height" in first ? (first as SceneNode).height : null;
  return {
    count: sel.length,
    firstWidth: typeof w === "number" ? w : null,
    firstHeight: typeof h === "number" ? h : null,
    firstName: first.name,
  };
}

function postState(extra?: Record<string, unknown>): void {
  const sel = getSelectionInfo();
  figma.ui.postMessage({
    type: "state",
    selection: sel,
    capturedCount: capturedTargetIds.length,
    ...extra,
  });
}

async function handleCapture(): Promise<void> {
  const sel = figma.currentPage.selection;
  if (sel.length === 0) {
    figma.notify("Select one or more target layers first.");
    postState({ status: "Select one or more target layers first." });
    return;
  }
  capturedTargetIds = sel.map((n) => n.id);
  figma.notify(`Captured ${capturedTargetIds.length} target${capturedTargetIds.length === 1 ? "" : "s"}.`);
  postState({
    status: `Captured ${capturedTargetIds.length} target layer${capturedTargetIds.length === 1 ? "" : "s"}.`,
  });
}

async function handleApply(payload: ApplyPayload): Promise<void> {
  if (capturedTargetIds.length === 0) {
    figma.notify("Capture target layers first.");
    postState({ status: "Capture target layers first." });
    return;
  }

  const sel = figma.currentPage.selection;
  if (sel.length === 0) {
    figma.notify("Select one reference layer.");
    postState({ status: "Select one reference layer." });
    return;
  }

  const reference = sel[0];
  if (!isResizableNode(reference)) {
    figma.notify("Reference layer is not resizable.");
    postState({ status: "Reference layer is not resizable." });
    return;
  }

  const refWidth = (reference as SceneNode).width;
  const refHeight = (reference as SceneNode).height;
  const refId = reference.id;
  const usedFirstOnly = sel.length > 1;

  // Warn (non-blocking) if any captured target is a text node and document has missing fonts.
  let missingFontWarning = false;
  if (figma.hasMissingFont) {
    missingFontWarning = true;
  }

  let applied = 0;
  let skipped = 0;
  const errors: string[] = [];

  for (const id of capturedTargetIds) {
    if (id === refId) {
      // Don't resize the reference against itself.
      skipped++;
      continue;
    }
    let node: BaseNode | null = null;
    try {
      node = await figma.getNodeByIdAsync(id);
    } catch (e) {
      skipped++;
      continue;
    }
    if (!node) {
      skipped++;
      continue;
    }
    if (!isResizableNode(node)) {
      skipped++;
      continue;
    }

    const sceneNode = node as SceneNode & {
      resize: (w: number, h: number) => void;
      resizeWithoutConstraints?: (w: number, h: number) => void;
    };

    try {
      const isLine = node.type === "LINE";
      const plan = getResizePlan({
        oldX: sceneNode.x,
        oldY: sceneNode.y,
        oldWidth: sceneNode.width,
        oldHeight: sceneNode.height,
        refWidth,
        refHeight,
        mode: payload.mode,
        anchor: payload.anchor,
        isLine,
      });

      if (
        payload.ignoreConstraints &&
        typeof sceneNode.resizeWithoutConstraints === "function"
      ) {
        sceneNode.resizeWithoutConstraints(plan.newWidth, plan.newHeight);
      } else {
        sceneNode.resize(plan.newWidth, plan.newHeight);
      }

      if (payload.anchor === "center") {
        sceneNode.x = plan.newX;
        sceneNode.y = plan.newY;
      }

      applied++;
    } catch (err) {
      skipped++;
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`${node.name}: ${msg}`);
    }
  }

  const dims = `${Math.round(refWidth)} × ${Math.round(refHeight)}`;
  const summary = `Applied ${dims} to ${applied} layer${applied === 1 ? "" : "s"}. Skipped ${skipped}.`;
  figma.notify(summary);

  postState({
    status: summary,
    usedFirstOnly,
    missingFontWarning,
    errors,
  });

  if (!payload.keepOpen) {
    figma.closePlugin(summary);
  }
}

figma.ui.onmessage = async (msg: UIMessage): Promise<void> => {
  if (!msg || typeof msg !== "object") return;
  switch (msg.type) {
    case "ready":
      postState();
      return;
    case "capture":
      await handleCapture();
      return;
    case "apply":
      await handleApply(msg);
      return;
    case "clear":
      capturedTargetIds = [];
      postState({ status: "Cleared captured targets." });
      return;
  }
};

figma.on("selectionchange", () => {
  postState();
});

// v2 TODO: "Start Picker Mode" — auto-apply on selectionchange after capture.
// v2 TODO: spacing/collision preservation (see prototype computeReferenceApply).
// v2 TODO: presets and keyboard shortcuts.
// v2 TODO: "Apply to matching selected object types only."
// v2 TODO: "Include children inside selected frames/groups."
