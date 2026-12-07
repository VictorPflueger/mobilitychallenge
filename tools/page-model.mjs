// The page's model in Node.js, as js/main.js builds it in the browser: one map's scenario, its runs
// simulated by the page's own engine (with or without the challenge's malfunctions), the runs' facts,
// the guide's facts and the story's steps. tools/build-page.mjs writes the page's static parts from it,
// and the tests read it (tests/guide.mjs, tests/steps.mjs).
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadScenario, balancedPenalties } from "../js/engine/env.js";
import { simulate } from "../js/sim.js";
import { describe } from "../js/network.js";
import { guideFacts } from "../js/guide-content.js";
import { RUNS } from "../js/runs.js";
import { mapById } from "../js/maps.js";
import { OrderedController } from "../js/controllers/ordered.js";
import { ReplayController } from "../js/controllers/replay.js";
import { runFacts } from "../js/story.js";
import { scoreFloor } from "../js/floor.js";
import { storySteps } from "../js/steps.js";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const json = (rel) => JSON.parse(readFileSync(path.join(ROOT, rel), "utf8"));

/** The model of one map: id "koeln" or "frankfurt"; malfunctionsOn as ?malfunctions=on. */
export function pageModel(id, malfunctionsOn = false) {
  const map = mapById(id);
  const dir = `data/${id}`;
  const data = json(`${dir}/${map.file}`);
  const full = json(`${dir}/reference.json`);
  const plan = json(`${dir}/${malfunctionsOn ? "planner_actions_malfunctions.json" : "planner_actions.json"}`);
  const draws = malfunctionsOn ? json(`${dir}/malfunctions.json`) : null;
  const reference = malfunctionsOn ? { ...full, runs: full.malfunctions.runs, normal: { runs: full.runs } } : full;
  const scenario = loadScenario(data);
  const network = describe(data, map);
  const runList = RUNS.filter((r) => map.runs.includes(r.id));
  const runs = new Map(runList.map((r) => [r.id, simulate(scenario, r.id === "baseline" ? new OrderedController() : new ReplayController(plan, r.id),
    { bookings: reference.runs[r.id]?.bookings || [], malfunctions: malfunctionsOn ? draws.draws : null })]));
  const malfunctions = malfunctionsOn ? { on: true, seed: draws.seed } : { on: false };
  const floor = scoreFloor(scenario, balancedPenalties(scenario.maxSteps));
  const facts = Object.fromEntries([...runs].map(([rid, r]) => [rid, runFacts(r, scenario)]));
  const F = guideFacts({ map, runList, scenario, network, runs, floor, malfunctions, reference });
  const normal = malfunctionsOn ? Object.fromEntries(Object.entries(full.runs).map(([k, v]) => [k, v.reward])) : null;
  const steps = storySteps({ map, facts, runs, malfunctions, normal });
  return { map, data, scenario, network, runList, runs, reference, malfunctions, floor, facts, F, steps, normal };
}
