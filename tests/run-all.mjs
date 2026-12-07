// Runs every check in order and prints a summary. The page itself needs none of this.
// Usage: node tests/run-all.mjs               (all suites)
//        node tests/run-all.mjs engine smoke  (only the named suites)
// The data suite compares the site's map with a checkout of the challenge repository's main branch:
// DL_CHALLENGE names its folder (default ../mobilitychallenge, next to this checkout).
// Vici's page check, its guide test, the 30 s idle test and the case and docs checks run on
// their own (history/GATES.md and tests/README.md list them). The Python checks (tools/export_fixtures.py --check, tools/check_plan.py) and the two GitHub
// checks (tests/remote.mjs, tests/pages.mjs) are not part of this run; tests/README.md has them.
import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { APP_ROOT } from "./lib/harness.mjs";

const challenge = path.resolve(APP_ROOT, process.env.DL_CHALLENGE || "../mobilitychallenge");
// vici-files compares vici/ with a checkout of ViciDesign at the pinned commit: DL_VICI names it.
const vici = path.resolve(APP_ROOT, process.env.DL_VICI || "../ViciDesign");

const SUITES = [
  { id: "tokens", what: "colour system on Vici's tokens, light and dark: contrast, colour-blind separation", file: "tests/tokens.mjs" },
  { id: "page-icon", what: "page icon: favicon, header and loading screen", file: "tests/page-icon.mjs" },
  { id: "vici-files", what: "vici/ holds Vici 2.0.0's dist/ and assets/ unchanged", file: "tests/vici-files.mjs", args: ["--vici", vici], needs: vici },
  { id: "data", what: "both maps are the challenge's, byte for byte; plans, scores and traces recorded on them", file: "tests/data.mjs", args: ["--challenge", challenge], needs: challenge },
  { id: "engine", what: "the engine against flatland on both maps: Python semantics, distance maps, every run step by step without and with malfunctions, the score's terms", file: "tests/engine.mjs" },
  { id: "negctl", what: "the engine checks catch planted changes", file: "tests/engine-negctl.mjs" },
  { id: "story", what: "the Story tab's figures, moments and situation line against the Python traces", file: "tests/story.mjs" },
  { id: "guide", what: "the guide's figures against the scenario, the challenge's rules and the Python traces", file: "tests/guide.mjs" },
  { id: "glide", what: "the map moves each train at its own speed and keeps a standing train at its cell's centre, against the Python traces of both maps", file: "tests/glide.mjs" },
  { id: "smoke", what: "boot, nothing moving by itself, runs, panel, map, the grid and its switch, Vici's guide and stepper, story, Next's glide, reduced motion, failures, the map switch, the Malfunctions switch (Chromium)", file: "tests/smoke.mjs", browser: true },
  { id: "layout", what: "viewports from 1920×1080 to 320×640 on both maps, the guides' chapters, touch targets (Chromium)", file: "tests/layout.mjs", browser: true },
  { id: "shape", what: "every box square, as Vici 2.0 draws them: the files, and the rendered app in both themes (Chromium)", file: "tests/shape.mjs", browser: true },
  { id: "exhibit", what: "the first view as an exhibit at 1280×720 on both maps and themes, nothing kept in storage, records by name (Chromium)", file: "tests/exhibit.mjs", browser: true }
];

const only = process.argv.slice(2);
const chosen = SUITES.filter((s) => !only.length || only.includes(s.id));
const summary = [];
for (const s of chosen) {
  console.log(`\n=== ${s.id}: ${s.what} ===`);
  if (s.needs && !existsSync(s.needs)) {
    console.log(`Not run: no checkout of the challenge repository at ${s.needs} (set DL_CHALLENGE).`);
    continue;
  }
  const started = Date.now();
  const r = spawnSync(process.execPath, [path.join(APP_ROOT, s.file), ...(s.args || [])], { cwd: APP_ROOT, stdio: "inherit", env: process.env });
  summary.push({ ...s, ok: r.status === 0, seconds: Math.round((Date.now() - started) / 1000) });
  if (r.status === 2 && s.browser) {
    console.log("Playwright is missing; the browser suites are skipped. See tests/README.md.");
    break;
  }
}

console.log("\n=== Summary ===");
for (const s of summary) console.log(`${s.ok ? "PASS" : "FAIL"}  ${s.id.padEnd(10)} ${String(s.seconds).padStart(4)} s  ${s.what}`);
const skipped = chosen.length - summary.length;
if (skipped) console.log(`(${skipped} suite${skipped === 1 ? "" : "s"} not run)`);
const allPassed = summary.length === chosen.length && summary.every((s) => s.ok);
if (allPassed) console.log(`ALL_SUITES_PASSED ${summary.length}/${SUITES.length}`);
process.exit(allPassed ? 0 : 1);
