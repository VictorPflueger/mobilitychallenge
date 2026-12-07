// Dispatch Lab in Chromium, end to end: the page boots over http on Köln, its default map, and on
// Neu-Frankfurt (?map=frankfurt), simulates each map's two runs itself, shows their scores (and the
// Python runner's are the same) beside the leaderboard's current best, and every control does its
// job exactly once; nothing on the page moves on by itself (Vici 2.0: no Play, no autoplay, no
// timer); the map switch goes from one map to the other. No request leaves the page's own server,
// and no console error appears. The cases from playback to failure run on Neu-Frankfurt unless they
// say otherwise.
//   boot      on Köln (no ?map=) and on Neu-Frankfurt: exactly the baseline and the optimized run,
//             the story's first step (the baseline at step 0), their final scores in the key
//             figures, the comparison, the current best −37,374 in the comparison, the key figure
//             and the score chart; no external request
//   playback  no Play, speed or status pill; the step buttons, the timeline and the end of a run,
//             each once per press, and the map holds still in between
//   runs      the two runs and switching between them, their final figures against the current
//             best, the address that remembers the map, the run and the step
//   panel     the tabs by keyboard, the trains table, a train's timetable, the events and a jump
//             to one, the method
//   map       views, the legend strip, a train picked on the map
//   grid      the grid of cells under the map, on both maps: one line per cell edge, under the
//             network, its cells on the drawing's cells in both views, faint in both themes; the
//             Grid switch hides and shows it, and nothing is stored
//   guide     Vici's guide opens on a first visit; its eight chapters by Next, Back and the rail;
//             every key figure explained; the drawings, the penalties and the three results (the
//             two runs with the Python runner's scores, and the current best from the brief); the
//             presenter's script; Start closes it on the story's first step
//   story     the Story tab first; a run's moments jump to their step, the map's situation line
//             (gridlock, waiting trains, all arrived), the way on to the next run and the scores
//   once      on the default page: the guide closes with Escape, is remembered in the tab and
//             reopens; its Show button opens a step and nothing moves on; the theme toggle and the
//             band's stepper act once per click (vici.js acts on some controls by itself)
//   glide     trains move at their own speed (js/glide.js): an S-Bahn of the baseline, at half a
//             cell per step, moves evenly at every quarter step and in every frame while Next
//             glides the map to a step; the glide ends on the step's moment and stays; a standing
//             train stays at the centre of its cell
//   motion    with reduced motion Next shows its step at once and the trains jump from cell to cell
//   failure   on the default page: a missing data file ends on the boot screen with the reason; a
//             score the Python runner did not compute raises a banner, says so in the exhibit's
//             source line and loses its "same score" note
//   maps      the map switch in the band: Köln by default, Neu-Frankfurt and back on the same step
//             of the story, Köln's runs, scores, key figures, views, guide and story against the
//             Python runner's; links to a map, a run and a step (?map=koeln from before Köln
//             became the default among them) or a step of the story, a link without a map; an
//             unknown map or a run the map does not have falls back to the story's first step
//   malfunctions  the Malfunctions switch beside the runs, on both maps: off by default; on, at the
//             same run and step (?malfunctions=on), both runs with the Python runner's scores with
//             malfunctions and its checks, the trains Python has broken down drawn hatched, the
//             legend, the situation line, the first breakdown on the network in the story (its
//             train picked, drawn broken down), the first breakdown in the events, the comparison's
//             note, the scores without malfunctions, the Method tab's seed, draws and test table; the map
//             switch keeps malfunctions on; off again, the runs without them
// Usage: node tests/smoke.mjs [case ...]
import { APP_ROOT, SKIP_INTRO, launchBrowser, serveStatic, wanted, NETWORK_NOISE } from "./lib/harness.mjs";
import { readFileSync } from "node:fs";
import path from "node:path";
import { readJson, traceFacts } from "./lib/trace-facts.mjs";
import { fixturePath, mapPath, referencePath } from "./lib/maps.mjs";
import { scoresParity } from "./engine.mjs";

const refs = Object.fromEntries(["frankfurt", "koeln"].map((id) => [id, JSON.parse(readFileSync(path.join(APP_ROOT, referencePath(id)), "utf8"))]));
const reference = refs.frankfurt;
// The leaderboard's current best, from the project brief: the same on both maps, not simulated.
const BEST = -37374;
const MAP_NAME = { frankfurt: "Neu-Frankfurt", koeln: "Köln" };
const results = [];
const check = (ok, what) => { results.push([ok, what]); if (!ok) console.log(`FAIL  ${what}`); };
// a score to one decimal, halves away from zero, as the page and Python's reports round it
const fmt = (v) => new Intl.NumberFormat("en-GB", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(v).replace("-", "−");
// a difference as the KPI tile shows it: +36,360.0, −28,838.5
const signedFmt = (v) => `${v > 0 ? "+" : ""}${fmt(v)}`;
// the trains on the map at a step of a run, as Python traced it
const onMapInTrace = (map, run, step) => readJson(fixturePath(map, `trace_${run}.json`)).trace[step - 1].pos.filter((p) => p !== null).length;

const browser = await launchBrowser();
const server = await serveStatic(APP_ROOT, 8765);

async function open({ intro = false, url = "", viewport = { width: 1600, height: 900 }, reducedMotion = "no-preference" } = {}) {
  const context = await browser.newContext({ viewport, reducedMotion });
  const external = [];
  await context.route(/^https?:\/\/(?!127\.0\.0\.1)/, (route) => { external.push(route.request().url()); route.abort("blockedbyclient"); });
  if (!intro) await context.addInitScript(SKIP_INTRO);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e.message || e)));
  page.on("console", (m) => { if (m.type() === "error" && !NETWORK_NOISE.test(m.text())) errors.push(m.text()); });
  await page.goto(server.base + url);
  return { context, page, errors, external };
}

const ready = (page) => page.waitForSelector('html[data-boot="ready"]', { timeout: 30000 });
const stepOnScreen = (page) => page.evaluate(() => Math.floor(window.dispatchLab.state.t));
const text = (page, sel) => page.$eval(sel, (el) => el.textContent.trim());
/** A key figure as it reads: its number, its unit, an earlier value struck through, its line and tone. */
const kpi = (page, id) => page.evaluate((id) => {
  const tile = document.querySelector(`#kpi-${id}`);
  const v = tile.querySelector(".vc-stat__value");
  const part = (sel) => v.querySelector(sel)?.textContent.trim() || "";
  const value = [...v.childNodes].filter((n) => !(n.classList?.contains("vc-stat__unit") || n.classList?.contains("vc-stat__was"))).map((n) => n.textContent).join("").trim();
  return { value, unit: part(".vc-stat__unit"), was: part(".vc-stat__was"), sub: tile.querySelector(`#kpi-${id}-sub`).textContent.trim(), tone: tile.dataset.tone || "", label: tile.dataset.vcKpi };
}, id);
/** The run switch (Vici's segmented control): pick a run, read the runs and the one checked. */
const pickRun = (page, id) => page.click(`.dl-run-switch label[data-run="${id}"]`);
const switchRuns = (page) => page.$$eval(".dl-run-switch input", (l) => l.map((i) => [i.value, String(i.checked)]));
/** The map switch in the band: Vici's segmented control, one radio per map. */
const pickMap = (page, id) => Promise.all([page.waitForNavigation(), page.click(`#map-switch label:has(input[value="${id}"])`)]);
/** The Malfunctions switch beside the runs: it loads the page again with them on or off. */
const flipMalfunctions = (page) => Promise.all([page.waitForNavigation(), page.click('label:has(#switch-malfunctions)')]);
/** Nothing on the page moves by itself: the step and the map stay as they are for ms. */
const still = async (page, ms = 1500) => {
  const before = await page.evaluate(() => [window.dispatchLab.state.t, window.dispatchLab.state.story, document.querySelector(".map-svg")?.innerHTML.length]);
  await page.waitForTimeout(ms);
  const after = await page.evaluate(() => [window.dispatchLab.state.t, window.dispatchLab.state.story, document.querySelector(".map-svg")?.innerHTML.length]);
  return JSON.stringify(before) === JSON.stringify(after);
};

/**
 * The grid under the map as the page draws it: its lines and canvas, whether it shows, its place
 * under the network, how far its cell corners land from the drawing's (screen pixels), and its
 * line and canvas colours as the browser resolves them (sRGB bytes).
 */
const gridFacts = (page) => page.evaluate(() => {
  const root = document.querySelector("#map");
  const layer = root.querySelector(".map-grid");
  const view = root.querySelector(".map-svg");
  const lines = layer.querySelector(".grid-lines");
  const canvas = layer.querySelector(".grid-canvas");
  const d = lines.getAttribute("d");
  const rgb = (css) => {
    const c = document.createElement("canvas").getContext("2d");
    c.fillStyle = css;
    c.fillRect(0, 0, 1, 1);
    return [...c.getImageData(0, 0, 1, 1).data.slice(0, 3)];
  };
  const shown = getComputedStyle(layer).display !== "none" && getComputedStyle(layer).visibility === "visible";
  const a = view.getScreenCTM();
  const b = shown ? layer.getScreenCTM() : null;
  let apart = null;
  if (a && b) {
    apart = 0;
    const { W, H } = { W: +canvas.getAttribute("width"), H: +canvas.getAttribute("height") };
    for (const [x, y] of [[0, 0], [W, H], [Math.round(W / 3), Math.round(H / 2)], [Math.round(W * 0.7), Math.round(H * 0.3)]]) {
      const p = new DOMPoint(x, y).matrixTransform(a);
      const q = new DOMPoint(x, y).matrixTransform(b);
      apart = Math.max(apart, Math.hypot(p.x - q.x, p.y - q.y));
    }
  }
  const button = root.querySelector(".grid-button");
  return {
    state: root.dataset.grid, shown, pressed: button?.getAttribute("aria-pressed"), label: button?.textContent,
    down: (d.match(/V/g) || []).length, across: (d.match(/H/g) || []).length,
    canvas: ["x", "y", "width", "height"].map((k) => +canvas.getAttribute(k)),
    under: !!(layer.compareDocumentPosition(view) & Node.DOCUMENT_POSITION_FOLLOWING) && getComputedStyle(layer).zIndex === "auto" && getComputedStyle(layer).pointerEvents === "none",
    apart, line: rgb(getComputedStyle(lines).stroke), ground: rgb(getComputedStyle(canvas).fill),
    stored: localStorage.getItem("dl.grid"), theme: document.documentElement.dataset.theme
  };
});
// OKLab lightness of sRGB bytes (Björn Ottosson's OKLab, as CSS Color 4 uses it).
const oklabL = ([r, g, b]) => {
  const lin = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const [R, G, B] = [r, g, b].map(lin);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
};

