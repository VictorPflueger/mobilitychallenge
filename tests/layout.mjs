// The layout from a 1920 × 1080 projector over a tablet down to a phone, on Vici 2.0's screen (the
// band, the head with the claim and its key figures, the body with the network and the story, the
// decision bar and the foot): no sideways scrolling; on a desk the page is one window tall and only
// the body scrolls; the claim and the key figures never run into each other; the control bar keeps
// one row on laptops and projectors and its step line is never cut; the map keeps a usable size;
// the caption, the tools (the two views and the grid switch, inside the map's panel) and the legend
// never cover each other or the drawing; station names never cover each other and stay on screen;
// and every control is large enough to hit: 40 × 40 px at least (WCAG 2.5.8 asks 24; projector use
// asks more), 44 px for the main ones. Each viewport is checked at five moments of a run on
// Neu-Frankfurt (the start of the optimized run with its story, the baseline in its gridlock, the
// optimized run with trains waiting at their entry, the optimized run at its end with a train's
// timetable open, and the view around the Hbf with a train picked), and at five on Köln (the
// story's first step, as the page opens without ?map=, its baseline in the gridlock, its optimized
// run with trains waiting at their entry and at its end with RB nord1's timetable open, and the view
// around Stop 14 with a train picked), and at three with malfunctions on (Köln's optimized run with
// nine trains broken down in the hub, its Method tab with the test over many seeds, Neu-Frankfurt's
// baseline with malfunctions); the Malfunctions switch beside the runs is there in every state; then
// in each of the guide's eight chapters, on both maps and on Köln with malfunctions on: the dialog
// inside the window, nothing in a chapter wider than the chapter (no sideways scrolling), its
// drawings' labels large enough to read (10 px at least) and its buttons large enough to hit.
// Usage: node tests/layout.mjs [viewport ...]   (e.g. 1280x720)
import { APP_ROOT, SKIP_INTRO, launchBrowser, serveStatic, ONLY, outDir } from "./lib/harness.mjs";
import path from "node:path";

const VIEWPORTS = [[1920, 1080], [1600, 900], [1536, 864], [1366, 768], [1280, 720], [1024, 768], [768, 1024], [390, 844], [320, 640]];
// mustName: a station whose name has to be on the map in that state. A step past a run's end shows
// its last step.
const STATES = [
  { name: "optimized at the start, its story", url: "?map=frankfurt&run=optimized&step=0", situation: false, mustName: "Hbf" },
  { name: "baseline in its gridlock", url: "?map=frankfurt&run=baseline&step=600", situation: "Gridlock", mustName: "Hbf" },
  { name: "optimized with trains waiting at their entry", url: "?map=frankfurt&run=optimized&step=100", situation: "wait at their entry", mustName: "Hbf" },
  { name: "optimized at the end, a timetable open", url: "?map=frankfurt&run=optimized&step=1248", mustName: "Hbf", act: async (page) => { await page.click("#tab-trains"); await page.click('tr[data-train="3"] .train-pick'); } },
  { name: "around the Hbf, a train picked", url: "?map=frankfurt&run=baseline&step=700", mustName: "Hbf", act: async (page) => { await page.click('.map-views button:has-text("Around the Hbf")'); await page.click("#tab-trains"); await page.click('tr[data-train="11"] .train-pick'); } },
  { name: "Köln, the story's first step (no ?map=)", url: "", situation: false, mustName: "Essen" },
  { name: "Köln, baseline in its gridlock", url: "?map=koeln&run=baseline&step=600", situation: "Gridlock", mustName: "Essen" },
  { name: "Köln, optimized with trains waiting at their entry", url: "?map=koeln&run=optimized&step=50", situation: "wait at their entry", mustName: "Essen" },
  // a timetable with a stop booked in Python's hash order, and its note
  { name: "Köln, optimized at the end, RB nord1's timetable open", url: "?map=koeln&run=optimized&step=1710", mustName: "Essen", act: async (page) => { await page.click("#tab-trains"); await page.click('tr[data-train="19"] .train-pick'); } },
  { name: "Köln, around Stop 14, a train picked", url: "?map=koeln&run=baseline&step=150", act: async (page) => { await page.click('.map-views button:has-text("Around Stop 14")'); await page.click("#tab-trains"); await page.click('tr[data-train="16"] .train-pick'); } },
  // with malfunctions on (the switch beside the runs)
  { name: "Köln with malfunctions, optimized, trains broken down in the hub", url: "?map=koeln&malfunctions=on&run=optimized&step=81", situation: "broken down", act: async (page) => { await page.click('.map-views button:has-text("Around Stop 14")'); } },
  { name: "Köln with malfunctions, the Method tab's test", url: "?map=koeln&malfunctions=on&run=optimized&step=400", mustName: "Essen", act: async (page) => { await page.click("#tab-method"); await page.$eval(".malf-test", (el) => el.scrollIntoView()); } },
  { name: "Neu-Frankfurt with malfunctions, baseline", url: "?map=frankfurt&malfunctions=on&run=baseline&step=250", mustName: "Hbf" }
];
const GUIDES = [{ map: "frankfurt", url: "?map=frankfurt&run=optimized&step=0" }, { map: "koeln", url: "?map=koeln&run=optimized&step=0" }, { map: "koeln-malfunctions", url: "?map=koeln&malfunctions=on&run=optimized&step=0" }];

