// Vici's guide browser test (scripts/check-guide-render.mjs, from the pinned checkout) against the
// page served over http, as Vici asks for a prototype whose modules do not run from a file: the guide
// opens once per tab, focus and keyboard behave, Escape, reopen, reload, ?guide=0 and ?guide=present,
// full screen on a phone, and no console error in any tab. The test is Vici's, run as it ships.
// Usage: node tests/guide-render.mjs [--vici <ViciDesign checkout>]   (default ../ViciDesign)
// Prints Vici's own GUIDE BEHAVIOUR OK when it passes.
import { existsSync } from "node:fs";
import { spawn } from "node:child_process";
import path from "node:path";
import { APP_ROOT, serveStatic } from "./lib/harness.mjs";

const at = process.argv.indexOf("--vici");
const vici = path.resolve(APP_ROOT, at > 0 ? process.argv[at + 1] : "../ViciDesign");
const test = path.join(vici, "scripts/check-guide-render.mjs");
if (!existsSync(test)) {
  console.error(`No Vici checkout with scripts/check-guide-render.mjs at ${vici}. Check out ViciDesign at the pinned commit there, or pass --vici.`);
  process.exit(1);
}

const server = await serveStatic(APP_ROOT, 8767);
const code = await new Promise((resolve) => {
  const child = spawn(process.execPath, [test, server.base], { cwd: vici, stdio: "inherit", env: process.env });
  child.on("exit", (c) => resolve(c ?? 1));
});
await server.close();
process.exit(code);
