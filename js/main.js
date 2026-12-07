// Dispatch Lab: boots the page. Loads the map the address asks for (?map=frankfurt or ?map=koeln;
// Köln by default) with its recorded plan, simulates its runs in the browser (the engine scores them),
// checks the scores against the Python runner's, then builds the screen: the story's steps in the band
// (js/steps.js), the claim and the key figures, the network map with its run and step controls
// (Exhibit 1), the story panel beside it and the decision bar.
//
// Nothing moves on by itself (Vici, components/guide.html#no-auto-advance). A step of the story opens
// only on Next, Back, a click on the stepper, the arrow keys or a clicker. Opened by Next, the map
// runs from where it stood to the step's moment within a few seconds and stops there; the step does
// not change and nothing counts down. A click on a step, a link or reduced motion shows it at once.
// The map switch in the band loads the other map; the Malfunctions switch, or the last step's
// decision, loads the same map with the challenge's malfunctions on or off (?malfunctions=on).

import { $, h } from "./dom.js";
import { icon } from "./icons.js";
import { count, score } from "./format.js";
import { loadScenario, balancedPenalties } from "./engine/env.js";
import { OrderedController } from "./controllers/ordered.js";
import { ReplayController } from "./controllers/replay.js";
import { simulate } from "./sim.js";
import { describe } from "./network.js";
import { RUNS, runById } from "./runs.js";
import { MAPS, dataPath, malfunctionsFromSearch, mapFromSearch } from "./maps.js";
import { scoreFloor } from "./floor.js";
import { guideFacts } from "./guide-content.js";
import { storySteps } from "./steps.js";
import { claimHtml, marked } from "./guide-html.js";
import { createKpis } from "./ui/kpis.js";
import { createControls } from "./ui/controls.js";
import { createMap } from "./ui/map.js";
import { createPanel } from "./ui/panel.js";
import { fillGuide } from "./ui/guide.js";
import { runFacts, situation } from "./story.js";
import { prefersReducedMotion } from "./dom.js";

const bootStatus = $("#boot-status");
const bootSteps = $("#boot-steps");
const boot = $("#boot");

const say = (text) => { bootStatus.textContent = text; };
const done = (text) => bootSteps.appendChild(h("li", {}, icon("check", 16), text));
const nextFrame = () => new Promise((r) => setTimeout(r, 0));

/** How long the map may take to run to a step's moment: at most four seconds, at least 60 steps a second. */
const GLIDE_SECONDS = 4;
const GLIDE_MIN_RATE = 60;

async function fetchJson(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
}

/** A file the page can do without (the malfunction test's summary): null when it cannot be loaded. */
async function fetchOptional(path) {
  try { return await fetchJson(path); } catch { return null; }
}

