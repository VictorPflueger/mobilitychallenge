// Vici's own page check (integrations/claude/skills/vici/scripts/check-page.mjs, from the pinned
// checkout) on every HTML file of the site: names, byline, writing, guide, exhibits, counts, unknowns,
// short forms, no auto-advance, storage and the security policy. The check is Vici's and is run as it
// ships; nothing here loosens it. vici/ (Vici's own files) and tests/ are not pages of the site.
// Usage: node tests/vici-check.mjs [--vici <ViciDesign checkout>]   (default ../ViciDesign)
// Prints VICI_CHECK_OK pages=<n> when every page prints PAGE OK.
import { readdirSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { APP_ROOT } from "./lib/harness.mjs";

const at = process.argv.indexOf("--vici");
const vici = path.resolve(APP_ROOT, at > 0 ? process.argv[at + 1] : "../ViciDesign");
const checker = path.join(vici, "integrations/claude/skills/vici/scripts/check-page.mjs");
if (!existsSync(checker)) {
  console.error(`No Vici checkout with check-page.mjs at ${vici}. Check out ViciDesign at the pinned commit there, or pass --vici.`);
  process.exit(1);
}

const SKIP = new Set(["vici", "tests", "node_modules", "history", "tools"]);
function pages(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.isDirectory()) return SKIP.has(e.name) || e.name.startsWith(".") ? [] : pages(path.join(dir, e.name));
    return e.name.endsWith(".html") ? [path.join(dir, e.name)] : [];
  });
}

const list = pages(APP_ROOT);
if (!list.length) { console.error("No HTML page found."); process.exit(1); }
const failed = [];
for (const p of list) {
  const r = spawnSync(process.execPath, [checker, p, "--vici", vici], { encoding: "utf8" });
  const out = `${r.stdout}${r.stderr}`;
  const ok = r.status === 0 && /^PAGE OK\s*$/m.test(out);
  console.log(`${ok ? "PASS" : "FAIL"}  ${path.relative(APP_ROOT, p)}`);
  if (!ok) { failed.push(p); console.log(out.split("\n").filter((l) => !/^✓/.test(l)).join("\n")); }
}
if (failed.length) { console.error(`${failed.length} of ${list.length} page(s) fail Vici's page check.`); process.exit(1); }
console.log(`VICI_CHECK_OK pages=${list.length}`);
