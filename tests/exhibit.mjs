// The page as an exhibit (Vici 2.0's exhibit layout), and two of Vici's rules that hold across it.
//   node tests/exhibit.mjs          The first view at 1280 × 720, light and dark, on both maps: the band
//                                   (the name with the flag icon, SIMULATION, the stepper with the step on
//                                   screen, How it works, the theme), the claim with its figure marked,
//                                   four key figures top right, Exhibit 1 with its source line, the
//                                   decision bar, the byline in the screen's foot; the page itself does
//                                   not scroll. The page is also built from tools/build-page.mjs as it
//                                   stands (--check). Prints EXHIBIT_OK.
//   node tests/exhibit.mjs storage  Nothing is kept: the page's scripts use no storage, and after a walk
//                                   through every step of both maps, the guide and the theme, the browser
//                                   holds only Vici's own keys (vc-theme, vc-guide:…). Prints STORAGE_OK.
//   node tests/exhibit.mjs ids      Records appear by name: at every step of both maps, without and with
//                                   malfunctions, no id of the data (lines, schedules, train classes,
//                                   stations, the raw schedule names) reaches the screen, by Vici's
//                                   recordIdProblems() from the pinned checkout (--vici, default
//                                   ../ViciDesign). Prints IDS_OK.
// Screenshots of the first view go to the folder outDir("exhibit") names.
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { APP_ROOT, launchBrowser, serveStatic, SKIP_INTRO, NETWORK_NOISE, outDir } from "./lib/harness.mjs";

const mode = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "first-view";
const at = process.argv.indexOf("--vici");
const VICI = path.resolve(APP_ROOT, at > 0 ? process.argv[at + 1] : "../ViciDesign");
const MAPS = ["koeln", "frankfurt"];
const PORT = 8769;
const fails = [];
const fail = (m) => fails.push(m);

async function open(browser, url, { theme, viewport = { width: 1280, height: 720 } } = {}) {
  const ctx = await browser.newContext({ viewport, reducedMotion: "reduce" });
  await ctx.route(new RegExp(`^(?!http://127\\.0\\.0\\.1:${PORT}/)`), (r) => r.abort());
  await ctx.addInitScript(SKIP_INTRO);
  if (theme) await ctx.addInitScript((t) => { try { localStorage.setItem("vc-theme", t); } catch { /* blocked */ } }, theme);
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error" && !NETWORK_NOISE.test(m.text())) errors.push(m.text()); });
  await page.goto(url);
  await page.waitForFunction(() => window.dispatchLab?.steps?.length && !window.dispatchLab.state.gliding, null, { timeout: 20000 });
  await page.waitForTimeout(300);
  return { ctx, page, errors };
}

async function walk(page) {
  const n = await page.evaluate(() => window.dispatchLab.steps.length);
  const seen = [];
  for (let i = 0; i < n; i++) {
    if (i > 0) { await page.click("#btn-next"); await page.waitForFunction(() => !window.dispatchLab.state.gliding, null, { timeout: 8000 }); }
    seen.push(i);
    await page.waitForTimeout(150);
  }
  return seen;
}

