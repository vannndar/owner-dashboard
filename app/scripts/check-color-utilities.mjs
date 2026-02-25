import { readFileSync } from "node:fs";
import { join } from "node:path";
import { execSync } from "node:child_process";

const root = process.cwd();
const allowList = [
  "src/components/ui/",
  "src/app/globals.css",
];

const forbidden = /\b(?:bg|text|border|from|to)-(?:slate|indigo|purple|emerald|red|orange|blue|sky|amber)\b/g;

const files = execSync('rg --files src/app src/components', { cwd: root, encoding: "utf8" })
  .split(/\r?\n/)
  .filter(Boolean)
  .filter((f) => f.endsWith(".tsx") || f.endsWith(".ts") || f.endsWith(".css"));

const violations = [];

for (const rel of files) {
  const normalized = rel.replaceAll("\\", "/");
  if (allowList.some((prefix) => normalized.startsWith(prefix) || normalized === prefix)) continue;
  const content = readFileSync(join(root, rel), "utf8");
  const matches = content.match(forbidden);
  if (matches?.length) {
    violations.push({ file: normalized, matches: [...new Set(matches)].slice(0, 8) });
  }
}

if (violations.length) {
  console.error("Forbidden raw color utilities detected outside design-system layer:");
  for (const v of violations) {
    console.error(`- ${v.file}: ${v.matches.join(", ")}`);
  }
  process.exit(1);
}

console.log("Color utility check passed.");
