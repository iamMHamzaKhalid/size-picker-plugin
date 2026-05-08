export type ApplyMode = "width" | "height" | "both";
export type Anchor = "center" | "topleft";

export interface ResizePlanInput {
  oldX: number;
  oldY: number;
  oldWidth: number;
  oldHeight: number;
  refWidth: number;
  refHeight: number;
  mode: ApplyMode;
  anchor: Anchor;
  /** Pass true for LineNode — height must remain 0. */
  isLine?: boolean;
}

export interface ResizePlan {
  newX: number;
  newY: number;
  newWidth: number;
  newHeight: number;
}

/**
 * Pure function that computes new x/y/width/height for a target node given
 * a reference node's dimensions and the chosen apply mode + anchor.
 *
 * Center anchor preserves the target's center point.
 * Top-left anchor leaves x/y untouched.
 *
 * For lines, height is always forced to 0 (Figma constraint).
 */
export function getResizePlan(input: ResizePlanInput): ResizePlan {
  const {
    oldX,
    oldY,
    oldWidth,
    oldHeight,
    refWidth,
    refHeight,
    mode,
    anchor,
    isLine = false,
  } = input;

  let newWidth = oldWidth;
  let newHeight = oldHeight;

  if (mode === "width" || mode === "both") {
    newWidth = refWidth;
  }
  if (mode === "height" || mode === "both") {
    newHeight = refHeight;
  }

  // Figma requires LineNode height to be exactly 0.
  if (isLine) {
    newHeight = 0;
  }

  // Figma rejects width/height of 0 for non-line nodes.
  if (!isLine) {
    if (newWidth <= 0) newWidth = 0.01;
    if (newHeight <= 0) newHeight = 0.01;
  }

  if (anchor === "topleft") {
    return { newX: oldX, newY: oldY, newWidth, newHeight };
  }

  // Center anchor: preserve old center point.
  const oldCenterX = oldX + oldWidth / 2;
  const oldCenterY = oldY + oldHeight / 2;
  const newX = oldCenterX - newWidth / 2;
  const newY = oldCenterY - newHeight / 2;

  return { newX, newY, newWidth, newHeight };
}
