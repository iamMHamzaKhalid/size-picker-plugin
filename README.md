# Size Picker

A "size eyedropper" for Figma. Capture one or more target layers, then point at a reference layer and apply its width, height, or both dimensions to every captured target in one click.

## What it does

1. Select target layers in Figma.
2. Click **Capture Targets** in the plugin.
3. Select one reference layer on the canvas.
4. Click **Apply Width**, **Apply Height**, or **Apply Width + Height**.
5. All captured targets are resized to match the reference.

## How it differs from normal scale/resize tools

- Figma's built-in **Scale** tool scales by ratio relative to each layer's own bounding box. Size Picker copies *exact* dimensions from a reference layer to many targets.
- The **W/H** input fields in the right panel only set dimensions for the currently selected layers, and require typing exact numbers. Size Picker takes them from a layer you point at.
- Size Picker preserves each target's **center point** by default (toggleable to top-left), so the visual layout doesn't shift the way it does when you type a new W/H.
- It works on a captured set, not on the active selection — you don't have to re-select multiple layers each time you change the reference.

## Local development setup

```bash
npm install
npm run build      # produces dist/code.js and dist/ui.html
npm run watch      # rebuilds on change
npm run typecheck  # tsc --noEmit
npm test           # runs the resizeMath tests
```

## Figma desktop testing

1. `npm install && npm run build`
2. Open Figma desktop.
3. Menu → **Plugins** → **Development** → **Import plugin from manifest…**
4. Pick `size-picker-plugin/manifest.json`.
5. In any Figma file: select 2–3 rectangles, run **Plugins → Development → Size Picker**.
6. Click **Capture Targets**.
7. Select a different rectangle as the reference.
8. Click **Apply Width + Height**. The captured rectangles take on the reference's W/H, centered on their old positions.

### Acceptance test

Select three rectangles → **Capture Targets** → select a fourth rectangle → **Apply Width + Height**. The three captured rectangles match the fourth's dimensions. The reference itself is not touched even if it was originally part of the captured set.

You should see a notification like:

```
Applied 240 × 160 to 3 layers. Skipped 0.
```

## Publishing checklist

- [ ] Bump `version` in `package.json`.
- [ ] Run `npm run typecheck` and `npm test`.
- [ ] Run `npm run build` and verify `dist/code.js` and `dist/ui.html` exist.
- [ ] Manually test in Figma desktop with rectangles, frames, lines, text.
- [ ] Verify it still respects `documentAccess: dynamic-page` (uses `getNodeByIdAsync`).
- [ ] Add a 128×128 plugin icon and cover image, reference them from `manifest.json` if publishing.
- [ ] Submit via **Plugins → Manage plugins in development** → **Publish new release**.

## Known limitations

- **No collision/spacing preservation.** Captured targets are resized in place; they may overlap siblings. This is intentional in v1.
- **Auto-layout children.** Resizing a child of an auto-layout frame may be partially or fully ignored by Figma's layout engine. The plugin reports such cases as skipped or applied-with-no-visible-effect.
- **Constraints.** With **Ignore constraints** off, child layer constraints can shift inside the resized frame as Figma's normal `resize()` rules apply.
- **Locked nodes.** Resizing locked nodes can throw — those are caught per-node and counted as skipped.
- **Lines.** `LineNode` height is forced to `0` (Figma requirement). Only width is meaningful.
- **Missing fonts.** The plugin warns but does not block. Text inside resized frames may reflow once fonts load.
- **One page.** Captured target IDs are global; if the page changes and a node ID is no longer reachable, that target is skipped.

## File layout

```
size-picker-plugin/
  manifest.json
  package.json
  tsconfig.json
  scripts/build-ui.js
  src/
    code.ts         # plugin controller
    ui.html         # plugin UI (inline JS)
    resizeMath.ts   # pure resize math (unit-tested)
    resizeMath.test.ts
  dist/
    code.js         # built bundle
    ui.html         # copied from src
```

## v2 ideas (not implemented)

- "Start Picker Mode" — after capturing, selecting a reference auto-applies via `selectionchange`.
- Spacing/collision preservation inspired by the prototype's `computeReferenceApply`.
- Presets and keyboard shortcuts.
- "Apply to matching selected object types only."
- "Include children inside selected frames/groups."
