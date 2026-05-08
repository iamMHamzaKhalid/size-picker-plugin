// Bundles the runtime files Figma needs into size-picker-figma.zip.
// Files included: manifest.json, dist/code.js, dist/ui.html.
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const root = path.resolve(__dirname, "..");
const zipName = "size-picker-figma.zip";
const zipPath = path.join(root, zipName);

const required = ["manifest.json", "dist/code.js", "dist/ui.html"];
for (const rel of required) {
  if (!fs.existsSync(path.join(root, rel))) {
    console.error(`Missing ${rel}. Run \`npm run build\` first.`);
    process.exit(1);
  }
}

if (fs.existsSync(zipPath)) fs.rmSync(zipPath);

try {
  execSync(`zip -r ${zipName} ${required.join(" ")}`, {
    cwd: root,
    stdio: "inherit",
  });
} catch (err) {
  console.error("Failed to create zip. Is the `zip` command installed?");
  process.exit(1);
}

const sizeKb = (fs.statSync(zipPath).size / 1024).toFixed(1);
console.log(`\nCreated ${zipName} (${sizeKb} KB)`);
console.log("Send this to your teammate. They unzip it and import manifest.json in Figma desktop.");