const chosen = VIEWPORTS.filter(([w, h]) => !ONLY.length || ONLY.includes(`${w}x${h}`));
const failures = [];
const report = [];
const browser = await launchBrowser();
const server = await serveStatic(APP_ROOT, 8766);
const shots = await outDir("layout");

function inPage(mustName) {
  const rect = (sel) => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
  const overlap = (a, b) => a && b && a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1;
  const vw = document.documentElement.clientWidth;
  const out = { problems: [], small: [] };
  if (document.documentElement.scrollWidth > vw + 1) out.problems.push(`the page scrolls sideways (${document.documentElement.scrollWidth} px for ${vw} px)`);
  // From 1000 × 600 Vici's screen is one window tall and only its body scrolls (vici.css, .vc-screen):
  // nothing may make the page itself scroll down, such as a visually hidden caption far down a panel.
  const vh = document.documentElement.clientHeight;
  if (vw >= 1000 && vh >= 600 && document.documentElement.scrollHeight > vh + 1) out.problems.push(`the page scrolls down (${document.documentElement.scrollHeight} px for ${vh} px)`);
  // The head: the claim, the line under it and the key figures never run into each other.
  const head = ["#claim", "#claim-sub"].map(rect).filter(Boolean);
  const figs = [...document.querySelectorAll("#kpis .vc-stat")].map((e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; });
  for (const h of head) for (const k of figs) if (overlap(h, k)) out.problems.push("the claim or the line under it runs into a key figure");
  if (window.scrollY === 0) for (const k of figs) if (overlap(rect(".vc-header"), k)) out.problems.push("a key figure runs under the band"); // the band sticks: below it once the page scrolls
  // Everything inside the window horizontally (the panel's own scrollers excepted).
  for (const sel of [".vc-header", "#claim", "#kpis", "#controls", "#map", ".dl-story", "#turn", ".vc-screen__foot", ".map-caption", ".map-tools", ".map-legend"]) {
    const r = rect(sel);
    if (r && (r.l < -1 || r.r > vw + 1)) out.problems.push(`${sel} leaves the window (${Math.round(r.l)}–${Math.round(r.r)} of ${vw})`);
  }
  // The map keeps a usable size; caption, tools (the views and the grid switch) and legend do not
  // cover each other, and the tools stay inside the map's panel.
  const map = rect(".map-svg");
  if (!map || map.w < 240 || map.h < 150) out.problems.push(`the map is too small (${map ? `${Math.round(map.w)}×${Math.round(map.h)}` : "missing"})`);
  const cap = rect(".map-caption");
  const views = rect(".map-tools");
  const panel = rect("#map");
  if (views && panel && (views.l < panel.l - 1 || views.r > panel.r + 1)) out.problems.push(`the map's tools leave its panel (${Math.round(views.l)}–${Math.round(views.r)} of ${Math.round(panel.l)}–${Math.round(panel.r)})`);
  if (!document.querySelector(".map-tools .grid-button")) out.problems.push("the grid switch is missing");
  const malf = rect("label:has(#switch-malfunctions)");
  const runSwitch = rect(".dl-run-switch");
  if (!malf || !malf.w) out.problems.push("the Malfunctions switch is missing");
  else if (runSwitch && !(malf.t >= runSwitch.b - 1 || Math.abs((malf.t + malf.b) / 2 - (runSwitch.t + runSwitch.b) / 2) < 8)) out.problems.push("the Malfunctions switch is neither beside the run switch nor under it");
  const legend = rect(".map-legend");
  if (overlap(cap, views)) out.problems.push("the map caption and the tools overlap");
  if (overlap(cap, legend)) out.problems.push("the map caption and the legend overlap");
  if (overlap(views, legend)) out.problems.push("the tools and the legend overlap");
  for (const [name, r] of [["caption", cap], ["tools", views], ["legend", legend]]) if (overlap(map, r)) out.problems.push(`the ${name} covers the drawing`);
  if (!legend) out.problems.push("the legend is missing");
  // Station names: inside the drawing, never on top of each other.
  const labels = [...document.querySelectorAll(".map-svg .station-label")].map((e) => { const r = e.getBoundingClientRect(); return { text: e.textContent, l: r.left, t: r.top, r: r.right, b: r.bottom }; });
  if (map) {
    for (const a of labels) if (a.l < map.l - 1 || a.r > map.r + 1 || a.t < map.t - 1 || a.b > map.b + 1) out.problems.push(`the station name "${a.text}" is cut off by the edge of the map`);
  }
  for (let i = 0; i < labels.length; i += 1) {
    for (let j = i + 1; j < labels.length; j += 1) if (overlap(labels[i], labels[j])) out.problems.push(`the station names "${labels[i].text}" and "${labels[j].text}" overlap`);
  }
  if (mustName && !labels.some((a) => a.text === mustName)) out.problems.push(`${mustName} has no name on the map`);
  // The step label: never cut, never under the slider.
  const step = document.querySelector("#step-label");
  const slider = rect("#timeline");
  if (step && slider) {
    const sr = step.getBoundingClientRect();
    if (step.scrollWidth > step.clientWidth + 1) out.problems.push(`the step label is cut ("${step.textContent}")`);
    if (sr.right > slider.l + 1 && sr.top < slider.b && slider.t < sr.bottom) out.problems.push(`the step label runs under the slider ("${step.textContent}")`);
  }
  // Wide screens: the control bar keeps one row.
  if (vw >= 1280) {
    const kids = [...document.querySelectorAll("#controls > *")].map((e) => { const r = e.getBoundingClientRect(); return (r.top + r.bottom) / 2; });
    if (Math.max(...kids) - Math.min(...kids) > 6) out.problems.push("the control bar wraps to a second row");
  }
  // Targets: every visible HTML control at least 40 × 40 (the byline's links and the main controls 44).
  // A switch is hit through its label, which reaches above and below its track, and a segmented
  // control's option through its radio, which covers the option and the control's padding (Vici's
  // reach): those are measured.
  const controls = [...document.querySelectorAll("button, a[href], input:not(.vc-switch input), .vc-switch, select, textarea, [role='tab']")].filter((el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && !el.closest("[hidden], .vc-skip-link, svg");
  });
  for (const el of controls) {
    const r = el.getBoundingClientRect();
    // The band's theme toggle and "How it works", the map's step buttons and Vici's medium
    // controls are 40 px; the byline's links, the tabs, the decision bar's Next and the rows that
    // pick a train or an event are main controls, 44.
    const need = el.matches(".vc-byline__icon, [role='tab'], .train-pick, .event") ? 44 : 40;
    const isRange = el.matches("input[type='range']");
    if ((r.height < need - 0.5) || (!isRange && r.width < need - 0.5)) {
      out.small.push(`${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}${el.className && typeof el.className === "string" ? `.${el.className.trim().split(/\s+/).join(".")}` : ""} "${(el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 30)}" ${Math.round(r.width)}×${Math.round(r.height)} (needs ${need})`);
    }
  }
  // The run's title and the situation line under it, when there is one: never cut.
  const cut = (el) => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1;
  const title = document.querySelector("#map-run");
  if (title && cut(title)) out.problems.push(`the run's title is cut ("${title.textContent}")`);
  const line = document.querySelector("#map-situation");
  const shownText = line && !line.hidden ? [...line.querySelectorAll(".sit-text")].filter((t) => getComputedStyle(t).display !== "none") : [];
  out.situation = shownText.map((t) => t.textContent).join("");
  if (line && !line.hidden && shownText.length !== 1) out.problems.push(`the situation line shows ${shownText.length} texts`);
  for (const t of shownText) if (cut(t)) out.problems.push(`the situation line is cut ("${t.textContent}")`);
  return out;
}

