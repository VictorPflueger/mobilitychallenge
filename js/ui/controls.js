// The bar under the map, inside Exhibit 1: which run is on screen, whether the challenge's
// malfunctions are on, and the steps of the simulation (to the first, one back, one on, to the last,
// and the timeline). Every move is a click, a key or a drag by the person: there is no Play, no speed
// and nothing that steps on by itself (Vici's rule, components/guide.html#no-auto-advance). The run
// switch is Vici's segmented control, the Malfunctions switch Vici's switch.

import { h, withTooltip } from "../dom.js";
import { icon } from "../icons.js";
import { count } from "../format.js";

/**
 * runList: the runs of the map on screen (js/runs.js entries, in their order). malfunctions: whether
 * they ran with the challenge's malfunctions on (and the seed); handlers.onMalfunctions switches.
 */
export function createControls(root, runList, handlers, malfunctions = { on: false }) {
  // Run switch: one radio per run, by name (its score is in the key figures above).
  const runInputs = new Map();
  const runSwitch = h("div", { class: "vc-segmented dl-run-switch", role: "radiogroup", "aria-label": "Run on screen", dataset: { runs: String(runList.length) } },
    runList.map((r) => {
      const input = h("input", { type: "radio", name: "run", value: r.id });
      input.addEventListener("change", () => { if (input.checked) handlers.onRun(r.id); });
      runInputs.set(r.id, input);
      return h("label", { dataset: { run: r.id } }, input, h("span", {}, h("span", { class: "dl-run-swatch", "aria-hidden": "true" }), h("span", { class: "dl-run-name" }, r.label)));
    }));

  // The Malfunctions switch: on while the runs on screen have the challenge's malfunctions. It loads
  // the same map with them on or off, at the same run and step (js/main.js).
  const malfInput = h("input", { type: "checkbox", role: "switch", id: "switch-malfunctions", "aria-describedby": "malf-note" });
  malfInput.checked = malfunctions.on;
  malfInput.addEventListener("change", () => handlers.onMalfunctions?.());
  const malfSwitch = h("div", { class: "dl-malf" },
    h("label", { class: "vc-switch" }, malfInput, " Malfunctions"),
    h("span", { class: "vc-visually-hidden", id: "malf-note" },
      malfunctions.on ? `On: trains break down at random, as with the challenge's malfunctions (seed ${malfunctions.seed}).` : "Off, as in the challenge's runner. Switched on, trains break down at random, as with the challenge's malfunctions."));

  // The simulation's steps: each button moves the map once per press.
  const iconButton = (name, label, fn, id) => {
    const b = h("button", { class: "vc-icon-button vc-icon-button--sm", type: "button", id }, icon(name, 18));
    b.addEventListener("click", fn);
    return withTooltip(b, label);
  };
  const steppers = h("div", { class: "dl-steppers", role: "group", "aria-label": "Steps of the simulation" },
    iconButton("toStart", "To the first step", () => handlers.onSeek(0), "btn-start"),
    iconButton("back", "One step back", () => handlers.onStep(-1), "btn-step-back"),
    iconButton("forward", "One step on", () => handlers.onStep(1), "btn-step-on"),
    iconButton("toEnd", "To the last step", () => handlers.onSeek(Infinity), "btn-end"));

  // Timeline: the step on screen, by drag or by the arrow keys on the slider.
  const stepLabel = h("span", { class: "dl-step-label", id: "step-label" }, "");
  const slider = h("input", { class: "vc-slider dl-timeline", type: "range", min: "0", max: "1", step: "1", value: "0", id: "timeline", "aria-label": "Step of the simulation on screen" });
  slider.addEventListener("input", () => handlers.onSeek(Number(slider.value), { fromSlider: true }));
  const timeline = h("div", { class: "dl-timeline-wrap" }, stepLabel, slider);

  root.append(h("div", { class: "dl-control-group" }, runSwitch, malfSwitch), steppers, timeline);

  function setRun(id) {
    for (const [rid, input] of runInputs) input.checked = rid === id;
  }

  /** t: the step on screen; steps: the run's last step; onMap: the trains on the network at t. */
  function setStep(t, steps, onMap) {
    slider.max = String(steps);
    if (Number(slider.value) !== t) slider.value = String(t);
    slider.style.setProperty("--vc-slider-value", String(steps ? t / steps : 0));
    slider.setAttribute("aria-valuetext", `Step ${count(t)} of ${count(steps)}`);
    stepLabel.replaceChildren("Step ", h("strong", {}, count(t)), ` of ${count(steps)}`, h("span", { class: "dl-on-map" }, ` · ${count(onMap ?? 0)} on the map`));
  }

  return { setRun, setStep };
}