/** The first view: what must be on screen, measured in the page. */
function firstView() {
  const vw = innerWidth, vh = innerHeight;
  const out = [];
  const shown = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw; };
  const inside = (el) => { const r = el.getBoundingClientRect(); return r.top >= -0.5 && r.left >= -0.5 && r.bottom <= vh + 0.5 && r.right <= vw + 0.5; };
  const need = (cond, what) => { if (!cond) out.push(what); };
  const doc = document.scrollingElement;
  need(doc.scrollHeight <= vh + 1 && doc.scrollWidth <= vw + 1, `the page scrolls (${doc.scrollWidth} × ${doc.scrollHeight})`);
  const band = document.querySelector(".vc-header");
  need(shown(band) && band.getBoundingClientRect().top <= 0.5, "the band is not at the top");
  const brand = band?.querySelector(".vc-header__brand");
  need(shown(brand) && /Dispatch Lab/.test(brand.textContent) && brand.querySelector(".vc-icon--flag"), "the band lacks the name with the flag icon");
  const badge = document.getElementById("mode-badge");
  need(shown(badge) && badge.textContent.trim() === "SIMULATION", "the band lacks SIMULATION");
  const current = band?.querySelectorAll(".vc-stepper li[aria-current='step']") ?? [];
  need(current.length === 1 && shown(current[0]?.querySelector("button")), "the stepper does not show exactly one current step");
  need(current[0]?.querySelector("button")?.dataset.step === String(window.dispatchLab.state.story + 1), "the stepper's current step is not the step on screen");
  const about = document.getElementById("btn-about");
  need(shown(about) && /How it works/.test(about.textContent) && about.hasAttribute("data-vc-guide-open"), "the band lacks How it works");
  need(shown(band?.querySelector("[data-vc-theme-toggle]")), "the band lacks the theme toggle");
  const claim = document.querySelector("h1.vc-claim");
  need(shown(claim) && inside(claim), "the claim is not in view");
  const mark = claim?.querySelector("mark");
  need(shown(mark) && /\d/.test(mark.textContent), "the claim's figure is not marked");
  const stats = [...document.querySelectorAll(".vc-figures .vc-stat")].filter(shown);
  need(stats.length === 4, `${stats.length} key figures shown, not four`);
  for (const s of stats) {
    const r = s.getBoundingClientRect();
    need(inside(s), `key figure ${s.dataset.vcKpi} is cut off`);
    // Top right: in the head's right column, right of the claim's sub-line and of the page's first third.
    const sub = document.getElementById("claim-sub")?.getBoundingClientRect();
    need(r.left >= vw / 3 && (!sub || r.left >= sub.right - 1) && r.top < vh / 2, `key figure ${s.dataset.vcKpi} is not top right (${Math.round(r.left)}, ${Math.round(r.top)})`);
    need(/\S/.test(s.querySelector(".vc-stat__value")?.textContent ?? ""), `key figure ${s.dataset.vcKpi} has no value`);
  }
  const no = document.querySelector(".vc-exhibit .vc-exhibit__no");
  need(shown(no) && inside(no) && no.textContent.trim() === "Exhibit 1", "Exhibit 1 is not in view");
  const src = document.querySelector(".vc-exhibit .vc-exhibit__source");
  need(src && /^Source: /.test(src.textContent.trim()), "Exhibit 1 has no source line");
  need(document.querySelectorAll(".vc-exhibit").length >= 1 && [...document.querySelectorAll(".vc-exhibit__no")].every((e, i) => e.textContent.trim() === `Exhibit ${i + 1}`), "the exhibits are not numbered in order");
  const turn = document.querySelector(".vc-turn");
  need(shown(turn) && inside(turn) && shown(document.getElementById("btn-next")), "the decision bar is not in view");
  const byline = document.querySelector(".vc-screen__foot .vc-byline");
  need(shown(byline) && inside(byline), "the byline is not in the screen's foot, in view");
  // The guide explains every key figure and ends in a timed presenter's script.
  const guide = document.querySelector("dialog.vc-guide[data-vc-guide-auto]");
  need(guide, "the guide does not open on start (data-vc-guide-auto)");
  const chapters = [...(guide?.querySelectorAll(".vc-guide__chapter") ?? [])];
  const guideText = chapters.map((c) => c.textContent).join(" ");
  for (const s of document.querySelectorAll(".vc-figures .vc-stat")) need(guideText.includes(s.dataset.vcKpi), `the guide does not explain the key figure ${s.dataset.vcKpi}`);
  const last = chapters[chapters.length - 1];
  const times = [...(last?.querySelectorAll(".vc-guide__time") ?? [])].map((t) => Number(t.textContent.match(/(\d+) min/)?.[1]));
  const total = times.reduce((a, b) => a + b, 0);
  const promised = Number(last?.textContent.match(/(\w+) minutes in all/)?.[1] === "seven" ? 7 : NaN);
  need(last?.dataset.vcChapter === "present" && times.length === window.dispatchLab.steps.length && times.every((t) => t > 0) && total === promised, `the guide does not end in a timed script for every step (${times.join("+")} = ${total} min, ${promised} promised)`);
  return out;
}

