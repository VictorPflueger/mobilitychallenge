// Nothing moves on by itself. On both maps, without and with malfunctions, the test opens the story's
// first step, then each next step with the decision bar's Next as a person would, lets Next's glide
// end (at most 4 s), takes a snapshot and leaves the page 30 s without any input. The step must then
// still be the same: the same story step and stepper square, the same run, time step and picked train,
// every train on the map where it stood, no glide running, no animation playing, no timer or progress
// element and no countdown in the page's words. 2 maps × 2 malfunction settings × 6 steps = 24 steps.
// A planted control proves the oracle can fail: a page whose init script presses Next after 10 s must
// be caught on its first step.
// Usage: node tests/idle.mjs [--seconds 30]   Prints IDLE_OK steps=24 control=caught
import { APP_ROOT, launchBrowser, serveStatic, SKIP_INTRO, NETWORK_NOISE } from "./lib/harness.mjs";

const at = process.argv.indexOf("--seconds");
const IDLE_MS = 1000 * (at > 0 ? Number(process.argv[at + 1]) : 30);
const CONFIGS = [
  { map: "koeln", malfunctions: false },
  { map: "koeln", malfunctions: true },
  { map: "frankfurt", malfunctions: false },
  { map: "frankfurt", malfunctions: true }
];
const COUNTDOWN = /\bcount\s?down\b|\bauto-?(play|advance)\b|\bnext (step|one) in\b|\bin \d+\s*(s|sec|secs|seconds)\b|\b\d+\s*(s|seconds) (left|remaining)\b/i;

const server = await serveStatic(APP_ROOT, 8768);
const browser = await launchBrowser();

/** What must not change while nobody touches the page. */
function snapshot() {
  const dl = window.dispatchLab;
  const s = dl.state;
  const trains = [...document.querySelectorAll("#map .train")].map((g) => `${g.dataset.train ?? ""}@${g.getAttribute("transform") ?? ""}|${g.getAttribute("class")}`).join(";");
  const current = document.querySelector(".dl-stepper [aria-current]");
  return {
    story: s.story, run: s.run, t: s.t, selected: s.selected ?? null, gliding: !!s.gliding,
    stepper: current ? current.textContent.trim() : null,
    claim: document.getElementById("claim")?.textContent.trim(),
    trains
  };
}

/** What must never be there: running animations, timers, progress bars, countdown words. */
function movers() {
  const found = [];
  const running = document.getAnimations().filter((a) => a.playState === "running");
  if (running.length) found.push(`${running.length} animation(s) playing (${running.slice(0, 3).map((a) => a.effect?.target?.className?.baseVal ?? a.effect?.target?.className ?? "?").join(", ")})`);
  const timers = document.querySelectorAll('[role="timer"], progress, [aria-busy="true"]');
  const shown = [...timers].filter((e) => e.getClientRects().length);
  if (shown.length) found.push(`${shown.length} timer, progress or busy element(s) on screen`);
  return found;
}

async function settle(page) {
  await page.waitForFunction(() => window.dispatchLab && !window.dispatchLab.state.gliding, null, { timeout: 8000 });
  await page.waitForTimeout(300);
}

async function idleStep(page, label) {
  await settle(page);
  const before = await page.evaluate(snapshot);
  await page.waitForTimeout(IDLE_MS);
  const after = await page.evaluate(snapshot);
  const fails = [];
  for (const k of Object.keys(before)) if (before[k] !== after[k]) fails.push(`${k} changed${k === "trains" ? "" : ` from ${JSON.stringify(before[k])} to ${JSON.stringify(after[k])}`}`);
  if (after.gliding) fails.push("a glide is still running");
  fails.push(...await page.evaluate(movers));
  const words = await page.evaluate(() => document.body.innerText);
  const m = words.match(COUNTDOWN);
  if (m) fails.push(`countdown words on screen: "${m[0]}"`);
  return { label, fails };
}

async function runConfig({ map, malfunctions }, plant = false) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, reducedMotion: "no-preference" });
  await ctx.route(/^(?!http:\/\/127\.0\.0\.1:8768\/)/, (r) => r.abort());
  await ctx.addInitScript(SKIP_INTRO);
  if (plant) await ctx.addInitScript(() => { setTimeout(() => document.getElementById("btn-next")?.click(), 10000); });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error" && !NETWORK_NOISE.test(m.text())) errors.push(m.text()); });
  await page.goto(`${server.base}?map=${map}${malfunctions ? "&malfunctions=on" : ""}`);
  await page.waitForFunction(() => window.dispatchLab?.steps?.length, null, { timeout: 20000 });
  const total = await page.evaluate(() => window.dispatchLab.steps.length);
  const results = [];
  const name = `${map}${malfunctions ? " with malfunctions" : ""}`;
  for (let i = 0; i < (plant ? 1 : total); i++) {
    if (i > 0) await page.click("#btn-next");
    const r = await idleStep(page, `${name}, step ${i + 1}`);
    const story = await page.evaluate(() => window.dispatchLab.state.story);
    if (!plant && story !== i) r.fails.push(`expected step ${i + 1} open, found ${story + 1}`);
    results.push(r);
  }
  if (errors.length) results.push({ label: `${name}: console`, fails: errors });
  await ctx.close();
  return { results, total };
}

const [control, ...runs] = await Promise.all([runConfig(CONFIGS[0], true), ...CONFIGS.map((c) => runConfig(c))]);
await browser.close();
await server.close();

let steps = 0;
const failures = [];
for (const { results } of runs) for (const r of results) {
  if (!r.label.endsWith("console")) steps++;
  console.log(`${r.fails.length ? "FAIL" : "PASS"}  ${r.label}: ${r.fails.length ? r.fails.join("; ") : `unchanged after ${IDLE_MS / 1000} s`}`);
  if (r.fails.length) failures.push(r.label);
}
const caught = control.results[0].fails.length > 0;
console.log(`${caught ? "PASS" : "FAIL"}  control: a planted timer pressing Next after 10 s ${caught ? `was caught (${control.results[0].fails[0]})` : "went unnoticed"}`);
if (failures.length || !caught) {
  console.error(`${failures.length} step(s) moved on their own${caught ? "" : "; the planted control was not caught"}.`);
  process.exit(1);
}
console.log(`IDLE_OK steps=${steps} control=caught`);