/** The guide's dialog with one chapter open. */
function inGuide() {
  const vw = document.documentElement.clientWidth;
  const vh = document.documentElement.clientHeight;
  const out = { problems: [], small: [], chapter: document.querySelector("#guide .vc-guide__chapter:not([hidden])")?.dataset.vcChapter, smallest: Infinity };
  const dialog = document.querySelector("#guide[open]");
  if (!dialog) { out.problems.push("the guide is not open"); return out; }
  const d = dialog.getBoundingClientRect();
  if (d.left < -1 || d.top < -1 || d.right > vw + 1 || d.bottom > vh + 1) out.problems.push(`the dialog leaves the window (${Math.round(d.left)},${Math.round(d.top)}–${Math.round(d.right)},${Math.round(d.bottom)} of ${vw}×${vh})`);
  const scroll = dialog.querySelector(".vc-guide__chapters");
  const sb = scroll.getBoundingClientRect();
  const pad = getComputedStyle(scroll);
  // the chapter's content box: its padding stays clear
  const s = { left: sb.left + parseFloat(pad.paddingLeft), right: sb.right - parseFloat(pad.paddingRight) - (scroll.offsetWidth - scroll.clientWidth), height: sb.height };
  if (scroll.scrollWidth > scroll.clientWidth + 1) out.problems.push(`the chapter scrolls sideways (${scroll.scrollWidth} px for ${scroll.clientWidth} px)`);
  if (s.height < 160) out.problems.push(`the chapter has too little room (${Math.round(s.height)} px high)`);
  for (const el of scroll.querySelectorAll(".vc-guide__chapter:not([hidden]) :is(* > *, figure, table, svg, li)")) {
    // a table scrolls sideways inside Vici's wrapper (vc-table-wrap), which itself must fit
    if (el.closest(".vc-table-wrap") && el.closest(".vc-table-wrap") !== el) continue;
    const r = el.getBoundingClientRect();
    if (r.width && (r.left < s.left - 1 || r.right > s.right + 1)) out.problems.push(`${el.tagName.toLowerCase()}.${String(el.className.baseVal ?? el.className).split(" ")[0]} is wider than the chapter (${Math.round(r.left)}–${Math.round(r.right)} of ${Math.round(s.left)}–${Math.round(s.right)})`);
    if (el.matches("p, li, td, th, strong") && el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== "visible") out.problems.push(`text is cut in ${el.tagName.toLowerCase()} ("${el.textContent.trim().slice(0, 30)}")`);
  }
  // Labels in the drawings: their rendered size.
  for (const t of scroll.querySelectorAll("svg text")) {
    const r = t.getBoundingClientRect();
    if (!r.height) continue;
    const px = parseFloat(getComputedStyle(t).fontSize) * (t.ownerSVGElement.getScreenCTM()?.a || 1);
    out.smallest = Math.min(out.smallest, px);
    if (px < 9.95) out.problems.push(`the label "${t.textContent.slice(0, 24)}" is drawn at ${px.toFixed(1)} px`);
  }
  // The rail: on a phone Vici draws it as a strip of numbered squares that may scroll sideways; the
  // open chapter's square is always in view.
  const side = dialog.querySelector(".vc-guide__rail");
  const currentStep = side?.querySelector('[aria-current="step"]')?.getBoundingClientRect();
  const sideBox = side?.getBoundingClientRect();
  if (currentStep && sideBox && (currentStep.left < sideBox.left - 1 || currentStep.right > sideBox.right + 1)) out.problems.push("the open chapter's square is out of view in the rail");
  // The rail and the footer inside the dialog; the footer's buttons visible.
  for (const sel of [".vc-guide__rail", ".vc-dialog__footer", "[data-vc-guide-next]", "[data-vc-guide-back]", ".vc-dialog__header"]) {
    const el = dialog.querySelector(sel);
    const r = el?.getBoundingClientRect();
    if (!r || !r.width) { out.problems.push(`${sel} is missing`); continue; }
    if (r.left < d.left - 1 || r.right > d.right + 1 || r.top < d.top - 1 || r.bottom > d.bottom + 1) out.problems.push(`${sel} leaves the dialog`);
  }
  for (const el of dialog.querySelectorAll("button")) {
    const r = el.getBoundingClientRect();
    if (!r.width || el.closest("[hidden]")) continue;
    const need = 40;
    const needW = need;
    if (r.height < need - 0.5 || r.width < needW - 0.5) out.small.push(`button.${el.className.split(" ").join(".")} "${(el.getAttribute("aria-label") || el.textContent).trim().slice(0, 30)}" ${Math.round(r.width)}×${Math.round(r.height)} (needs ${need})`);
  }
  return out;
}

