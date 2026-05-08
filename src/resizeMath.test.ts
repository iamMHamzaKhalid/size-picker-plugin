/// <reference types="node" />
import { getResizePlan } from "./resizeMath";

let failures = 0;
let passes = 0;

function approx(a: number, b: number, eps = 1e-6): boolean {
  return Math.abs(a - b) < eps;
}

function assertPlan(
  name: string,
  actual: { newX: number; newY: number; newWidth: number; newHeight: number },
  expected: { newX: number; newY: number; newWidth: number; newHeight: number }
): void {
  const ok =
    approx(actual.newX, expected.newX) &&
    approx(actual.newY, expected.newY) &&
    approx(actual.newWidth, expected.newWidth) &&
    approx(actual.newHeight, expected.newHeight);
  if (ok) {
    passes++;
    console.log(`  PASS  ${name}`);
  } else {
    failures++;
    console.log(`  FAIL  ${name}`);
    console.log(`    expected ${JSON.stringify(expected)}`);
    console.log(`    actual   ${JSON.stringify(actual)}`);
  }
}

console.log("resizeMath tests");

// 1. both + center
assertPlan(
  "both + center: target stays centered on its old center",
  getResizePlan({
    oldX: 100,
    oldY: 100,
    oldWidth: 100,
    oldHeight: 100,
    refWidth: 240,
    refHeight: 160,
    mode: "both",
    anchor: "center",
  }),
  { newX: 30, newY: 70, newWidth: 240, newHeight: 160 }
);

// 2. width only + center
assertPlan(
  "width only + center: height unchanged, x recentred",
  getResizePlan({
    oldX: 0,
    oldY: 0,
    oldWidth: 100,
    oldHeight: 50,
    refWidth: 200,
    refHeight: 999,
    mode: "width",
    anchor: "center",
  }),
  { newX: -50, newY: 0, newWidth: 200, newHeight: 50 }
);

// 3. height only + center
assertPlan(
  "height only + center: width unchanged, y recentred",
  getResizePlan({
    oldX: 0,
    oldY: 0,
    oldWidth: 100,
    oldHeight: 50,
    refWidth: 999,
    refHeight: 150,
    mode: "height",
    anchor: "center",
  }),
  { newX: 0, newY: -50, newWidth: 100, newHeight: 150 }
);

// 4. top-left anchor
assertPlan(
  "top-left anchor: x/y unchanged",
  getResizePlan({
    oldX: 50,
    oldY: 80,
    oldWidth: 100,
    oldHeight: 100,
    refWidth: 240,
    refHeight: 160,
    mode: "both",
    anchor: "topleft",
  }),
  { newX: 50, newY: 80, newWidth: 240, newHeight: 160 }
);

// 5. line node height behaviour
assertPlan(
  "line node: height forced to 0 even if mode requests height",
  getResizePlan({
    oldX: 10,
    oldY: 10,
    oldWidth: 50,
    oldHeight: 0,
    refWidth: 200,
    refHeight: 100,
    mode: "both",
    anchor: "topleft",
    isLine: true,
  }),
  { newX: 10, newY: 10, newWidth: 200, newHeight: 0 }
);

console.log(`\n${passes} passed, ${failures} failed`);
if (failures > 0) process.exit(1);