try {
  if (wanted("boot")) {
    // Köln without ?map= (the default), then Neu-Frankfurt: on each, exactly the baseline and the
    // optimized run, with the leaderboard's current best between them.
    for (const [id, url] of [["koeln", ""], ["frankfurt", "?map=frankfurt"]]) {
      const ref = refs[id];
      const name = MAP_NAME[id];
      const { context, page, errors, external } = await open({ url });
      await ready(page);
      const lab = await page.evaluate(() => ({ map: window.dispatchLab.map, runs: Object.fromEntries([...window.dispatchLab.runs].map(([rid, r]) => [rid, { score: r.score, steps: r.steps }])) }));
      check(lab.map === id, `boot: ${url ? `with ${url}` : "without ?map="} the page opens on ${name} (${lab.map})`);
      check(JSON.stringify(Object.keys(lab.runs)) === JSON.stringify(["baseline", "optimized"]), `boot: ${name} simulates exactly the baseline and the optimized run (${Object.keys(lab.runs).join(", ")})`);
      check(await page.getAttribute("#tab-story", "aria-selected") === "true", `boot: ${name}: the panel opens on the Story tab`);
      // The story's first step: the baseline at step 0, its key figures against the current best.
      check((await text(page, "#map-run")).startsWith("Baseline") && await stepOnScreen(page) === 0, `boot: ${name}: the story opens on the baseline at step 0`);
      const gap0 = ref.runs.baseline.reward - BEST;
      const best0 = await kpi(page, "best");
      check(best0.label === "Against the best" && best0.value === signedFmt(gap0) && best0.sub === `final ${fmt(ref.runs.baseline.reward)} against −37,374` && best0.tone === "danger",
        `boot: ${name}: the key figure puts the baseline ${signedFmt(gap0)} against the current best (${JSON.stringify(best0)})`);
      await page.click("#tab-score");
      const offered = (await switchRuns(page)).map(([rid]) => rid);
      check(JSON.stringify(offered) === JSON.stringify(["baseline", "optimized"]), `boot: ${name}: the run switch offers the two runs (${offered.join(", ")})`);
      for (const rid of ["baseline", "optimized"]) {
        check(lab.runs[rid].score === ref.runs[rid].reward && lab.runs[rid].steps === ref.runs[rid].steps,
          `boot: ${name}: the browser's ${rid} run scores ${lab.runs[rid].score} in ${lab.runs[rid].steps} steps; the Python runner ${ref.runs[rid].reward} in ${ref.runs[rid].steps}`);
        await pickRun(page, rid);
        const shown = (await kpi(page, "score")).sub;
        check(shown === `at step 0; final ${fmt(ref.runs[rid].reward)}`, `boot: ${name}: picked in the run switch, ${rid}'s final score shows in the key figures (${shown})`);
        const value = await text(page, `.compare-row[data-run="${rid}"] .compare-value`);
        check(value === fmt(ref.runs[rid].reward), `boot: ${name}: the comparison shows ${rid} as ${value}`);
      }
      const rows = await page.$$eval(".compare-row", (l) => l.map((r) => r.dataset.run));
      check(JSON.stringify(rows) === JSON.stringify(["baseline", "leaderboard", "optimized"]) && (await text(page, ".compare .vc-chart__title")) === "Three scores on the same scenario", `boot: ${name}: three scores compared, the current best after the baseline (${rows.join(", ")})`);
      check(await text(page, '.compare-row[data-run="leaderboard"] .compare-value') === "−37,374" && (await text(page, '.compare-row[data-run="leaderboard"] .compare-note')).includes("not simulated"), `boot: ${name}: the comparison shows the leaderboard's −37,374, not simulated`);
      check(!(await text(page, ".compare .vc-chart__subtitle")).includes("malfunctions") && !(await text(page, '.compare-row[data-run="leaderboard"] .compare-note')).includes("malfunctions"), `boot: ${name}: without malfunctions the comparison does not mention them`);
      check((await page.$$(".compare-note.verified")).length === 2, `boot: ${name}: both runs carry 'same score as the Python runner'`);
      const chart = await page.evaluate(() => ({ line: !!document.querySelector(".score-chart .chart-ref"), label: document.querySelector(".score-chart .chart-ref-label")?.textContent, legend: [...document.querySelectorAll(".score-chart .vc-legend li")].map((l) => l.textContent) }));
      check(chart.line && chart.label === "Current best −37,374" && JSON.stringify(chart.legend) === JSON.stringify(["Baseline", "Optimized", "Current best on the leaderboard"]), `boot: ${name}: the score chart draws the current best as its reference line (${chart.label}; ${chart.legend.join(", ")})`);
      const gap = ref.runs.optimized.reward - BEST;
      const best1 = await kpi(page, "best");
      check(best1.value === signedFmt(gap) && best1.sub === `final ${fmt(ref.runs.optimized.reward)} against −37,374` && best1.tone === (gap > 0 ? "success" : "danger"),
        `boot: ${name}: with the optimized run picked, the key figure puts it ${signedFmt(gap)} against the current best (${JSON.stringify(best1)})`);
      const gone = await page.waitForSelector("#boot", { state: "detached", timeout: 3000 }).then(() => true, () => false);
      check(gone, `boot: ${name}: the boot screen is gone`);
      check(!errors.length, `boot: ${name}: no console errors (${errors.join(" | ")})`);
      check(!external.length, `boot: ${name}: no request left the site (${external.join(", ")})`);
      await context.close();
    }
  }

  if (wanted("playback")) {
    // Vici 2.0: nothing steps on by itself. There is no Play, no speed and no status pill; the step
    // buttons and the timeline move the map once per press, and the map holds still in between.
    const opt = traceFacts("optimized");
    const { context, page, errors } = await open({ url: "?map=frankfurt&run=optimized&step=0" });
    await ready(page);
    const gone = await page.evaluate(() => ["#btn-play", ".speed", ".status-pill"].filter((sel) => document.querySelector(sel)));
    check(!gone.length, `playback: no Play button, speed buttons or status pill (${gone.join(", ")})`);
    check(await still(page, 2000), "playback: the map holds still at step 0 for 2 s");
    const label = await text(page, "#step-label");
    check(new RegExp(`^Step 0 of ${reference.runs.optimized.steps.toLocaleString("en-GB")}`).test(label), `playback: the step line names the step and the run's last (${label})`);
    await page.$eval("#timeline", (el) => { el.value = "120"; el.dispatchEvent(new Event("input", { bubbles: true })); });
    const at = await stepOnScreen(page);
    check(at === 120, `playback: the timeline moves to step 120 (${at})`);
    check(new RegExp(`^Step 120 of `).test(await text(page, "#step-label")), "playback: the step line follows");
    await page.click("#btn-step-on");
    check(await stepOnScreen(page) === at + 1, "playback: one step on");
    await page.click("#btn-step-back");
    await page.click("#btn-step-back");
    check(await stepOnScreen(page) === at - 1, "playback: one step back, twice");
    check(await still(page, 1000), "playback: after a press the map holds still");
    await page.click("#btn-end");
    check(await stepOnScreen(page) === opt.steps, `playback: to the last step (${opt.steps} for the optimized run)`);
    const allIn = opt.arrived === opt.n;
    const trains = await kpi(page, "trains");
    check(trains.value === String(opt.arrived) && trains.unit === `of ${opt.n}` && trains.tone === (allIn ? "success" : "danger"), `playback: at the end ${opt.arrived} of ${opt.n} trains arrived (${allIn ? "success" : "danger"} tone; ${JSON.stringify(trains)})`);
    const stops = await kpi(page, "stops");
    check(stops.value === String(opt.served) && stops.unit === `of ${opt.stops}`, `playback: at the end ${opt.served} of ${opt.stops} stops were served with a stop (${JSON.stringify(stops)})`);
    const sc = await kpi(page, "score");
    check(sc.value === fmt(reference.runs.optimized.reward) && sc.sub === `final, after ${reference.runs.optimized.steps.toLocaleString("en-GB")} steps`, `playback: the score ends at ${fmt(reference.runs.optimized.reward)} (${JSON.stringify(sc)})`);
    await page.click("#btn-step-on");
    check(await stepOnScreen(page) === opt.steps, "playback: one step on at the end stays at the end");
    await page.click("#btn-start");
    check(await stepOnScreen(page) === 0, "playback: back to the first step");
    await page.click("#btn-step-back");
    check(await stepOnScreen(page) === 0, "playback: one step back at the start stays at the start");
    check(!errors.length, `playback: no console errors (${errors.join(" | ")})`);
    await context.close();
  }

  if (wanted("runs")) {
    const base = traceFacts("baseline");
    const opt = traceFacts("optimized");
    const { context, page, errors } = await open({ url: "?map=frankfurt&run=baseline&step=900" });
    await ready(page);
    check((await text(page, "#map-run")).startsWith("Baseline") && await stepOnScreen(page) === 900, "runs: the address opens Neu-Frankfurt's baseline at step 900");
    const runsNow = await switchRuns(page);
    check(JSON.stringify(runsNow) === JSON.stringify([["baseline", "true"], ["optimized", "false"]]), `runs: Neu-Frankfurt has exactly the baseline (on screen) and the optimized run (${JSON.stringify(runsNow)})`);
    await page.click("#btn-end");
    check((await kpi(page, "score")).value === fmt(reference.runs.baseline.reward), `runs: the baseline ends at ${fmt(reference.runs.baseline.reward)}`);
    const baseTrains = await kpi(page, "trains");
    check(baseTrains.value === String(base.arrived) && baseTrains.unit === `of ${base.n}`, `runs: ${base.arrived} baseline trains arrive (${JSON.stringify(baseTrains)})`);
    const baseGap = reference.runs.baseline.reward - BEST;
    const baseBest = await kpi(page, "best");
    check(baseBest.value === signedFmt(baseGap) && baseBest.tone === "danger", `runs: the baseline ends ${signedFmt(baseGap)} against the current best (${JSON.stringify(baseBest)})`);
    await pickRun(page, "optimized");
    check(JSON.stringify(await switchRuns(page)) === JSON.stringify([["baseline", "false"], ["optimized", "true"]]) && (await text(page, "#map-run")).startsWith("Optimized"), "runs: Optimized is on screen");
    await page.click("#btn-end");
    const best = reference.runs.optimized.reward;
    const gap = best - BEST;
    check((await kpi(page, "score")).value === fmt(best), `runs: the optimized run ends at ${fmt(best)} (${(await kpi(page, "score")).value})`);
    const optBest = await kpi(page, "best");
    check(optBest.value === signedFmt(gap) && optBest.tone === (gap > 0 ? "success" : "danger"), `runs: the optimized run's gap to the current best is ${signedFmt(gap)} (${JSON.stringify(optBest)})`);
    const optTrains = await kpi(page, "trains");
    check(optTrains.value === String(opt.arrived) && optTrains.unit === `of ${opt.n}` && await stepOnScreen(page) === reference.runs.optimized.steps, `runs: in the optimized run ${opt.arrived} of ${opt.n} trains arrive, by step ${reference.runs.optimized.steps} (${JSON.stringify(optTrains)})`);
    await page.waitForTimeout(600);
    const address = new URL(page.url()).searchParams;
    check(address.get("map") === "frankfurt" && address.get("run") === "optimized" && address.get("step") === String(reference.runs.optimized.steps), `runs: the address remembers the map, the run and the step (?${address})`);
    check(!errors.length, `runs: no console errors (${errors.join(" | ")})`);
    await context.close();
  }

  if (wanted("panel")) {
    const { context, page, errors } = await open({ url: "?map=frankfurt&run=baseline&step=700" });
    await ready(page);
    // The tabs by keyboard (Vici's tabs: the arrow keys move between them).
    await page.focus("#tab-score");
    await page.keyboard.press("ArrowRight");
    const keyed = await page.evaluate(() => [document.activeElement?.id, document.querySelector("#tab-trains").getAttribute("aria-selected"), document.querySelector("#panel-trains")?.hidden]);
    check(keyed[0] === "tab-trains" && keyed[1] === "true" && keyed[2] === false, `panel: the arrow key moves to the Trains tab and shows it (${keyed.join(", ")})`);
    await page.keyboard.press("ArrowLeft");
    check(await page.getAttribute("#tab-score", "aria-selected") === "true", "panel: and back to Score");
    await page.click("#tab-trains");
    check((await page.$$("table.trains tbody tr")).length === 19, "panel: the trains table lists 19 trains");
    await page.click('tr[data-train="11"] .train-pick');
    check(await page.isVisible(".train-detail") && (await text(page, ".train-detail h2")) === "RB FF Of 1", "panel: picking train 11 opens its timetable");
    check((await page.$$(".timetable tbody tr")).length === 4, "panel: the timetable has its origin, two stops and its destination");
    check(await page.getAttribute('#map .train[data-train="11"]', "data-selected") === "true", "panel: the map rings the picked train");
    await page.click(".train-close");
    check(!(await page.isVisible(".train-detail")), "panel: the timetable closes");
    await page.click("#tab-events");
    const items = await page.$$(".events-list .event");
    check(items.length > 10, `panel: events up to the step on screen (${items.length})`);
    const first = await page.$eval(".events-list .event .event-step", (el) => Number(el.textContent.replace(/,/g, "")));
    await page.click(".events-list .event >> nth=3");
    const jumped = await stepOnScreen(page);
    check(jumped <= first && jumped > 0, `panel: an event jumps to its step (${jumped})`);
    await page.click("#tab-method");
    check((await text(page, "#panel-method")).includes("The scores match to the last digit"), "panel: the method explains the check");
    check(!(await text(page, "#panel-method")).includes("hash order") && !refs.frankfurt.runs.optimized.bookings.length, "panel: on Neu-Frankfurt no stop is booked in hash order, and the method says nothing of it");
    await page.click("#tab-score");
    check(!(await page.$$(".kinds .kind-note")).length, "panel: nor does the Score tab");
    await page.click("#tab-method");
    check((await page.$$(".method-symbols > li")).length === 10, "panel: the method explains the map's ten symbols, its grid cells among them");
    await page.click("#tab-score");
    check((await page.$$(".kinds tbody tr")).length === 8, "panel: the breakdown lists eight penalty kinds");
    check(!errors.length, `panel: no console errors (${errors.join(" | ")})`);
    await context.close();
  }

  if (wanted("map")) {
    const at = Math.min(250, reference.runs.optimized.steps);
    const { context, page, errors } = await open({ url: `?map=frankfurt&run=optimized&step=${at}` });
    await ready(page);
    const before = await page.getAttribute(".map-svg", "viewBox");
    await page.click('.map-views button:has-text("Around the Hbf")');
    const after = await page.getAttribute(".map-svg", "viewBox");
    check(before !== after && await page.getAttribute('.map-views button:has-text("Around the Hbf")', "aria-pressed") === "true", "map: the Hbf view zooms in");
    await page.click('.map-views button:has-text("Whole network")');
    check(await page.getAttribute(".map-svg", "viewBox") === before, "map: back to the whole network");
    const legend = await page.evaluate(() => {
      const strip = document.querySelector(".map-legend").getBoundingClientRect();
      const area = document.querySelector(".map-svg").getBoundingClientRect();
      return { items: document.querySelectorAll(".map-legend .legend-item").length, swatches: document.querySelectorAll(".map-legend .legend-swatch").length, gap: strip.top - area.bottom };
    });
    check(legend.items === 7 && legend.swatches === 5, `map: the legend strip names the five train states and two track symbols (${legend.items} items)`);
    check(legend.gap >= 0, `map: the legend strip lies below the drawing, never over it (${legend.gap.toFixed(1)} px apart)`);
    const shown = await page.$$eval("#map .train", (els) => els.filter((e) => e.style.display !== "none").length);
    const traced = onMapInTrace("frankfurt", "optimized", at);
    check(shown === traced, `map: ${traced} trains on the map at step ${at} of the optimized run, as in Python's trace (${shown})`);
    const box = await page.$eval('#map .train:not([style*="none"])', (el) => { const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, id: el.dataset.train }; });
    await page.mouse.click(box.x, box.y);
    check(await page.getAttribute(`#map .train[data-train="${box.id}"]`, "data-selected") === "true" && await page.isVisible(".train-detail"), `map: a click on train ${box.id} picks it`);
    check(!errors.length, `map: no console errors (${errors.join(" | ")})`);
    await context.close();
  }

  if (wanted("grid")) {
    const before = results.length;
    const { context, page, errors } = await open({ url: "?map=frankfurt&run=optimized&step=250" });
    await ready(page);
    const size = () => page.evaluate(() => ({ W: window.dispatchLab.scenario.rail.width, H: window.dispatchLab.scenario.rail.height }));
    const f = await size();
    let g = await gridFacts(page);
    check(g.state === "on" && g.shown && g.pressed === "true" && g.label === "Grid" && g.stored === null, `grid: on opening the grid shows and Grid is pressed (${g.state}, pressed ${g.pressed})`);
    check(g.down === f.W + 1 && g.across === f.H + 1 && g.canvas.join(",") === `0,0,${f.W},${f.H}`, `grid: Neu-Frankfurt's ${f.W} × ${f.H} cells, a line along every cell edge (${g.down} down, ${g.across} across) on a canvas the grid's size (${g.canvas.join(", ")})`);
    check(g.under, "grid: it lies under the network and lets every click through");
    check(g.apart !== null && g.apart < 0.05, `grid: its cells sit on the drawing's cells in the whole network (${g.apart?.toFixed(3)} px apart at most)`);
    await page.click('.map-views button:has-text("Around the Hbf")');
    g = await gridFacts(page);
    check(g.apart !== null && g.apart < 0.05, `grid: and around the Hbf (${g.apart?.toFixed(3)} px)`);
    // Faint in both themes: a small step in lightness from the canvas, about the same in each.
    const light = oklabL(g.line) - oklabL(g.ground);
    await page.click("[data-vc-theme-toggle]");
    g = await gridFacts(page);
    const dark = oklabL(g.line) - oklabL(g.ground);
    const faint = (v) => Math.abs(v) >= 0.03 && Math.abs(v) <= 0.08;
    check(g.theme === "dark" && faint(light) && faint(dark), `grid: its lines stay faint in both themes, a lightness step of ${light.toFixed(3)} from the canvas in the light theme and ${dark.toFixed(3)} in the dark one (OKLab; 0.03 to 0.08 wanted)`);
    await page.click("[data-vc-theme-toggle]");
    // The switch: off and on again, kept while the page is open and never stored (Vici keeps
    // nothing but the theme, the language and the guide's seen mark).
    await page.click(".grid-button");
    g = await gridFacts(page);
    check(g.state === "off" && !g.shown && g.pressed === "false" && g.stored === null, `grid: Grid hides it and is no longer pressed, and nothing is stored (${g.state}, pressed ${g.pressed}, stored ${g.stored})`);
    await page.reload();
    await ready(page);
    g = await gridFacts(page);
    check(g.state === "on" && g.shown && g.pressed === "true", "grid: on the next visit the grid shows again, as nothing was stored");
    await page.click(".grid-button");
    // Köln, from the band: the choice carries over while the page is open, then Köln's own grid.
    await pickMap(page, "koeln");
    await ready(page);
    g = await gridFacts(page);
    check(g.state === "on" && g.shown, "grid: a new page (Köln) starts with the grid on");
    await page.click(".grid-button");
    await page.click(".grid-button");
    g = await gridFacts(page);
    check(g.state === "on" && g.shown && g.pressed === "true" && g.stored === null, `grid: Grid hides and shows it again, and stores nothing (${g.state}, stored ${g.stored})`);
    const k = await size();
    check(g.down === k.W + 1 && g.across === k.H + 1 && g.canvas.join(",") === `0,0,${k.W},${k.H}`, `grid: Köln's ${k.W} × ${k.H} cells, a line along every cell edge (${g.down} down, ${g.across} across)`);
    check(g.apart !== null && g.apart < 0.05, `grid: Köln's cells sit on the drawing's cells in the whole network (${g.apart?.toFixed(3)} px)`);
    await page.click('.map-views button:has-text("Around Stop 14")');
    g = await gridFacts(page);
    check(g.apart !== null && g.apart < 0.05, `grid: and around Stop 14 (${g.apart?.toFixed(3)} px)`);
    // A train in view, on top at its centre, still takes a click with the grid under it.
    await pickRun(page, "baseline");
    await page.evaluate(() => window.dispatchLab.seek(150));
    const train = await page.evaluate(() => {
      for (const el of document.querySelectorAll('#map .train:not([style*="none"])')) {
        const r = el.getBoundingClientRect();
        const [x, y] = [r.x + r.width / 2, r.y + r.height / 2];
        if (document.elementFromPoint(x, y)?.closest("#map .train") === el) return { x, y, id: el.dataset.train };
      }
      return null;
    });
    if (train) await page.mouse.click(train.x, train.y);
    check(train && await page.getAttribute(`#map .train[data-train="${train.id}"]`, "data-selected") === "true", `grid: with the grid on, a click on train ${train?.id} around Stop 14 still picks it`);
    check(!errors.length, `grid: no console errors (${errors.join(" | ")})`);
    await context.close();
    if (results.slice(before).every(([ok]) => ok)) console.log("GRID_OK maps=frankfurt,koeln");
  }

  if (wanted("once")) {
    // Vici's guide: it opens by itself once per tab, closes with Escape, stays closed on a reload in
    // the same tab and reopens from How it works. vici.js acts on some controls by itself, so the theme
    // toggle and the band's stepper must act once per click.
    const { context, page, errors } = await open({ intro: true });
    await ready(page);
    await page.waitForSelector("#guide[open]", { timeout: 5000 });
    await page.keyboard.press("Escape");
    await page.waitForSelector("#guide:not([open])", { state: "attached", timeout: 5000 });
    const seen = await page.evaluate(() => Object.keys(sessionStorage).filter((k) => k.startsWith("vc-guide:")));
    check(seen.length === 1 && seen[0].endsWith("#guide"), `once: closing the guide marks it seen in this tab (${seen.join(", ")})`);
    check(await page.evaluate(() => !localStorage.getItem("dl.guideSeen") && Object.keys(localStorage).every((k) => k === "vc-theme")), "once: nothing else is stored (Vici keeps the theme, the language and the guide's seen mark alone)");
    await page.reload();
    await ready(page);
    await page.waitForTimeout(300);
    check(!(await page.isVisible("#guide")), "once: on a reload in the same tab the guide stays closed");
    await page.click("#btn-about");
    check(await page.isVisible("#guide"), "once: How it works reopens it");
    await page.click("#guide .vc-guide__rail li:nth-child(7) button");
    await page.click('#guide [data-dl-show="planner"]');
    await page.waitForSelector("#guide:not([open])", { state: "attached", timeout: 5000 });
    const lab = await page.evaluate(() => ({ story: window.dispatchLab.state.story, run: window.dispatchLab.state.run, t: window.dispatchLab.state.t, want: window.dispatchLab.steps[3].t }));
    check(lab.story === 3 && lab.run === "optimized" && lab.t === lab.want && (await text(page, "#map-run")).startsWith("Optimized") && await page.getAttribute("#tab-story", "aria-selected") === "true",
      `once: the guide's Show the planner button closes it and opens the planner's step, its story beside it (${JSON.stringify(lab)})`);
    check(await still(page, 1500), "once: and nothing moves on from there");
    const theme0 = await page.getAttribute("html", "data-theme");
    await page.click("[data-vc-theme-toggle]");
    const theme1 = await page.getAttribute("html", "data-theme");
    await page.click("[data-vc-theme-toggle]");
    const theme2 = await page.getAttribute("html", "data-theme");
    check([null, "light"].includes(theme0) && theme1 === "dark" && theme2 === "light", `once: the theme toggle flips once per click (from the system's light theme) (${theme0} → ${theme1} → ${theme2})`);
    await page.click("#stepper li:nth-child(2) button");
    const s1 = await page.evaluate(() => window.dispatchLab.state.story);
    await page.click("#stepper li:nth-child(2) button");
    const s2 = await page.evaluate(() => window.dispatchLab.state.story);
    const current = await page.$$eval("#stepper li", (l) => l.map((x) => x.getAttribute("aria-current") || "").join(","));
    check(s1 === 1 && s2 === 1 && current === ",step,,,,", `once: a step in the band opens that step, and a second click keeps it (${s1}, ${s2}; ${current})`);
    check(!errors.length, `once: no console errors (${errors.join(" | ")})`);
    await context.close();
  }

  if (wanted("guide")) {
    const { context, page, errors } = await open({ intro: true, url: "?map=frankfurt" });
    await ready(page);
    await page.waitForSelector("#guide[open]", { timeout: 5000 });
    check(await page.isVisible("#guide"), "guide: it opens by itself on a first visit");
    const rail = await page.$$eval("#guide .vc-guide__rail .vc-step__button", (bs) => bs.map((b) => b.textContent.trim()));
    check(rail.length === 8, `guide: eight chapters in its rail (${rail.join(" | ")})`);
    const chapter = () => page.$eval("#guide .vc-guide__chapter:not([hidden])", (c) => c.dataset.vcChapter);
    const ids = await page.$$eval("#guide .vc-guide__chapter", (l) => l.map((c) => c.dataset.vcChapter));
    check(ids[0] === "what" && ids[1] === "how" && ids[ids.length - 1] === "present", `guide: what it does first, how it works second, how to present last (${ids.join(", ")})`);
    check(await chapter() === "what" && (await text(page, '#guide [data-vc-chapter="what"] h3')).includes("19 trains"), "guide: it starts with what it does, 19 trains");
    const labels = await page.$$eval('#guide [data-vc-chapter="what"] .station-label', (els) => els.map((e) => e.textContent));
    check(labels.includes("Hbf") && labels.length >= 8, `guide: chapter 1 draws the real network with its stations (${labels.join(", ")})`);
    check(await page.evaluate(() => document.activeElement?.matches("[data-vc-guide-next]")), "guide: the focus starts on Next");
    const kpis = await page.$$eval('#guide [data-vc-chapter="how"] tbody th', (l) => l.map((x) => x.textContent.trim()));
    check(JSON.stringify(kpis) === JSON.stringify(["Score", "Against the best", "Trains arrived", "Stops served"]), `guide: chapter 2 explains every key figure (${kpis.join(", ")})`);
    await page.click("[data-vc-guide-next]");
    check(await chapter() === "how", "guide: Next opens chapter 2");
    await page.click("[data-vc-guide-back]");
    check(await chapter() === "what" && await page.isDisabled("[data-vc-guide-back]"), "guide: Back returns to chapter 1, where Back is off");
    await page.click("#guide .vc-guide__rail li:nth-child(3) button");
    check(await chapter() === "network" && await page.isVisible('#guide [data-vc-chapter="network"] .diagram-pieces'), "guide: the rail opens chapter 3 with the pieces of a railway");
    await page.click("#guide .vc-guide__rail li:nth-child(4) button");
    const rows = await page.$$eval(".dl-guide-timetable tbody tr", (r) => r.length);
    check(await chapter() === "timetable" && rows === 3, `guide: chapter 4 has an example timetable (${rows} rows)`);
    await page.click("#guide .vc-guide__rail li:nth-child(5) button");
    const scenes = await page.$$eval(".dl-guide-scene", (l) => l.map((x) => x.dataset.scene).join(","));
    const commands = await page.$$eval(".dl-guide-commands tbody tr", (l) => l.length);
    check(scenes === "free,taken,deadlock" && commands === 5, `guide: chapter 5 shows the five commands and three scenes (${commands}; ${scenes})`);
    await page.click("#guide .vc-guide__rail li:nth-child(6) button");
    const penalties = await page.$$eval(".dl-guide-penalties tbody tr", (r) => r.length);
    check(penalties === 7 && (await text(page, ".dl-guide-penalties")).includes("936 × speed"), `guide: chapter 6 lists the seven penalties (${penalties})`);
    await page.click("#guide .vc-guide__rail li:nth-child(7) button");
    const bars = await page.$$eval(".dl-guide-results .vc-bars__row", (l) => l.map((x) => [x.dataset.run, x.querySelector(".vc-bars__value").textContent]));
    const want = [["baseline", fmt(reference.runs.baseline.reward)], ["best", "−37,374"], ["optimized", fmt(reference.runs.optimized.reward)]];
    check(JSON.stringify(bars) === JSON.stringify(want), `guide: chapter 7 puts the three results on one scale, the runs with the Python runner's scores (${bars.map((c) => c.join(" ")).join(", ")})`);
    const bestRow = await page.$eval('.dl-guide-results .vc-bars__row[data-run="best"] small', (x) => x.textContent);
    const bestShow = await page.$$('.dl-guide-cards tr[data-run="best"] [data-dl-show]');
    check(bestRow === "From the project brief, not simulated" && !bestShow.length, `guide: the current best says where it comes from and has nothing to show on the map (${bestRow})`);
    await page.click("#guide .vc-guide__rail li:nth-child(8) button");
    const steps = await page.$$eval("#guide .vc-guide__path > li", (l) => l.map((x) => [x.querySelector(".vc-guide__time")?.textContent.trim(), x.querySelector(".vc-guide__say")?.textContent.trim().length]));
    check(steps.length === 6 && steps.every(([t, n]) => t && n > 20), `guide: the last chapter is the presenter's script, six timed steps, each with its sentence (${steps.map((x) => x[0]).join(", ")})`);
    check((await page.getAttribute("[data-vc-guide-next]", "data-vc-last")) === "true", "guide: on the last chapter Next becomes Start");
    await page.click("[data-vc-guide-next]");
    await page.waitForSelector("#guide:not([open])", { state: "attached", timeout: 5000 });
    check((await text(page, "#map-run")).startsWith("Baseline") && await stepOnScreen(page) === 0 && await page.evaluate(() => window.dispatchLab.state.story) === 0 && await still(page, 1500),
      "guide: Start closes the guide on the story's first step, and nothing moves on by itself");
    check(!errors.length, `guide: no console errors (${errors.join(" | ")})`);
    await context.close();
  }

  if (wanted("story")) {
    const { context, page, errors } = await open({ url: "?map=frankfurt&run=baseline&step=0" });
    await ready(page);
    const base = traceFacts("baseline");
    const opt = traceFacts("optimized");
    check(await page.getAttribute("#tab-story", "aria-selected") === "true", "story: the Story tab comes first");
    const kinds = await page.$$eval(".story-moments .moment", (l) => l.map((m) => m.dataset.kind));
    check(kinds.includes("collision") && kinds.includes("gridlock") && kinds[kinds.length - 1] === "end", `story: the baseline's moments run from the first train to the end (${kinds.join(", ")})`);
    await page.click('.moment[data-kind="gridlock"]');
    check(await stepOnScreen(page) === base.gridlockFrom, `story: the gridlock moment jumps to step ${base.gridlockFrom} (${await stepOnScreen(page)})`);
    const line = await text(page, "#map-situation .sit-long");
    check(line.startsWith(`Gridlock since step ${base.gridlockFrom}`) && await page.getAttribute("#map-situation", "data-tone") === "danger", `story: the map says so (${line})`);
    check(await page.getAttribute('.moment[data-kind="gridlock"]', "data-state") === "current", "story: the moment on screen is marked");
    await page.evaluate((s) => window.dispatchLab.seek(s), base.gridlockFrom - 30);
    check(!(await text(page, "#map-situation .sit-long")).startsWith("Gridlock"), "story: before the gridlock, the map does not say gridlock");
    await page.click(".story-next");
    check((await text(page, "#map-run")).startsWith("Optimized"), "story: the next button moves on to the optimized run");
    // The optimized run's longest wait at an entry: a moment of its own from 100 steps on, and the
    // map's situation line while the train still waits.
    const w = opt.longestWait;
    if (w.wait >= 100) {
      const wait = await text(page, '.moment[data-kind="wait"]');
      check(wait.includes(`waits ${w.wait} steps at its entry`), `story: the optimized run's longest wait, ${w.wait} steps (${wait.slice(0, 90)})`);
    } else check(!(await page.$('.moment[data-kind="wait"]')), `story: no train of the optimized run waits 100 steps at its entry (${w.wait} at most), and no moment says so`);
    if (w.wait >= 1) {
      const waiting = (opt.entered[w.train] ?? opt.steps + 1) - 1;
      await page.evaluate((s) => window.dispatchLab.seek(s), waiting);
      check(/trains? waits? at (its|their) entry$/.test(await text(page, "#map-situation .sit-long")), `story: at step ${waiting} the map says trains wait at their entry (${await text(page, "#map-situation .sit-long")})`);
    }
    const entered = await page.$eval('.moment[data-kind="enter"]', (b) => b.textContent);
    await page.click('.moment[data-kind="enter"]');
    const ringed = await page.$$eval('#map .train[data-selected="true"]', (l) => l.map((g) => g.dataset.train));
    check(await page.getAttribute("#tab-story", "aria-selected") === "true" && ringed.length === 1 && await stepOnScreen(page) === Number(entered.match(/Step ([\d,]+)/)[1].replace(/,/g, "")),
      `story: a moment with a train jumps to its step and rings the train on the map, and the story stays (train ${ringed.join(", ")})`);
    if (opt.arrived === opt.n) {
      await page.click('.moment[data-kind="all-arrived"]');
      check(await text(page, "#map-situation .sit-long") === `All ${opt.n} trains have arrived` && await page.getAttribute("#map-situation", "data-tone") === "success", "story: in the optimized run the map says when all trains have arrived");
    }
    check(await text(page, ".story-next") === "Compare all three scores", `story: the last run's story leads on to the scores (${await text(page, ".story-next")})`);
    await page.click(".story-next");
    check(await page.getAttribute("#tab-score", "aria-selected") === "true", "story: after the optimized run, the next button compares all three scores");
    check(!errors.length, `story: no console errors (${errors.join(" | ")})`);
    await context.close();
  }

  if (wanted("glide")) {
    // The baseline, whose S-Bahn 17 runs at half a cell per step without halting for a long
    // stretch early on. On a straight part of it the train must move an eighth of a cell every
    // quarter step, and while the map glides to a step it must move in every frame.
    const { context, page, errors } = await open({ url: "?map=frankfurt&run=baseline" });
    await ready(page);
    const sb = await page.evaluate(() => {
      const at = (i) => { const m = document.querySelector(`#map .train[data-train="${i}"]`).getAttribute("transform").match(/translate\(([-\d.]+) ([-\d.]+)\)/); return [Number(m[1]), Number(m[2])]; };
      const lab = window.dispatchLab;
      const run = lab.runs.get("baseline");
      const { n, pos, state, speed } = run.frames;
      const W = lab.scenario.rail.width;
      // train 17 moving at half a cell per step, on the map since the step before
      const half = (u) => u >= 1 && u <= run.steps && pos[u * n + 17] >= 0 && pos[(u - 1) * n + 17] >= 0 && state[u * n + 17] === 3 && speed[u * n + 17] === 0.5;
      // the first step from which it runs so from two steps before to sixteen after, its cells over
      // the next four steps in one row or one column
      let from = -1;
      for (let t = 3; t + 16 <= run.steps && from < 0; t += 1) {
        if (!Array.from({ length: 19 }, (_, k) => t - 2 + k).every(half)) continue;
        const cells = [0, 1, 2, 3, 4].map((k) => pos[(t + k) * n + 17]);
        if (cells.every((c) => Math.floor(c / W) === Math.floor(cells[0] / W)) || cells.every((c) => c % W === cells[0] % W)) from = t;
      }
      const pts = [];
      for (let k = 0; k <= 16; k += 1) { lab.seek(from + k / 4); pts.push(at(17)); }
      return { from, moves: pts.slice(1).map((p, k) => Math.hypot(p[0] - pts[k][0], p[1] - pts[k][1])) };
    });
    check(sb.from > 0 && sb.moves.length === 16 && sb.moves.every((d) => Math.abs(d - 0.125) < 0.002), `glide: S-Bahn 17 moves an eighth of a cell every quarter step from step ${sb.from} on (${sb.moves.map((d) => d.toFixed(3)).join(" ")})`);
    // Next glides the map from the moment on screen to the next step's, within a few seconds, and
    // stops there (js/main.js, glideTo): no Play any more. Gliding over S-Bahn 17's half-speed stretch,
    // the train must move in every frame in which time advances (drawn from cell to cell it would
    // hold still every other step), and the glide must end on the step's moment and stay there.
    const glided = await page.evaluate((from) => new Promise((resolve) => {
      const at = (i) => { const m = document.querySelector(`#map .train[data-train="${i}"]`).getAttribute("transform").match(/translate\(([-\d.]+) ([-\d.]+)\)/); return [Number(m[1]), Number(m[2])]; };
      const lab = window.dispatchLab;
      lab.openStep(0, { instant: true });
      lab.seek(from - 2);
      document.querySelector("#btn-next").click();
      const seen = [];
      const until = performance.now() + 6000;
      const tick = () => {
        seen.push({ t: lab.state.t, p: at(17), gliding: lab.state.gliding });
        if (lab.state.gliding && performance.now() < until) requestAnimationFrame(tick);
        else resolve({ seen, end: lab.state.t, want: lab.steps[1].t, story: lab.state.story });
      };
      requestAnimationFrame(tick);
    }), sb.from);
    let advanced = 0;
    let held = 0;
    for (let k = 1; k < glided.seen.length; k += 1) {
      const [a, b] = [glided.seen[k - 1], glided.seen[k]];
      if (b.t <= a.t || a.t < sb.from || b.t > sb.from + 16) continue;
      advanced += 1;
      if (b.p[0] === a.p[0] && b.p[1] === a.p[1]) held += 1;
    }
    check(sb.from + 16 < glided.want && advanced >= 6 && held === 0, `glide: gliding to the next step, S-Bahn 17 moves in every one of ${advanced} frames over its half-speed stretch (${held} held still)`);
    const frames = glided.seen.length;
    check(glided.story === 1 && glided.end === glided.want && frames < 6000 / 16 * 1.2, `glide: the glide ends on the step's moment, step ${glided.want}, within the few seconds it may take (${frames} frames)`);
    check(await still(page, 1500), "glide: and holds still there");
    // The optimized run: a train standing for three steps stays at the centre of its cell throughout.
    const standing = await page.evaluate(() => {
      const at = (i) => { const m = document.querySelector(`#map .train[data-train="${i}"]`).getAttribute("transform").match(/translate\(([-\d.]+) ([-\d.]+)\)/); return [Number(m[1]), Number(m[2])]; };
      const lab = window.dispatchLab;
      lab.setRun("optimized");
      const run = lab.runs.get("optimized");
      const { n, pos, state } = run.frames;
      const W = lab.scenario.rail.width;
      for (let t = 1; t + 2 <= run.steps; t += 1) {
        for (let i = 0; i < n; i += 1) {
          if (![0, 1, 2].every((k) => pos[(t + k) * n + i] >= 0 && state[(t + k) * n + i] === 4)) continue;
          const c = pos[t * n + i];
          const centre = [c % W + 0.5, Math.floor(c / W) + 0.5];
          const pts = [];
          for (let k = 0; k <= 8; k += 1) { lab.seek(t + k / 4); pts.push(at(i)); }
          return { train: i, step: t, centre, pts };
        }
      }
      return null;
    });
    check(standing && standing.pts.every((p) => Math.abs(p[0] - standing.centre[0]) < 1e-6 && Math.abs(p[1] - standing.centre[1]) < 1e-6), `glide: train ${standing?.train}, standing from step ${standing?.step} for three steps, stays at the centre of its cell (${standing?.centre.join(", ")}) throughout`);
    check(!errors.length, `glide: no console errors (${errors.join(" | ")})`);
    await context.close();
  }

  if (wanted("motion")) {
    // With reduced motion nothing glides: Next shows the next step's moment at once, and the trains
    // sit at the centres of their cells.
    const { context, page, errors } = await open({ url: "?map=frankfurt", reducedMotion: "reduce" });
    await ready(page);
    await page.click("#btn-next");
    const lab = await page.evaluate(() => ({ t: window.dispatchLab.state.t, want: window.dispatchLab.steps[1].t, gliding: window.dispatchLab.state.gliding, story: window.dispatchLab.state.story }));
    check(lab.story === 1 && lab.t === lab.want && !lab.gliding, `motion: with reduced motion Next shows step ${lab.want} at once (${JSON.stringify(lab)})`);
    let fractional = false;
    for (const id of ["#btn-step-back", "#btn-step-back", "#btn-step-on"]) {
      await page.click(id);
      const xs = await page.$$eval("#map .train", (els) => els.filter((e) => e.style.display !== "none").map((e) => e.getAttribute("transform")));
      for (const tr of xs) {
        const m = tr.match(/translate\(([-\d.]+) ([-\d.]+)\)/);
        if (m && (Math.abs((Number(m[1]) - 0.5) % 1) > 0.001 || Math.abs((Number(m[2]) - 0.5) % 1) > 0.001)) fractional = true;
      }
    }
    check(!fractional, "motion: with reduced motion the trains jump from cell to cell");
    check(!errors.length, `motion: no console errors (${errors.join(" | ")})`);
    await context.close();
  }

  if (wanted("failure")) {
    // On the default page, Köln's.
    server.blockLocal.add("/data/koeln/reference.json");
    const { context, page } = await open();
    await page.waitForSelector('#boot[data-state="failed"]', { timeout: 20000 });
    const detail = await text(page, "#boot-detail");
    check(/data\/koeln\/reference\.json: HTTP 404/.test(detail) && await page.isVisible(".dl-boot-help"), `failure: a missing data file ends on the boot screen with the reason (${detail})`);
    server.blockLocal.delete("/data/koeln/reference.json");
    await context.close();
    // A Python score the engine does not reproduce: the page says so instead of claiming a match.
    const wrong = await open();
    const altered = JSON.parse(JSON.stringify(refs.koeln));
    altered.runs.baseline.reward += 1;
    await wrong.context.route(/\/data\/koeln\/reference\.json$/, (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(altered) }));
    await wrong.page.reload();
    await ready(wrong.page);
    await wrong.page.click("#tab-score");
    const banner = await wrong.page.isVisible(".dl-banner");
    const bannerText = banner ? await text(wrong.page, ".dl-banner") : "";
    const source = await text(wrong.page, "#exhibit-source");
    const notes = await wrong.page.$$eval(".compare-note.verified", (els) => els.map((e) => e.closest(".compare-row")?.dataset.run));
    check(banner && /differs from the Python runner/.test(bannerText), `failure: a score that differs from the Python runner's raises a banner (${bannerText.slice(0, 60)})`);
    check(/a score differs from the Python runner/.test(source), `failure: the exhibit's source line says a score differs (${source})`);
    check(JSON.stringify(notes) === JSON.stringify(["optimized"]), `failure: the baseline then loses "same score as the Python runner", and the optimized run keeps it (${notes.join(", ")})`);
    await wrong.context.close();
  }
  if (wanted("maps")) {
    const kRef = refs.koeln;
    const before = results.length;
    // Köln is the default: the page without ?map= opens it.
    const { context, page, errors, external } = await open();
    await ready(page);
    const buttons = await page.$$eval("#map-switch label", (ls) => ls.map((l) => [l.querySelector("input").value, l.textContent.trim(), String(l.querySelector("input").checked)]));
    check(JSON.stringify(buttons) === JSON.stringify([["koeln", "Köln", "true"], ["frankfurt", "Neu-Frankfurt", "false"]]), `maps: without ?map= the band offers Köln and Neu-Frankfurt, Köln on screen (${JSON.stringify(buttons)})`);
    const k = await page.evaluate(() => ({ map: window.dispatchLab.map, runs: Object.fromEntries([...window.dispatchLab.runs].map(([id, r]) => [id, { score: r.score, steps: r.steps }])) }));
    check(k.map === "koeln" && JSON.stringify(Object.keys(k.runs)) === JSON.stringify(["baseline", "optimized"]), `maps: the default page is Köln's, with its two runs, the baseline and the optimized run (${k.map}: ${Object.keys(k.runs).join(", ")})`);
    await page.waitForTimeout(600);
    const first = new URL(page.url());
    check(first.searchParams.get("map") === "koeln" && first.searchParams.get("run") === "baseline" && first.searchParams.get("step") === "0" && first.searchParams.get("story") === "1", `maps: the address names the default map too, with the story's step, its run and its moment (${first.search})`);
    for (const id of ["baseline", "optimized"]) {
      check(k.runs[id].score === kRef.runs[id].reward && k.runs[id].steps === kRef.runs[id].steps, `maps: Köln's ${id} scores ${k.runs[id].score} in ${k.runs[id].steps} steps in the browser; the Python runner ${kRef.runs[id].reward} in ${kRef.runs[id].steps}`);
      await pickRun(page, id);
      const shown = (await kpi(page, "score")).sub;
      check(shown === `at step 0; final ${fmt(kRef.runs[id].reward)}`, `maps: picked, Köln's ${id} shows its final score in the key figures (${shown})`);
    }
    check((await text(page, "#claim")).startsWith("36 trains must serve") && (await text(page, "#claim")).includes("on Köln's rail network"), `maps: the claim names Köln and its 36 trains (${await text(page, "#claim")})`);
    const kGap = kRef.runs.optimized.reward - BEST;
    const kBest = await kpi(page, "best");
    check(kBest.label === "Against the best" && kBest.value === signedFmt(kGap), `maps: Köln's key figure measures the run against the current best, −37,374, as Neu-Frankfurt's does (${kBest.value})`);
    await page.click("#tab-score");
    const rows = await page.$$eval(".compare-row", (l) => l.map((r) => r.dataset.run));
    check(JSON.stringify(rows) === JSON.stringify(["baseline", "leaderboard", "optimized"]) && await text(page, '.compare-row[data-run="leaderboard"] .compare-value') === "−37,374", `maps: Köln's scores compared with the current best (${rows.join(", ")})`);
    check((await page.$$(".compare-note.verified")).length === 2, "maps: both Köln runs carry 'same score as the Python runner'");
    const before0 = await page.getAttribute(".map-svg", "viewBox");
    await page.click('.map-views button:has-text("Around Stop 14")');
    check(await page.getAttribute(".map-svg", "viewBox") !== before0, "maps: Köln's middle view zooms in around Stop 14");
    await page.click('.map-views button:has-text("Whole network")');
    const labels = await page.$$eval(".map-labels .station-label", (l) => l.map((x) => x.textContent));
    check(["Essen", "Frankfurt"].every((n) => labels.includes(n)), `maps: Köln's map names its stations (${labels.join(", ")})`);
    await page.click("#tab-method");
    const method = await text(page, "#panel-method");
    check(method.includes("data/maps/kk_36agents.json"), "maps: the method names Köln's file");
    check(method.includes("The leaderboard's −37,374 is a figure from the project brief, not simulated here: the page shows it on both maps as the target to beat."), "maps: the method says where the current best comes from");
    // The stops of Köln's optimized run booked in Python's hash order (data/koeln/reference.json): the
    // method says how many; the scores the run can have, exactly the engine's when every group of
    // stops one interpreter books alike is booked at one of its platforms (tests/engine.mjs,
    // scoresParity), and no other; how far apart they are; the seed the page shows; and the early
    // departures that booking counts (from the Python trace's terms).
    const hashed = kRef.runs.optimized.bookings;
    const kMap = JSON.parse(readFileSync(path.join(APP_ROOT, mapPath("koeln")), "utf8"));
    const kTerms = readJson(fixturePath("koeln", "trace_optimized.json")).terms;
    const kRules = readJson(fixturePath("koeln", "rules.json"));
    const isHashed = (agent, stop) => hashed.some((b) => b.agent === agent && b.stop === stop);
    const possible = scoresParity("optimized", { map: "koeln" });
    const hashPara = await text(page, "#panel-method .method-hash");
    const stated = [...new Set((hashPara.match(/−\d{1,3}(?:,\d{3})*(?:\.\d+)?/g) || []).map((x) => -Number(x.slice(1).replace(/,/g, ""))))].sort((x, y) => x - y);
    const spread = possible.ok ? possible.scores[possible.scores.length - 1] - possible.scores[0] : NaN;
    const spreadText = { 0.25: "a quarter of a point", 0.5: "half a point", 0.75: "three quarters of a point", 1: "one point" }[spread];
    const exact = (v) => `${v < 0 ? "−" : ""}${new Intl.NumberFormat("en-GB", { maximumFractionDigits: 2 }).format(Math.abs(v))}`;
    check(hashed.length > 0 && hashPara.startsWith(`${["No", "One", "Two", "Three", "Four", "Five", "Six"][hashed.length]} stops of the optimized run are booked in Python's hash order`),
      `maps: the method says that ${hashed.length} stops of Köln's optimized run are booked in hash order`);
    check(possible.ok && stated.join(" ") === possible.scores.join(" "),
      `maps: the scores the method says the optimized run can have are exactly the engine's, each group of stops booked alike (${stated.join(", ")}; engine ${possible.ok ? possible.scores.join(", ") : possible.message})`);
    check(!!spreadText && hashPara.includes(`So the hash seed moves the score by ${spreadText}.`), `maps: the method says the hash seed moves the score by ${spreadText || spread}`);
    check(hashPara.includes(`PYTHONHASHSEED=${kRef.hash_seed} (${exact(kRef.runs.optimized.reward)})`) && !hashPara.includes("whatever the seed"), `maps: the method shows the run as scored under PYTHONHASHSEED=${kRef.hash_seed}, and gives no loose range`);
    // the early departures booked at hashed stops: the trains, the call, the points
    const earlyTerms = kTerms.filter((x) => x[2] === "stop_early" && x[3] !== 0 && isHashed(x[1], x[4]));
    const nameOf = (i) => kMap.schedules[i].name.replace(/_/g, " ");
    const callOf = (i, k) => { const st = kMap.schedules[i].stops; return st.slice(0, k + 1).filter((x) => x.stationId === st[k].stationId).length; };
    const ORD = ["", "first", "second", "third"];
    const earlyNames = earlyTerms.map((x) => nameOf(x[1]));
    const earlyText = `Booked there, ${earlyNames.length > 1 ? `${earlyNames.slice(0, -1).join(", ")} and ${earlyNames[earlyNames.length - 1]}` : earlyNames[0]} count as having left their ${ORD[callOf(earlyTerms[0][1], earlyTerms[0][4])]} calls early, ${exact(-earlyTerms.reduce((t, x) => t + x[3], 0))} points between them: the times counted are those of the halt for the first call, although they stopped for the ${ORD[callOf(earlyTerms[0][1], earlyTerms[0][4])]} calls on platforms of their own and did not leave them early.`;
    check(earlyTerms.length === 2 && hashPara.includes(earlyText), `maps: the method says which early departures that booking counts and that the trains did not leave early ("${earlyText}")`);
    // The Score tab and the Story tab: the penalty kinds with terms of such stops carry a note.
    const noteKinds = [...new Set(kTerms.filter((x) => (x[3] !== 0 || x[2] === "stop_missed" || x[2] === "stop_passed") && x[4] !== null && isHashed(x[1], x[4])).map((x) => x[2]))];
    const labelOf = { stop_early: "Early departures", stop_late: "Late at stops", target_late: "Late at the destination" };
    // the note: both early departures are second calls booked at the first call's platform
    const hashNoteText = `Both: ${ORD[callOf(earlyTerms[0][1], earlyTerms[0][4])]} calls booked at the first call's platform (Python's hash order, see Method).`;
    await page.click("#tab-score");
    const kindNotes = await page.$$eval(".kinds tbody tr", (rows) => rows.filter((r) => r.querySelector(".kind-note")).map((r) => [r.querySelector(".kind-label").textContent, r.querySelector(".kind-note").textContent]));
    check(JSON.stringify(kindNotes.map((x) => x[0])) === JSON.stringify(noteKinds.map((k) => labelOf[k] || k)) && kindNotes.every((x) => x[1] === hashNoteText),
      `maps: in the Score tab, the penalty kinds with terms of stops booked in hash order carry a note (${kindNotes.map((x) => `${x[0]}: ${x[1]}`).join(" | ")})`);
    await page.click("#tab-story");
    const storyNotes = await page.$$eval(".story-why-note", (l) => l.map((x) => x.textContent));
    check(storyNotes.length === noteKinds.length && storyNotes.every((x) => x === hashNoteText), `maps: the Story tab's penalties carry the same note (${storyNotes.join(" | ")})`);
    // A train with such a stop: its timetable marks the stop, and says what it counts.
    await page.click("#tab-trains");
    await page.click(`tr[data-train="${hashed[0].agent}"] .train-pick`);
    const notes = await page.$$eval(".timetable tbody tr", (rows) => rows.map((r, k) => (r.querySelector(".stop-note") ? k : null)).filter((k) => k !== null));
    check(JSON.stringify(notes) === JSON.stringify(hashed.filter((b) => b.agent === hashed[0].agent).map((b) => b.stop)), `maps: train ${hashed[0].agent}'s timetable marks its stops booked in hash order (rows ${notes.join(", ")})`);
    await page.click(".train-close");
    // at the end of the run, a train whose booking counts an early departure: its timetable says what
    // is counted, and where
    const e0 = earlyTerms[0];
    await page.click("#btn-end");
    await page.click(`tr[data-train="${e0[1]}"] .train-pick`);
    const row = await page.$eval(`.timetable tbody tr:nth-child(${e0[4] + 1})`, (r) => [r.querySelector(".stop-mark")?.textContent, r.querySelector(".stop-note")?.textContent]);
    const leftEarly = -e0[3] / kRules.balanced.intermediate_early_departure_penalty_factor;
    check(row[0] === `Counted as left ${leftEarly} early` && row[1] === "booked at the first call's platform, with its times (Python's hash order, see Method)",
      `maps: ${nameOf(e0[1])}'s timetable says the stop counts as left ${leftEarly} early, booked at the first call's platform (${row.join(" · ")})`);
    await page.click(".train-close");
    await page.click("#btn-start");
    // The guide on Köln: Köln's figures, its two runs and the current best, and its button shows
    // the baseline's jam on the map.
    await page.click("#btn-about");
    await page.waitForSelector("#guide[open]");
    const kTitle = await text(page, '#guide [data-vc-chapter="what"] h3');
    check(kTitle.includes("36 trains"), `maps: the guide on Köln starts with its 36 trains (${kTitle})`);
    await page.click("#guide .vc-guide__rail li:nth-child(7) button");
    const cards = await page.$$eval(".dl-guide-results .vc-bars__row", (l) => l.map((x) => [x.dataset.run, x.querySelector(".vc-bars__value").textContent]));
    check(JSON.stringify(cards) === JSON.stringify([["baseline", fmt(kRef.runs.baseline.reward)], ["best", "−37,374"], ["optimized", fmt(kRef.runs.optimized.reward)]]), `maps: the guide's results on Köln are its two runs with the Python runner's scores and the current best (${cards.map((c) => c.join(" ")).join(", ")})`);
    await page.click('#guide [data-dl-show="jam"]');
    await page.waitForSelector("#guide:not([open])", { state: "attached", timeout: 5000 });
    const jamAt = await page.evaluate(() => window.dispatchLab.steps[1].t);
    check((await text(page, "#map-run")).startsWith("Baseline") && await stepOnScreen(page) === jamAt && await still(page, 1000), `maps: Show it on the map opens Köln's baseline where it jams, step ${jamAt}, and holds it there`);
    // Köln's story: a train done the moment it enters, then the gridlock.
    const kb = traceFacts("baseline", null, "koeln");
    await page.click('.moment[data-kind="at-target"]');
    check(await stepOnScreen(page) === Math.min(...kb.atTarget.map((i) => kb.arrival[i])), `maps: the story's "Done before it moves" jumps to step ${await stepOnScreen(page)}`);
    await page.click('.moment[data-kind="gridlock"]');
    check(await text(page, "#map-situation .sit-long") === `Gridlock since step ${kb.gridlockFrom}: ${kb.stuck} trains stuck for good`, `maps: on Köln the map says when it jams (${await text(page, "#map-situation .sit-long")})`);
    check(!errors.length, `maps: no console errors on Köln (${errors.join(" | ")})`);
    check(!external.length, `maps: no request left the site (${external.join(", ")})`);
    // Neu-Frankfurt from the band: its own page, named in the address, on the same step of the story.
    await page.click("#stepper li:nth-child(3) button");
    await pickMap(page, "frankfurt");
    await ready(page);
    const there = new URL(page.url());
    check(there.searchParams.get("map") === "frankfurt" && there.searchParams.get("story") === "3" && await page.evaluate(() => window.dispatchLab.map) === "frankfurt" && await page.evaluate(() => window.dispatchLab.state.story) === 2 && (await text(page, "#map-run")).startsWith("Baseline"), `maps: Neu-Frankfurt from the band (?map=frankfurt), on the same step of the story (${there.search})`);
    check(await page.$eval('#map-switch input[value="frankfurt"]', (i) => i.checked) && (await text(page, "#claim")).includes("74,022.6 points"), `maps: the band marks Neu-Frankfurt and the claim gives its baseline's score (${await text(page, "#claim")})`);
    // And back to Köln: named in the address as well.
    await pickMap(page, "koeln");
    await ready(page);
    const back = new URL(page.url());
    check(back.searchParams.get("map") === "koeln" && back.searchParams.get("story") === "3" && await page.evaluate(() => window.dispatchLab.map) === "koeln", `maps: back to Köln from the band (?map=koeln), on the same step (${back.search})`);
    await context.close();
    // Links: a map, a run and a step, on either map (?map=koeln as shared before Köln became the
    // default); a link without a map; a run the map does not have; an unknown map.
    const links = [
      ["?map=koeln&run=baseline&step=400", "koeln", "Baseline", 400, "a link from before Köln became the default opens Köln's baseline at step 400"],
      ["?map=frankfurt&run=baseline&step=600", "frankfurt", "Baseline", 600, "a link opens Neu-Frankfurt's baseline at step 600"],
      ["?run=baseline&step=300", "koeln", "Baseline", 300, "a link without a map opens the default one, Köln, at the run and step it names"],
      ["?map=frankfurt&run=leaderboard", "frankfurt", "Baseline", 0, "a run the map does not have (the leaderboard's figure is not one) opens the story's first step instead"],
      ["?map=atlantis", "koeln", "Baseline", 0, "an unknown map opens the default one, Köln, on the story's first step"],
      ["?map=frankfurt&story=4", "frankfurt", "Optimized", -1, "a link to a step of the story opens it, the planner's on Neu-Frankfurt"]
    ];
    for (const [url, map, run, step, what] of links) {
      const l = await open({ url });
      await ready(l.page);
      const got = { map: await l.page.evaluate(() => window.dispatchLab.map), run: await text(l.page, "#map-run"), step: await stepOnScreen(l.page) };
      const wantStep = step >= 0 ? step : await l.page.evaluate(() => window.dispatchLab.steps[window.dispatchLab.state.story].t);
      check(got.map === map && got.run.startsWith(run) && got.step === wantStep, `maps: ${what} (${url}: ${got.map}, ${got.run.split(":")[0]}, step ${got.step})`);
      if (map !== new URLSearchParams(url).get("map")) {
        await l.page.waitForTimeout(600);
        const named = new URL(l.page.url()).searchParams.get("map");
        check(named === map, `maps: the address then names the map on screen (${url} → map=${named})`);
      }
      await l.context.close();
    }
    if (results.slice(before).every(([ok]) => ok)) console.log("MAPS_SWITCH_OK");
  }
  if (wanted("malfunctions")) {
    const before = results.length;
    const median = (xs) => { const v = [...xs].sort((a, b) => a - b); const m = v.length >> 1; return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; };
    for (const id of ["koeln", "frankfurt"]) {
      const ref = refs[id];
      const mal = readJson(`data/${id}/malfunctions.json`);
      const test = readJson(`data/${id}/malfunction_test.json`);
      const { context, page, errors, external } = await open({ url: `?map=${id}&run=optimized&step=200` });
      await ready(page);
      check(!(await page.$eval("#switch-malfunctions", (i) => i.checked)) && await page.evaluate(() => window.dispatchLab.malfunctions) === false
        && (await text(page, 'label:has(#switch-malfunctions)')) === "Malfunctions" && !new URL(page.url()).searchParams.has("malfunctions"),
        `malfunctions: ${id} opens with them off, the switch beside the runs off`);
      check(await page.$$eval(".legend-item", (l) => l.every((x) => x.textContent !== "Broken down")) && await page.$$eval('#map .train[data-tone="broken"]', (l) => l.length) === 0, `malfunctions: ${id} without them: no broken-down train, none in the legend`);
      // On: the same map, run and step, with malfunctions in the address.
      await flipMalfunctions(page);
      await ready(page);
      const on = new URL(page.url()).searchParams;
      check(on.get("map") === id && on.get("malfunctions") === "on" && on.get("run") === "optimized" && await stepOnScreen(page) === 200,
        `malfunctions: ${id}: the switch loads the page with malfunctions on at the same run and step (${new URL(page.url()).search})`);
      check(await page.$eval("#switch-malfunctions", (i) => i.checked) && await page.evaluate(() => [window.dispatchLab.malfunctions, window.dispatchLab.malfunctionSeed].join()) === `true,${mal.seed}`,
        `malfunctions: ${id}: the switch is on, seed ${mal.seed}`);
      const scores = await page.evaluate(() => Object.fromEntries([...window.dispatchLab.runs].map(([k, r]) => [k, [r.score, r.steps]])));
      check(Object.entries(ref.malfunctions.runs).every(([k, r]) => scores[k][0] === r.reward && scores[k][1] === r.steps),
        `malfunctions: ${id}: both runs score exactly what the Python runner scored with malfunctions (${Object.entries(scores).map(([k, v]) => `${k} ${v[0]} in ${v[1]} steps`).join(", ")})`);
      const runScores = [];
      for (const k of ["baseline", "optimized"]) { await pickRun(page, k); runScores.push((await kpi(page, "score")).sub); }
      check(JSON.stringify(runScores) === JSON.stringify(["baseline", "optimized"].map((k) => `at step 200; final ${fmt(ref.malfunctions.runs[k].reward)}`)), `malfunctions: ${id}: the key figures show those scores (${runScores.join(", ")})`);
      await page.click("#tab-score");
      const verified = await page.$$eval(".compare-note.verified", (l) => l.length);
      check(verified === 2, `malfunctions: ${id}: both runs carry "same score as the Python runner" (${verified})`);
      // The comparison says the runs ran with malfunctions, and the leaderboard's figure without.
      const sub = await text(page, ".compare .vc-chart__subtitle");
      const bestNote = await text(page, '.compare-row[data-run="leaderboard"] .compare-note');
      check(sub.includes(`, the runs with malfunctions (seed ${mal.seed});`) && bestNote.endsWith("; without malfunctions"),
        `malfunctions: ${id}: the comparison says the runs ran with malfunctions and the current best without (${sub} / ${bestNote})`);
      check(await page.$$eval(".legend-item", (l) => l.some((x) => x.textContent === "Broken down")), `malfunctions: ${id}: the legend names the broken-down trains`);
      // The trains Python has broken down on the network at a step: exactly the ones drawn hatched.
      const fx = readJson(fixturePath(id, "trace_optimized_malfunctions.json"));
      const t = fx.trace.findIndex((row, j) => j >= 100 && row.state.filter((st, i) => st === 5 && row.pos[i]).length >= 2) + 1;
      const pyBroken = fx.trace[t - 1].state.map((st, i) => (st === 5 && fx.trace[t - 1].pos[i] ? i : null)).filter((i) => i !== null);
      await page.evaluate((s) => window.dispatchLab.seek(s), t);
      const drawn = await page.$$eval('#map .train[data-tone="broken"]', (l) => l.filter((g) => g.style.display !== "none").map((g) => Number(g.dataset.train)).sort((a, b) => a - b));
      check(JSON.stringify(drawn) === JSON.stringify(pyBroken), `malfunctions: ${id}: at step ${t} the map draws hatched exactly the trains Python has broken down on the network (${drawn.join(", ")}; Python ${pyBroken.join(", ")})`);
      const fill = await page.$eval(`#map .train[data-train="${pyBroken[0]}"] .train-body`, (el) => getComputedStyle(el).fill);
      check(/url\(.*dl-hatch/.test(fill), `malfunctions: ${id}: a broken-down train is filled with the hatch (${fill})`);
      check(await text(page, "#map-situation .sit-long") === `${pyBroken.length} trains broken down on the network`, `malfunctions: ${id}: the map's line counts them (${await text(page, "#map-situation .sit-long")})`);
      const title = await page.$eval(`#map .train[data-train="${pyBroken[0]}"] title`, (el) => el.textContent);
      check(/: Broken down, /.test(title), `malfunctions: ${id}: a broken-down train's title says so (${title})`);
      // The story: the first breakdown on the network, there to see on the map, and the run's score
      // without malfunctions.
      const py = traceFacts("optimized", null, id, "malfunctions");
      const fb = py.firstBreakdownOnMap;
      await page.click("#tab-story");
      await page.click('.moment[data-kind="breakdown"]');
      await page.waitForTimeout(150);
      const picked = await page.$eval(`#map .train[data-train="${fb.train}"]`, (g) => [g.style.display !== "none", g.dataset.tone, g.dataset.selected]);
      check(await stepOnScreen(page) === fb.step && JSON.stringify(picked) === JSON.stringify([true, "broken", "true"]),
        `malfunctions: ${id}: the story's first breakdown on the network jumps to step ${fb.step} and picks train ${fb.train}, drawn broken down (step ${await stepOnScreen(page)}; drawn, tone, picked: ${picked.join(", ")})`);
      const normal = await text(page, ".story-normal");
      check(normal.startsWith(`Without malfunctions the optimized run scores ${fmt(ref.runs.optimized.reward)}`), `malfunctions: ${id}: the story gives the run's score without malfunctions (${normal.slice(0, 80)}…)`);
      const facts = await page.$$eval(".story-facts li", (l) => l.map((x) => x.textContent));
      check(facts.some((x) => x === `${py.breakdowns.toLocaleString("en-US")}breakdowns`), `malfunctions: ${id}: the story counts ${py.breakdowns} breakdowns, as Python's trace has them (${facts.join(" | ")})`);
      // The events: the first breakdown, as Python's trace has it.
      await page.evaluate((s) => window.dispatchLab.seek(s), py.firstBreakdown.step);
      await page.click("#tab-events");
      const ev = await page.$$eval(".event-row", (l) => l.map((x) => [x.dataset.tone, x.querySelector(".event-step").textContent, x.querySelector(".train-badge").textContent, x.querySelector(".event-text").textContent]));
      check(ev.some((e) => e[0] === "broken" && Number(e[1]) === py.firstBreakdown.step && Number(e[2]) === py.firstBreakdown.train && e[3].includes(`for ${py.firstBreakdown.steps} steps`)),
        `malfunctions: ${id}: the events list the first breakdown, train ${py.firstBreakdown.train} for ${py.firstBreakdown.steps} steps`);
      // The Method tab: the seed, the draws, and the test over many seeds.
      await page.click("#tab-method");
      const method = await text(page, "#panel-method");
      check(method.includes(`seed it with ${mal.seed} (env._seed(${mal.seed}) before the episode)`) && method.includes(`replays the ${mal.draws.length.toLocaleString("en-US")} breakdowns the generator draws`),
        `malfunctions: ${id}: the method gives the seed and the ${mal.draws.length} draws`);
      const rows = await page.$$eval(".malf-test tbody tr", (l) => l.map((r) => [...r.children].map((c) => c.textContent)));
      const opt = test.seeds.map((x) => x.optimized);
      const base = test.seeds.filter((x) => x.baseline).map((x) => x.baseline);
      const wantRows = [
        ["Seeds", String(base.length), String(opt.length)],
        ["Every train arrived", `${base.filter((x) => x.arrived === x.trains).length} of ${base.length}`, `${opt.filter((x) => x.arrived === x.trains).length} of ${opt.length}`],
        ["Without a collision", `${base.filter((x) => x.collisions === 0).length} of ${base.length}`, `${opt.filter((x) => x.collisions === 0).length} of ${opt.length}`],
        ["Score, worst to best", `${fmt(Math.min(...base.map((x) => x.reward)))} to ${fmt(Math.max(...base.map((x) => x.reward)))}`, `${fmt(Math.min(...opt.map((x) => x.reward)))} to ${fmt(Math.max(...opt.map((x) => x.reward)))}`],
        ["Median score", fmt(median(base.map((x) => x.reward))), fmt(median(opt.map((x) => x.reward)))],
        ["Beats the current best", `${base.filter((x) => x.reward > BEST).length} of ${base.length}`, `${opt.filter((x) => x.reward > BEST).length} of ${opt.length}`]
      ];
      check(JSON.stringify(rows) === JSON.stringify(wantRows), `malfunctions: ${id}: the Method tab's test table is the test's (${rows.map((r) => r.join(": ")).join(" | ")})`);
      check(!errors.length, `malfunctions: ${id}: no console errors (${errors.join(" | ")})`);
      check(!external.length, `malfunctions: ${id}: no request left the site (${external.join(", ")})`);
      // The map switch keeps malfunctions on.
      const other = id === "koeln" ? "frankfurt" : "koeln";
      await pickMap(page, other);
      await ready(page);
      const moved = new URL(page.url()).searchParams;
      check(moved.get("map") === other && moved.get("malfunctions") === "on" && await page.evaluate(() => window.dispatchLab.malfunctions) === true, `malfunctions: from ${id}, the map switch opens ${other} with malfunctions still on (${new URL(page.url()).search})`);
      // Off again: the runs without malfunctions, at the same run and step.
      await page.evaluate(() => { window.dispatchLab.setRun("baseline"); window.dispatchLab.seek(300); });
      await page.waitForTimeout(500);
      await flipMalfunctions(page);
      await ready(page);
      const off = new URL(page.url()).searchParams;
      const offScores = await page.evaluate(() => Object.fromEntries([...window.dispatchLab.runs].map(([k, r]) => [k, r.score])));
      check(!off.has("malfunctions") && off.get("run") === "baseline" && await stepOnScreen(page) === 300 && !(await page.$eval("#switch-malfunctions", (i) => i.checked))
        && Object.entries(refs[other].runs).every(([k, r]) => offScores[k] === r.reward),
        `malfunctions: off again on ${other}: the runs without them, at the same run and step (${new URL(page.url()).search}; ${Object.entries(offScores).map(([k, v]) => `${k} ${v}`).join(", ")})`);
      await context.close();
    }
    if (results.slice(before).every(([ok]) => ok)) console.log("MALFUNCTIONS_SWITCH_OK");
  }
} finally {
  await server.close();
  await browser.close();
}

const failed = results.filter(([ok]) => !ok);
for (const [ok, what] of results) if (ok) console.log(`PASS  ${what}`);
if (failed.length) {
  console.log(`\n${failed.length} of ${results.length} smoke check(s) failed.`);
  process.exit(1);
}
console.log(`\nAll ${results.length} smoke checks passed.\nSMOKE_OK`);
