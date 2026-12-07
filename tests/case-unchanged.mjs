// The case is unchanged by the rebuild on Vici 2.0: the engine, the controllers, the simulation and
// the files around it, the maps' data, the Python traces the tests compare with, and the Python tools
// are byte for byte as at <base> (gh-pages before the rebuild). Only the page around them changed.
//   node tests/case-unchanged.mjs <base>            Prints CASE_UNCHANGED files=<n>
// With --tests: no test was skipped or deleted. Every test file of <base> is still here (a renamed one
// under the name RENAMED gives), every suite still runs from tests/run-all.mjs or tests/README.md's
// GitHub checks, and no test file holds a skip.
//   node tests/case-unchanged.mjs <base> --tests    Prints TESTS_KEPT files=<n>
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { APP_ROOT } from "./lib/harness.mjs";

const [base, mode] = process.argv.slice(2);
if (!base) { console.error("Usage: node tests/case-unchanged.mjs <base commit> [--tests]"); process.exit(1); }
const git = (...a) => execFileSync("git", a, { cwd: APP_ROOT, encoding: "buffer", maxBuffer: 1 << 28 });
const listAt = (ref) => git("ls-tree", "-r", "--name-only", ref).toString().split("\n").filter(Boolean);
const head = (f) => (existsSync(path.join(APP_ROOT, f)) ? readFileSync(path.join(APP_ROOT, f)) : null);

// The case: what the page computes and what it is checked against.
const CASE = [
  /^js\/engine\//, /^js\/controllers\//,
  /^js\/(sim|runs|story|glide|floor|network|hashorder|maps|format)\.js$/,
  /^data\//, /^tests\/fixtures\//, /^tools\/.+\.py$/
];
// Test files renamed by the rebuild, with the reason.
const RENAMED = { "tests/hexagon.mjs": { to: "tests/shape.mjs", why: "Vici 2.0 draws squares, not hexagons: the same scan, for the square rule" } };

const before = listAt(base);
const fails = [];

if (mode !== "--tests") {
  const files = before.filter((f) => CASE.some((r) => r.test(f)));
  const now = listAt("HEAD").concat(execFileSync("git", ["ls-files", "--others", "--exclude-standard"], { cwd: APP_ROOT, encoding: "utf8" }).split("\n")).filter((f) => CASE.some((r) => r.test(f)));
  for (const f of files) {
    const was = git("show", `${base}:${f}`);
    const is = head(f);
    if (!is) fails.push(`${f} is gone`);
    else if (!was.equals(is)) fails.push(`${f} differs from ${base}`);
  }
  for (const f of new Set(now)) if (!before.includes(f)) fails.push(`${f} is new in the case`);
  if (!files.length) fails.push(`no case file found at ${base}`);
  // Positive control: the comparison must notice a changed byte.
  const probe = files.find((f) => f.startsWith("js/engine/"));
  const changed = Buffer.concat([git("show", `${base}:${probe}`), Buffer.from(" ")]);
  if (changed.equals(git("show", `${base}:${probe}`))) fails.push("control: a changed byte went unnoticed");
  if (fails.length) { console.error(fails.map((f) => `✗ ${f}`).join("\n")); process.exit(1); }
  console.log(`The engine, controllers, simulation, both maps' data, the Python traces and tools: ${files.length} files as at ${base}.`);
  console.log(`CASE_UNCHANGED files=${files.length}`);
} else {
  const tests = before.filter((f) => /^tests\/[^/]+\.mjs$/.test(f) || /^tests\/lib\//.test(f));
  const runAll = readFileSync(path.join(APP_ROOT, "tests/run-all.mjs"), "utf8");
  const readme = readFileSync(path.join(APP_ROOT, "tests/README.md"), "utf8");
  for (const f of tests) {
    const name = RENAMED[f]?.to ?? f;
    if (!head(name)) { fails.push(`${f} is gone${RENAMED[f] ? ` (renamed to ${name}, also gone)` : ""}`); continue; }
    if (RENAMED[f]) console.log(`renamed: ${f} → ${name} (${RENAMED[f].why})`);
    const suite = /^tests\/[^/]+\.mjs$/.test(name) && !/^tests\/(run-all)\.mjs$/.test(name);
    if (suite && !runAll.includes(`"${name}"`) && !readme.includes(name.replace(/^tests\//, ""))) fails.push(`${name} runs from neither run-all.mjs nor tests/README.md`);
  }
  const SKIPS = /\b(it|test|describe)\.(skip|todo)\s*\(|\bx(it|describe)\s*\(|\.only\s*\(|\/\/\s*(skip|disabled)\b/i;
  const nowTests = listAt("HEAD").concat(execFileSync("git", ["ls-files", "--others", "--exclude-standard"], { cwd: APP_ROOT, encoding: "utf8" }).split("\n")).filter((f) => /^tests\/.+\.mjs$/.test(f));
  for (const f of new Set(nowTests)) {
    const body = head(f)?.toString() ?? "";
    const m = body.match(SKIPS);
    if (m && f !== "tests/case-unchanged.mjs") fails.push(`${f} holds a skip: "${m[0]}"`);
  }
  if (!SKIPS.test("test.skip(")) fails.push("control: a planted test.skip went unnoticed");
  if (fails.length) { console.error(fails.map((f) => `✗ ${f}`).join("\n")); process.exit(1); }
  console.log(`Every test file of ${base} is here and runs; none holds a skip.`);
  console.log(`TESTS_KEPT files=${tests.length}`);
}