async function firstViewMode(browser, server) {
  const build = spawnSync(process.execPath, [path.join(APP_ROOT, "tools/build-page.mjs"), "--check"], { cwd: APP_ROOT, encoding: "utf8" });
  if (build.status !== 0) fail(`index.html is not what tools/build-page.mjs writes: ${(build.stdout + build.stderr).trim()}`);
  const dir = await outDir("exhibit");
  for (const map of MAPS) for (const theme of ["light", "dark"]) {
    const { ctx, page, errors } = await open(browser, `${server.base}?map=${map}`, { theme });
    const got = await page.evaluate(firstView);
    const applied = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
    if (applied !== theme) got.push(`the theme is ${applied}, not ${theme}`);
    await page.screenshot({ path: path.join(dir, `first-view-${map}-${theme}.png`) });
    for (const g of got) fail(`${map}, ${theme}: ${g}`);
    for (const e of errors) fail(`${map}, ${theme}: console: ${e}`);
    console.log(`${got.length || errors.length ? "FAIL" : "PASS"}  ${map}, ${theme}: band, claim, four figures top right, Exhibit 1, decision bar, byline; no page scroll; the guide explains the figures and ends in a timed script`);
    await ctx.close();
  }
  // A step's moved figures take Vici's highlighter, also when Next glides there; a value a decision
  // struck through goes once the figure moves on.
  {
    const { ctx, page } = await open(browser, `${server.base}?map=koeln`);
    await page.click("#btn-next");
    await page.waitForFunction(() => !window.dispatchLab.state.gliding, null, { timeout: 8000 });
    const marked = await page.evaluate(() => [...document.querySelectorAll(".vc-figures .vc-stat")].filter((s) => s.querySelector(".vc-stat__value mark")).map((s) => s.dataset.vcKpi));
    if (!marked.length) fail("Next to step 2: no key figure the step moved is marked");
    else console.log(`PASS  Next to step 2 marks the figures it moved: ${marked.join(", ")}`);
    await ctx.close();
    const end = await open(browser, `${server.base}?map=koeln&malfunctions=on&story=6&run=optimized&step=99999`);
    const struck = await end.page.evaluate(() => document.querySelectorAll("#kpi-score .vc-stat__was").length);
    await end.page.evaluate(() => window.dispatchLab.seek(100));
    await end.page.waitForTimeout(200);
    const after = await end.page.evaluate(() => document.querySelectorAll("#kpi-score .vc-stat__was").length);
    if (struck !== 1 || after !== 0) fail(`the score struck through by the decision: ${struck} at the decision, ${after} after moving to step 100 (1 and 0 expected)`);
    else console.log("PASS  the score the decision struck through shows at its moment and goes when the map moves on");
    await end.ctx.close();
  }
  // Control: the same measure must fail where the page scrolls and a figure is gone.
  const { ctx, page } = await open(browser, `${server.base}?map=koeln`, { viewport: { width: 1280, height: 400 } });
  await page.evaluate(() => { document.getElementById("kpi-stops").hidden = true; });
  const control = await page.evaluate(firstView);
  await ctx.close();
  if (!control.some((c) => /key figures shown/.test(c))) fail("control: a missing key figure went unnoticed");
  else console.log(`PASS  control: a hidden figure and a short window were caught (${control.length} findings)`);
  if (!fails.length) console.log("EXHIBIT_OK");
}