async function start() {
  const map = mapFromSearch(location.search);
  const malfunctionsOn = malfunctionsFromSearch(location.search);
  document.documentElement.dataset.map = map.id;
  document.documentElement.dataset.malfunctions = malfunctionsOn ? "on" : "off";
  say(`Loading ${map.name}${malfunctionsOn ? " with malfunctions" : ""}…`);
  // The map, the Python runner's scores, and the plan the optimized run replays. With malfunctions
  // on: the plan PlannerController v2 followed under them, their seed and the generator's draws, and
  // the test of both runs over many seeds (tools/malfunction_test.py).
  const [mapData, fullReference, plan, draws, test] = await Promise.all([
    fetchJson(dataPath(map, map.file)),
    fetchJson(dataPath(map, "reference.json")),
    fetchJson(dataPath(map, malfunctionsOn ? "planner_actions_malfunctions.json" : "planner_actions.json")),
    malfunctionsOn ? fetchJson(dataPath(map, "malfunctions.json")) : null,
    malfunctionsOn ? fetchOptional(dataPath(map, "malfunction_test.json")) : null
  ]);
  const scenario = loadScenario(mapData);
  const network = describe(mapData, map);
  done(`${map.name}: ${scenario.rail.height} × ${scenario.rail.width} cells, ${scenario.agents.length} trains, ${count(scenario.maxSteps)} steps`);
  // The Python runner's scores for the runs on screen: as the runner runs them, or with malfunctions
  // (reference.json keeps the runs without them under normal, for comparison).
  const reference = malfunctionsOn
    ? { ...fullReference, runs: fullReference.malfunctions.runs, normal: { runs: fullReference.runs } }
    : fullReference;
  const malfunctions = malfunctionsOn
    ? { on: true, seed: draws.seed, rate: draws.rate, probability: draws.probability, brokenSteps: draws.broken_steps, draws: draws.draws, plan, test }
    : { on: false };
  if (malfunctionsOn) {
    if (draws.seed !== fullReference.malfunctions.seed || plan.malfunction_seed !== draws.seed) throw new Error(`the malfunctions' seed differs between ${dataPath(map, "malfunctions.json")}, its plan and reference.json`);
    done(`Malfunctions on: seed ${draws.seed}, ${count(draws.draws.length)} breakdowns drawn over ${count(draws.steps)} steps`);
  }

  const runs = new Map();
  const verified = new Map();
  const controllers = {
    baseline: () => new OrderedController(),
    optimized: () => new ReplayController(plan, "optimized")
  };
  const runList = RUNS.filter((r) => map.runs.includes(r.id));
  for (const r of runList) {
    say(`Simulating the ${r.label.toLowerCase()} run${malfunctionsOn ? " with malfunctions" : ""}…`);
    await nextFrame();
    // The stops the Python run booked in hash order are booked where it booked them (js/engine/env.js);
    // with malfunctions on, trains break down where the generator's draws say.
    const ref = reference.runs[r.id];
    const run = simulate(scenario, controllers[r.id](), { bookings: ref?.bookings || [], malfunctions: malfunctionsOn ? draws.draws : null });
    runs.set(r.id, run);
    const same = ref && ref.reward === run.score && ref.steps === run.steps && !run.ambiguous.length;
    verified.set(r.id, same);
    done(`${r.label}: ${score(run.score)} in ${count(run.steps)} steps, ${Math.max(1, Math.round(run.millis))} ms${same ? ", same as the Python runner" : ""}`);
  }
  if (![...verified.values()].every(Boolean)) {
    showBanner("danger", "A score differs from the Python runner's", "The engine in this browser computed a score that the challenge's Python runner did not. The figures on this page may be wrong.");
  }

  // What every part of the page compares against: the leaderboard's figure (js/maps.js), and the
  // floor no dispatcher can beat (js/floor.js).
  const floor = scoreFloor(scenario, balancedPenalties(scenario.maxSteps));
  build({ map, runList, scenario, network, runs, verified, reference, floor, malfunctions });
}