try {
  for (const [w, h] of chosen) {
    const context = await browser.newContext({ viewport: { width: w, height: h } });
    await context.addInitScript(SKIP_INTRO);
    await context.route(/^https?:\/\/(?!127\.0\.0\.1)/, (route) => route.abort("blockedbyclient"));
    const page = await context.newPage();
    let bad = 0;
    for (const s of STATES) {
      await page.goto(server.base + s.url);
      await page.waitForSelector('html[data-boot="ready"]', { timeout: 30000 });
      if (s.act) await s.act(page);
      await page.waitForTimeout(350);
      const r = await page.evaluate(inPage, s.mustName || null);
      if (s.situation === false && r.situation) r.problems.push(`a situation line where none belongs ("${r.situation}")`);
      if (s.situation && !r.situation.includes(s.situation)) r.problems.push(`the situation line should say "${s.situation}" ("${r.situation}")`);
      for (const p of r.problems) { failures.push(`${w}×${h}, ${s.name}: ${p}`); bad += 1; }
      for (const p of r.small) { failures.push(`${w}×${h}, ${s.name}: target too small: ${p}`); bad += 1; }
      await page.screenshot({ path: path.join(shots, `layout-${w}x${h}-${s.name.replace(/[^a-z0-9]+/gi, "-")}.png`) });
    }
    // The guide, chapter by chapter, on each map.
    let smallest = Infinity;
    let chapters = 0;
    for (const guide of GUIDES) {
      await page.goto(server.base + guide.url);
      await page.waitForSelector('html[data-boot="ready"]', { timeout: 30000 });
      await page.click("#btn-about");
      await page.waitForSelector("#guide[open]", { timeout: 5000 });
      const ids = await page.$$eval("#guide .vc-guide__chapter", (l) => l.map((c) => c.dataset.vcChapter));
      chapters += ids.length;
      for (const [k, id] of ids.entries()) {
        // on a phone the rail may fold away: the chapters are reached by Next as well
        const railButton = await page.$(`#guide .vc-guide__rail li:nth-child(${k + 1}) button`);
        if (railButton && await railButton.isVisible()) await railButton.click();
        else if (k > 0) await page.click("[data-vc-guide-next]");
        await page.waitForTimeout(150);
        const g = await page.evaluate(inGuide);
        if (g.chapter !== id) g.problems.push(`chapter ${id} did not open (${g.chapter})`);
        smallest = Math.min(smallest, g.smallest);
        for (const p of g.problems) { failures.push(`${w}×${h}, ${guide.map} guide chapter ${id}: ${p}`); bad += 1; }
        for (const p of g.small) { failures.push(`${w}×${h}, ${guide.map} guide chapter ${id}: target too small: ${p}`); bad += 1; }
        await page.screenshot({ path: path.join(shots, `layout-${w}x${h}-${guide.map}-guide-${id}.png`) });
      }
    }
    report.push(`${bad ? "FAIL" : "PASS"}  ${w}×${h}: ${STATES.length} states on both maps, ${chapters} chapters of the three guides (smallest label ${smallest.toFixed(1)} px)${bad ? `, ${bad} problem(s)` : ""}`);
    await context.close();
  }
} finally {
  await server.close();
  await browser.close();
}

console.log(report.join("\n"));
if (failures.length) {
  console.log(`\n${[...new Set(failures)].map((f) => `✗ ${f}`).join("\n")}`);
  process.exit(1);
}
console.log(`\nScreenshots in ${shots}.\nLAYOUT_OK maps=frankfurt,koeln`);
