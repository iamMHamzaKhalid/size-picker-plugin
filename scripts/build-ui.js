// Copies src/ui.html → dist/ui.html. The UI script is inline in ui.html, so no
// separate bundling step is needed.
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const src = path.join(root, "src", "ui.html");
const distDir = path.join(root, "dist");
const dest = path.join(distDir, "ui.html");

fs.mkdirSync(distDir, { recursive: true });
fs.copyFileSync(src, dest);
console.log("Copied", src, "→", dest);