function build(ctx) {
  const { map, runList, scenario, network, runs, malfunctions } = ctx;
  const params = new URLSearchParams(location.search);
  const facts = new Map([...runs].map(([id, r]) => [id, runFacts(r, scenario)]));
  const normal = malfunctions.on ? Object.fromEntries(Object.entries(ctx.reference.normal.runs).map(([k, v]) => [k, v.reward])) : null;
  const steps = storySteps({ map, facts: Object.fromEntries(facts), runs, malfunctions, normal });
  const F = guideFacts({ map, runList, scenario, network, runs, floor: ctx.floor, malfunctions, reference: ctx.reference });

  const state = { run: "baseline", t: 0, story: 0, selected: null, gliding: false };

  // ---- the band: the map, the steps --------------------------------------------------------------
  document.title = `Dispatch Lab: ${map.name}${malfunctions.on ? ", with malfunctions" : ""}`;
  buildMapSwitch(map, () => state, malfunctions.on);
  const stepButtons = writeStepper(steps, (i) => openStep(i, { instant: true }));
  $("#mode-badge").title = "";

  // ---- the parts ---------------------------------------------------------------------------------
  const kpis = createKpis({ map, scenario });
  const controls = createControls($("#controls"), runList, {
    onRun: (id) => { stopGlide(); setRun(id); markAway(); },
    onStep: (d) => { stopGlide(); seek(Math.round(state.t) + d); markAway(); },
    onSeek: (t) => { stopGlide(); seek(t); markAway(); },
    onMalfunctions: () => switchMalfunctions(map, malfunctions.on, state)
  }, malfunctions);
  const mapView = createMap($("#map"), { map, scenario, network, malfunctions: malfunctions.on, onSelect: (i) => select(state.selected === i ? null : i) });
  const panel = createPanel($("#panel"), {
    ...ctx,
    initialRun: state.run,
    onRun: (id) => { stopGlide(); setRun(id); markAway(); },
    onSelect: (i, opts) => select(i, opts),
    onSeek: (t) => { stopGlide(); seek(t); markAway(); },
    onTab: () => {}
  });
  fillGuide({ F, steps, scenario, network, map }, { onShow: (id) => openStep(steps.findIndex((s) => s.id === id), { instant: true }) });
  $("#exhibit-source").textContent = `Source: the challenge's ${map.name} map and rules${malfunctions.on ? `, breakdowns of seed ${malfunctions.seed}` : ""}; planner recorded in Python; ${[...ctx.verified.values()].every(Boolean) ? "scores match" : "a score differs from"} the Python runner.`;

  const run = () => runs.get(state.run);
  let lastUi = -1;
  let lastPanel = 0;

  function updateUi(force = false) {
    const r = run();
    const t = Math.min(Math.floor(state.t), r.steps);
    if (!force && t === lastUi) return;
    lastUi = t;
    kpis.update(r, t);
    let onMap = 0;
    for (let i = 0; i < r.frames.n; i += 1) if (r.frames.pos[t * r.frames.n + i] >= 0) onMap += 1;
    controls.setStep(t, r.steps, onMap);
    mapView.setSituation(situation(r, scenario, facts.get(state.run), t));
    $("#exhibit-caption").textContent = `The trains on ${map.name}'s network at step ${count(t)} of ${count(r.steps)}: the ${runById(state.run).label.toLowerCase()} run${malfunctions.on ? ", with malfunctions" : ""}`;
    const now = performance.now();
    if (force || !state.gliding || now - lastPanel > 180) {
      lastPanel = now;
      panel.set({ t });
    }
  }

  function setRun(id) {
    state.run = id;
    const r = run();
    if (state.t > r.steps) state.t = r.steps;
    controls.setRun(id, runs);
    mapView.setRun(r, { id, title: runById(id).title });
    panel.set({ run: id, t: Math.min(Math.floor(state.t), r.steps) });
    mapView.render(state.t, true);
    updateUi(true);
    remember();
  }

  function seek(t) {
    const r = run();
    state.t = Math.max(0, Math.min(r.steps, Number.isFinite(t) ? t : r.steps));
    mapView.render(state.t, true);
    updateUi();
    remember();
  }

  // A train picked on the map, in the trains table or in the events opens its timetable (the Trains
  // tab); one picked by a story moment or a step is only ringed on the map, so the story stays in view.
  function select(i, { keepTab = false } = {}) {
    state.selected = i;
    mapView.select(i);
    panel.set({ selected: i });
    if (i !== null && !keepTab && panel.active() !== "trains") panel.show("trains");
  }

  // ---- the map runs to a step's moment, then stops ------------------------------------------------
  let raf = 0;
  let glideEnd = null;
  function glideTo(target, then) {
    const from = state.t;
    const rate = Math.max(GLIDE_MIN_RATE, (target - from) / GLIDE_SECONDS);
    let last = performance.now();
    state.gliding = true;
    glideEnd = then;
    const frame = (now) => {
      if (!state.gliding) return;
      const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
      last = Math.max(last, now);
      state.t = Math.min(target, state.t + dt * rate);
      mapView.render(state.t);
      updateUi();
      if (state.t >= target) { finishGlide(); return; }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  }
  function finishGlide() {
    state.gliding = false;
    cancelAnimationFrame(raf);
    const then = glideEnd;
    glideEnd = null;
    then?.();
  }
  /** A click, a key or a drag by the person ends a glide where it stands. */
  function stopGlide() {
    if (!state.gliding) return;
    state.gliding = false;
    glideEnd = null;
    cancelAnimationFrame(raf);
    state.t = Math.floor(state.t);
    mapView.render(state.t, true);
    updateUi(true);
  }

  // ---- the story's steps -------------------------------------------------------------------------
  /**
   * Opens step i: its claim, the decision bar, the run and the moment it shows, the panel's tab. By
   * Next the map runs there from where it stands, within a few seconds, and stops; at once otherwise.
   */
  function openStep(i, { instant = false } = {}) {
    if (i < 0 || i >= steps.length) return;
    stopGlide();
    const s = steps[i];
    state.story = i;
    stepButtons.forEach((b, j) => {
      const li = b.parentElement;
      li.classList.toggle("vc-step--current", j === i);
      li.classList.toggle("vc-step--done", j < i);
      if (j === i) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
    });
    $("#claim").innerHTML = claimHtml(s);
    $("#claim-sub").innerHTML = marked(s.sub); // escaped, its proper names marked
    $("#relation").hidden = i !== 0;
    kpis.begin();
    writeTurn(s);
    panel.show(s.tab);
    select(s.train ?? null, { keepTab: true });
    const arrive = () => {
      state.t = s.t;
      mapView.render(state.t, true);
      updateUi(true);
      kpis.update(run(), Math.floor(state.t), { mark: true });
      markAway();
      remember();
    };
    const sameRun = s.run === state.run;
    if (!sameRun) { state.t = 0; setRun(s.run); }
    const glide = !instant && !prefersReducedMotion() && s.t > state.t;
    if (glide) glideTo(s.t, arrive);
    else arrive();
  }

  function writeTurn(s) {
    const last = s.index === steps.length - 1;
    $("#turn-title").textContent = s.decision ? "Your turn" : "Next";
    $("#turn-ask").textContent = s.turn;
    $("#btn-back").disabled = s.index === 0;
    const next = $("#btn-next");
    const secondary = $("#btn-secondary");
    if (s.decision) {
      next.replaceChildren(s.decision.primary);
      secondary.textContent = s.decision.secondary;
      secondary.hidden = false;
    } else {
      next.replaceChildren(s.next, icon("forward", 18));
      secondary.hidden = true;
    }
    next.dataset.last = String(last);
    $("#turn").dataset.decision = String(Boolean(s.decision));
  }

  $("#btn-next").addEventListener("click", () => {
    const s = steps[state.story];
    if (s.decision) switchMalfunctions(map, malfunctions.on, state, { storyOnly: true });
    else openStep(state.story + 1);
  });
  $("#btn-back").addEventListener("click", () => openStep(state.story - 1, { instant: true }));
  $("#btn-secondary").addEventListener("click", () => {
    // Leaving the breakdowns as they are changes no figure: the bar says so and stays.
    $("#turn-ask").textContent = malfunctions.on
      ? "The breakdowns stay on. The key figures above are the runs with them; switch them off at any time beside the runs."
      : "The breakdowns stay off, as in the challenge's runner. Switch them on at any time beside the runs.";
  });
  $("#away-back").addEventListener("click", () => openStep(state.story, { instant: true }));

  // The arrow keys and a presentation clicker (which sends them, or Page Up and Page Down) move
  // between the steps, except where a key already does something: a field, the slider, the tabs, a
  // radio group or an open dialog.
  document.addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const forward = e.key === "ArrowRight" || e.key === "PageDown";
    const backward = e.key === "ArrowLeft" || e.key === "PageUp";
    if (!forward && !backward) return;
    const el = document.activeElement;
    if (document.querySelector("dialog[open]")) return;
    if (el && el.closest("input, select, textarea, [role=tab], [role=tablist], [role=radiogroup], [role=slider], .vc-segmented")) return;
    // Inside the story panel and its tables the keys scroll, as they do anywhere else.
    if (el && el.closest("#panel-wrap, .vc-table-wrap")) return;
    e.preventDefault();
    if (forward && !steps[state.story].decision) openStep(state.story + 1);
    else if (backward) openStep(state.story - 1, { instant: true });
  });

  /** Says when the map shows something other than the step's moment, with the way back to it. */
  function markAway() {
    const s = steps[state.story];
    const t = Math.floor(state.t);
    const away = state.run !== s.run || t !== s.t;
    $("#away").hidden = !away;
    if (away) $("#away-text").textContent = state.run === s.run
      ? `The map shows step ${count(t)}; this step is about step ${count(s.t)}.`
      : `The map shows the ${runById(state.run).label.toLowerCase()} run; this step is about the ${runById(s.run).label.toLowerCase()} run.`;
  }

  // The map, run, step and story step on screen live in the address, so a moment can be shared as a
  // link (?map=koeln&run=baseline&step=228&story=2). Malfunctions only when they are on.
  let rememberTimer = 0;
  function remember() {
    clearTimeout(rememberTimer);
    rememberTimer = setTimeout(() => {
      const p = new URLSearchParams({ map: map.id });
      if (malfunctions.on) p.set("malfunctions", "on");
      p.set("run", state.run);
      p.set("step", String(Math.floor(state.t)));
      p.set("story", String(state.story + 1));
      for (const [key, value] of new URLSearchParams(location.search)) if (!p.has(key)) p.append(key, value);
      history.replaceState(null, "", `${location.pathname}?${p}`);
    }, 400);
  }

  // ---- the first view ----------------------------------------------------------------------------
  setRun(state.run); // every part learns the run on screen once, before the first step opens
  // ?story=N opens that step; ?run= and ?step= without it show that moment, the story on its first step.
  const storyParam = Number(params.get("story"));
  const wantRun = runList.some((r) => r.id === params.get("run")) ? params.get("run") : null;
  const wantStep = params.has("step") ? Number(params.get("step")) : NaN;
  if (Number.isInteger(storyParam) && storyParam >= 1 && storyParam <= steps.length) {
    openStep(storyParam - 1, { instant: true });
    if (wantRun && wantRun !== state.run) setRun(wantRun);
    if (Number.isFinite(wantStep) && Math.floor(wantStep) !== state.t) seek(wantStep);
  } else {
    openStep(0, { instant: true });
    if (wantRun || Number.isFinite(wantStep)) {
      if (wantRun) setRun(wantRun);
      if (Number.isFinite(wantStep)) seek(wantStep);
    }
  }
  markAway();
  // Switched on by the last step's decision: the figures it moved keep their values without
  // malfunctions, struck through in front of the new ones.
  if (malfunctions.on && normal && steps[state.story].decision && state.run === "optimized" && Math.floor(state.t) === run().steps) {
    kpis.was("score", score(normal.optimized));
    window.Vici?.figure?.("kpi-score");
  }

  boot.dataset.state = "done";
  document.documentElement.dataset.boot = "ready";
  setTimeout(() => boot.remove(), 400);

  // For tests and the curious: the runs as computed in this browser.
  window.dispatchLab = { map: map.id, malfunctions: malfunctions.on, malfunctionSeed: malfunctions.on ? malfunctions.seed : null, runs, state, scenario, steps, seek: (t) => { stopGlide(); seek(t); markAway(); }, setRun: (id) => { stopGlide(); setRun(id); markAway(); }, select, openStep, facts, F };
}

