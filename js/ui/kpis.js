// The four key figures at the top right, Vici's vc-stat tiles in a vc-figures row (index.html): the
// score at the step on screen, the run's final score against the best entry on the challenge's
// leaderboard (js/maps.js: a figure from the project brief, the same on both maps), the trains that
// reached their destination and the stops served with a real stop. While the map moves inside a step
// they follow it quietly; when a step of the story opens, every figure that moved is set through
// Vici.figure(), which draws the highlighter across it, so the room sees which figure the step moved.
// The guide's How it works chapter explains each one (js/guide-html.js).

import { count, score, signed } from "../format.js";
import { STATE } from "../engine/env.js";

const $ = (id) => document.getElementById(id);

/** The values the tiles show for run at step t: { score, best, trains, stops }, each { value, unit, note }. */
export function kpiValues(run, t, scenario, leaderboard) {
  const f = run.frames;
  const n = f.n;
  const last = t >= run.steps;
  const diff = run.score - leaderboard;
  let arrived = 0;
  let onTime = 0;
  for (let i = 0; i < n; i += 1) {
    if (f.state[t * n + i] === STATE.DONE) {
      arrived += 1;
      if (f.lateBy[t * n + i] === 0) onTime += 1;
    }
  }
  let total = 0;
  let served = 0;
  let passed = 0;
  run.timetable.forEach((tt, i) => {
    const a = scenario.agents[i];
    for (let k = 1; k < a.waypoints.length - 1; k += 1) {
      total += 1;
      if (tt.stopped[k] !== null && tt.stopped[k] <= t) served += 1;
      else if (tt.departed[k] !== null && tt.departed[k] <= t) passed += 1;
    }
  });
  return {
    score: { value: score(f.total[t]), unit: "", note: last ? `final, after ${count(run.steps)} steps` : `at step ${count(t)}; final ${score(run.score)}`, tone: "" },
    best: { value: signed(diff), unit: "", note: `final ${score(run.score)} against ${count(leaderboard)}`, tone: diff >= 0 ? "success" : "danger" },
    trains: { value: count(arrived), unit: `of ${count(n)}`, note: arrived ? `${count(onTime)} of them on time` : last ? "none reached its destination" : "none yet", tone: last ? (arrived === n ? "success" : "danger") : "" },
    stops: { value: count(served), unit: `of ${count(total)}`, note: passed ? `${count(passed)} passed without stopping` : last && served < total ? `${count(total - served)} not served` : "with a real stop", tone: last ? (served === total ? "success" : "danger") : "" }
  };
}

/** ctx: { map } (js/maps.js). */
export function createKpis({ map, scenario }) {
  const ids = ["score", "best", "trains", "stops"];
  const shown = Object.fromEntries(ids.map((id) => [id, null]));
  // What the tiles showed when the step on screen opened: Next may glide the map to the step's moment,
  // and the tiles follow quietly, so a figure the step moved is told by comparing with these.
  let before = { ...shown };

  function write(id, v, { mark }) {
    const tile = $(`kpi-${id}`);
    const valueEl = $(`kpi-${id}-value`);
    const note = $(`kpi-${id}-sub`);
    const key = `${v.value}|${v.unit}`;
    const moved = mark ? before[id] !== null && before[id] !== key : shown[id] !== null && shown[id] !== key;
    // A value struck through by a decision belongs to the moment it was set at; any other value drops it.
    if (shown[id] !== key) valueEl.querySelector(".vc-stat__was")?.remove();
    if (shown[id] !== key || (mark && moved)) {
      // the number, and its unit in Vici's vc-stat__unit after it
      let unit = valueEl.querySelector(".vc-stat__unit");
      if (v.unit && !unit) { unit = document.createElement("span"); unit.className = "vc-stat__unit"; valueEl.append(unit); }
      if (!v.unit && unit) { unit.remove(); unit = null; }
      if (unit) unit.textContent = v.unit;
      if (mark && moved && window.Vici?.figure) window.Vici.figure(tile, v.value);
      else {
        for (const c of [...valueEl.childNodes]) if (c !== unit) c.remove();
        valueEl.insertBefore(document.createTextNode(v.value), unit);
        tile.removeAttribute("data-vc-changed");
      }
      shown[id] = key;
    }
    if (note.textContent !== v.note) note.textContent = v.note;
    tile.dataset.tone = v.tone;
  }

  /**
   * run: a simulated run; t: the step on screen. mark: true when a step of the story has just opened,
   * so the figures it moved take the highlighter; false while the map moves or the person scrubs.
   */
  function update(run, t, { mark = false } = {}) {
    const values = kpiValues(run, t, scenario, map.leaderboard);
    for (const id of ids) write(id, values[id], { mark });
    if (mark) before = { ...shown };
  }

  /** A step of the story opens: the figures on screen now are what its moved figures are told against. */
  function begin() { before = { ...shown }; }

  /** Strikes a figure's earlier value through in front of the new one (s.vc-stat__was), as a decision moved it. */
  function was(id, text) {
    const valueEl = $(`kpi-${id}-value`);
    let s = valueEl.querySelector(".vc-stat__was");
    if (!text) { s?.remove(); return; }
    if (!s) { s = document.createElement("s"); s.className = "vc-stat__was"; valueEl.prepend(s); }
    s.textContent = text;
  }

  return { update, was, begin };
}