async function storageMode(browser, server) {
  // The page's own scripts: no storage of their own (Vici's vici.js keeps the theme and the guide's mark).
  const STORE = /\b(localStorage|sessionStorage|indexedDB|document\.cookie|caches\.open|navigator\.storage)\b/;
  const files = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? files(path.join(d, e.name)) : e.name.endsWith(".js") ? [path.join(d, e.name)] : []);
  for (const f of files(path.join(APP_ROOT, "js"))) {
    const m = readFileSync(f, "utf8").match(STORE);
    if (m) fail(`${path.relative(APP_ROOT, f)} uses ${m[0]}`);
  }
  if (!STORE.test("try { localStorage.setItem('x', 1) } catch {}")) fail("control: a planted localStorage went unnoticed");
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, reducedMotion: "reduce" });
  await ctx.route(new RegExp(`^(?!http://127\\.0\\.0\\.1:${PORT}/)`), (r) => r.abort());
  const page = await ctx.newPage();
  const keys = new Set();
  for (const map of MAPS) for (const mf of [false, true]) {
    await page.goto(`${server.base}?map=${map}${mf ? "&malfunctions=on" : ""}`);
    await page.waitForFunction(() => window.dispatchLab?.steps?.length, null, { timeout: 20000 });
    const guide = page.locator("dialog#guide[open]");
    if (await guide.count()) { await page.click("dialog#guide [data-vc-close]"); }
    await walk(page);
    await page.click("#btn-about"); await page.click("dialog#guide [data-vc-guide-next]"); await page.keyboard.press("Escape");
    await page.click("[data-vc-theme-toggle]");
    for (const k of await page.evaluate(() => [...Object.keys(localStorage).map((k) => `local:${k}`), ...Object.keys(sessionStorage).map((k) => `session:${k}`), ...document.cookie.split(";").filter((c) => c.trim()).map((c) => `cookie:${c.trim()}`)])) keys.add(k);
  }
  const idb = await page.evaluate(async () => (indexedDB.databases ? (await indexedDB.databases()).map((d) => d.name) : []));
  await ctx.close();
  const allowed = (k) => k === "local:vc-theme" || /^session:vc-guide:/.test(k);
  const others = [...keys].filter((k) => !allowed(k));
  for (const k of others) fail(`the browser holds ${k}`);
  for (const d of idb) fail(`the browser holds the database ${d}`);
  console.log(`${others.length || idb.length ? "FAIL" : "PASS"}  after every step of both maps, the guide and the theme: ${[...keys].join(", ") || "nothing"}`);
  if (!fails.length) console.log("STORAGE_OK");
}

async function idsMode(browser, server) {
  const lib = path.join(VICI, "scripts/lib/ids.mjs");
  if (!existsSync(lib)) { fail(`no Vici checkout with scripts/lib/ids.mjs at ${VICI}`); return; }
  const { recordIdProblems } = await import(pathToFileURL(lib).href);
  for (const map of MAPS) {
    const file = readdirSync(path.join(APP_ROOT, "data", map)).find((f) => /agents\.json$|^scenario/.test(f) && !/^malfunction|^planner|^reference/.test(f));
    const data = JSON.parse(readFileSync(path.join(APP_ROOT, "data", map, file), "utf8"));
    const ids = [
      ...data.lines.flatMap((l) => [l.id, l.name]), ...data.schedules.flatMap((s) => [s.id, s.name, s.lineId]),
      ...data.trainClasses.map((c) => c.id), ...data.stations.map((s) => s.id)
    ].map(String).filter((id) => /\d{3,}|_/.test(id));
    if (!recordIdProblems(`<p>${data.schedules[0].name} is late</p>`, ids).length) fail(`${map}: control: a planted schedule id went unnoticed`);
    for (const mf of [false, true]) {
      const { ctx, page, errors } = await open(browser, `${server.base}?map=${map}${mf ? "&malfunctions=on" : ""}`);
      const n = await page.evaluate(() => window.dispatchLab.steps.length);
      const found = new Set();
      for (let i = 0; i < n; i++) {
        if (i > 0) { await page.click("#btn-next"); await page.waitForFunction(() => !window.dispatchLab.state.gliding, null, { timeout: 8000 }); }
        const tabs = await page.locator("#panel [role='tab']").count();
        for (let t = 0; t < Math.max(1, tabs); t++) {
          if (tabs) await page.locator("#panel [role='tab']").nth(t).click();
          const html = await page.evaluate(() => document.body.innerHTML);
          for (const p of recordIdProblems(html, ids)) found.add(`step ${i + 1}: ${p}`);
        }
      }
      for (const f of found) fail(`${map}${mf ? " with malfunctions" : ""}, ${f}`);
      for (const e of errors) fail(`${map}: console: ${e}`);
      console.log(`${found.size ? "FAIL" : "PASS"}  ${map}${mf ? " with malfunctions" : ""}: ${n} steps, every tab, ${ids.length} ids of the data: none on screen`);
      await ctx.close();
    }
  }
  if (!fails.length) console.log("IDS_OK");
}

const server = await serveStatic(APP_ROOT, PORT);
const browser = await launchBrowser();
try {
  if (mode === "storage") await storageMode(browser, server);
  else if (mode === "ids") await idsMode(browser, server);
  else if (mode === "first-view") await firstViewMode(browser, server);
  else fail(`unknown mode ${mode}: first-view (default), storage or ids`);
} finally {
  await browser.close();
  await server.close();
}
if (fails.length) { console.error(fails.map((f) => `✗ ${f}`).join("\n")); process.exit(1); }