/** The steps in the band: a button per step; a click opens that step at once. Returns the buttons. */
function writeStepper(steps, onPick) {
  const ol = $("#stepper");
  ol.replaceChildren(...steps.map((s, i) => {
    const b = h("button", { type: "button", class: "vc-step__button", dataset: { step: String(i + 1) } },
      h("span", { class: "vc-step__marker" }, String(i + 1)), h("span", { class: "vc-step__label" }, s.label));
    b.addEventListener("click", () => onPick(i));
    return h("li", { class: "vc-step" }, b);
  }));
  return [...ol.querySelectorAll(".vc-step__button")];
}

/**
 * The map switch in the band: one radio per map, the one on screen checked. Another map loads that
 * map's page, its address naming the map (?map=frankfurt, ?map=koeln); its runs are simulated afresh,
 * and the story's step and the run on screen stay.
 */
function buildMapSwitch(current, getState, malfunctionsOn) {
  for (const input of document.querySelectorAll("#map-switch input[name=map]")) {
    const m = MAPS.find((x) => x.id === input.value);
    input.checked = m.id === current.id;
    input.addEventListener("change", () => {
      if (!input.checked || m.id === current.id) return;
      const st = getState();
      const p = new URLSearchParams({ map: m.id });
      if (malfunctionsOn) p.set("malfunctions", "on");
      p.set("story", String(st.story + 1));
      if (m.runs.includes(st.run)) p.set("run", st.run);
      location.assign(`${location.pathname}?${p}`);
    });
  }
}

/**
 * The Malfunctions switch (js/ui/controls.js) and the last step's decision: load the same map with the
 * challenge's malfunctions on or off (?malfunctions=on), at the run, step and story step on screen, so
 * a moment can be compared with and without breakdowns; the map's runs are simulated afresh.
 */
function switchMalfunctions(map, on, st, { storyOnly = false } = {}) {
  const p = new URLSearchParams({ map: map.id });
  if (!on) p.set("malfunctions", "on");
  // The decision opens its own step again, with its own moment; the switch keeps the moment on screen.
  if (!storyOnly) {
    p.set("run", st.run);
    if (Math.floor(st.t) > 0) p.set("step", String(Math.floor(st.t)));
  }
  p.set("story", String(st.story + 1));
  location.assign(`${location.pathname}?${p}`);
}

function showBanner(tone, title, text) {
  const el = h("div", { class: `vc-alert vc-alert--${tone} dl-banner`, role: "alert" },
    h("div", { class: "vc-alert__body" }, h("strong", { class: "vc-alert__title" }, title), h("p", {}, text)));
  $("#banners").appendChild(el);
}

start().catch((err) => {
  console.error(err);
  boot.dataset.state = "failed";
  say("Dispatch Lab could not start.");
  const d = $("#boot-detail");
  d.hidden = false;
  d.textContent = String(err && err.message ? err.message : err);
});
