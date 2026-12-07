// The story the page tells, step by step: the steps in the band's stepper, each with the run and the
// moment it shows, the panel's tab, its claim (one sentence, its figure marked), what the decision bar
// asks and where Next leads. Nothing here moves on by itself: a step opens on a click, a key or a
// clicker, and the page waits there (js/main.js). Every figure comes from the runs the engine
// simulated, the map and the leaderboard's figure (js/maps.js); nothing is typed in.
// Pure: no DOM, so the build (tools/build-page.mjs) and the tests run it in Node.js.

import { count, points, score } from "./format.js";

/** The step a run stands still at: its last step (the score is final there). */
const end = (facts) => facts.steps;

/**
 * The story's steps. ctx: { map, facts: { baseline, optimized } (js/story.js runFacts), runs (Map of
 * simulated runs), malfunctions: { on, seed }, normal: { baseline, optimized } (the Python runner's
 * scores without malfunctions, when they are on) }.
 * Each step: { id, label, run, t, tab, train, claim: { before, mark, after }, sub, turn, next, decision }.
 */
export function storySteps({ map, facts, runs, malfunctions = { on: false }, normal = null }) {
  const b = facts.baseline;
  const o = facts.optimized;
  const bScore = runs.get("baseline").score;
  const oScore = runs.get("optimized").score;
  const best = map.leaderboard;
  const M = malfunctions.on;
  const withBreakdowns = M ? ", with the challenge's breakdowns on" : "";
  const sub = M
    ? `Trains break down at random here, as with the challenge's malfunctions on (seed ${malfunctions.seed}); both runs meet the same breakdowns. Simulated and scored in your browser with the challenge's rules.`
    : `A simulation of the T-Brain Mobility Challenge on its ${map.name} map: the challenge's baseline and a planner, scored in your browser with the challenge's own rules.`;

  // Step 2 shows where the baseline goes wrong: its gridlock where it jams, else its first collision.
  const jam = b.gridlockFrom !== null
    ? {
      label: "The baseline jams",
      t: b.gridlockFrom,
      claim: { before: `From step ${count(b.gridlockFrom)} the baseline is stuck: `, mark: `${count(b.stuck)} trains`, after: " block each other for good." },
      sub: "The baseline sends every train the shortest way and never lets one wait, so trains run into each other and none can give way.",
      turn: "Nothing moves on the network from here to the end. Next shows what that costs."
    }
    : {
      label: "The baseline collides",
      t: b.firstCollision ? b.firstCollision.step : 0,
      train: b.firstCollision ? b.firstCollision.train : null,
      claim: { before: "The baseline's trains collide ", mark: `${count(b.collisions)} times`, after: ": none of them ever waits for another." },
      sub: "The baseline never lets a train wait: each collision holds a train back, and its timetable slips.",
      turn: "Next shows what the collisions cost."
    };

  const ratio = Math.abs(bScore) / Math.abs(best);
  const vsBest = oScore - best;
  const allThrough = o.arrived === o.n && o.collisions === 0;

  const steps = [
    {
      id: "challenge",
      label: "The challenge",
      run: "baseline",
      t: 0,
      tab: "story",
      claim: { before: `${count(b.n)} trains must serve `, mark: `${count(b.stops)} stops`, after: ` on ${map.name}'s rail network, on time and without getting in each other's way.` },
      sub,
      turn: `First, the challenge's own baseline dispatches the trains${withBreakdowns}.`,
      next: `Next: ${jam.label.toLowerCase()}`
    },
    {
      id: "jam",
      label: jam.label,
      run: "baseline",
      t: jam.t,
      train: jam.train ?? null,
      tab: "story",
      claim: jam.claim,
      sub: jam.sub,
      turn: jam.turn,
      next: "Next: the baseline's score"
    },
    {
      id: "baseline-score",
      label: "Its score",
      run: "baseline",
      t: end(b),
      tab: "score",
      claim: { before: "The baseline loses ", mark: `${points(bScore)} points`, after: `, ${points(ratio)} times the ${count(Math.abs(best))} the best entry loses.` },
      sub: "Points go for every step a train is late, every stop it misses, every step it leaves too early and every collision; the Score tab breaks the total down.",
      turn: "Next, the same trains under a planner that books every train's route, stops and timing before the first step.",
      next: "Next: the planner"
    },
    {
      id: "planner",
      label: "The planner",
      run: "optimized",
      t: o.lastArrival ?? end(o),
      tab: "story",
      claim: allThrough
        ? { before: "The planner gets ", mark: `all ${count(o.n)} trains`, after: ` to their destination by step ${count(o.lastArrival)}, without a collision.` }
        : { before: "The planner gets ", mark: `${count(o.arrived)} of ${count(o.n)} trains`, after: ` to their destination, with ${count(o.collisions)} collisions.` },
      sub: "The planner books every train's route, its stops and its timing together before the first step, so that no train blocks another.",
      turn: "Next shows its score against the best entry on the challenge's leaderboard.",
      next: "Next: against the best"
    },
    {
      id: "best",
      label: "Against the best",
      run: "optimized",
      t: end(o),
      tab: "score",
      claim: vsBest >= 0
        ? { before: "The planner scores ", mark: score(oScore), after: `, ${points(vsBest)} points better than the best entry's ${count(best)}.` }
        : { before: "The planner scores ", mark: score(oScore), after: `, ${points(vsBest)} points short of the best entry's ${count(best)}.` },
      sub: `The best entry's ${count(best)} is the top of the challenge's leaderboard; a score nearer zero is better.`,
      turn: M ? "Next, your turn: switch the breakdowns off again and compare." : "Next, your turn: let trains break down at random, as the challenge can.",
      next: "Next: your turn"
    },
    M
      ? {
        id: "breakdowns",
        label: "Your turn",
        run: "optimized",
        t: end(o),
        tab: "score",
        claim: oScore >= best
          ? { before: "With breakdowns the planner scores ", mark: score(oScore), after: `, still ${points(oScore - best)} points better than the best.` }
          : { before: "With breakdowns the planner scores ", mark: score(oScore), after: `, ${points(best - oScore)} points short of the best.` },
        sub: `The best entry's ${count(best)} is the top of the challenge's leaderboard; a score nearer zero is better.`,
        turn: `Switch the breakdowns off? Both runs are simulated again without them: Score goes back to ${normal ? score(normal.optimized) : "the score without them"}.`,
        decision: { primary: "Switch malfunctions off", secondary: "Keep them on" }
      }
      : {
        id: "breakdowns",
        label: "Your turn",
        run: "optimized",
        t: end(o),
        tab: "score",
        claim: { before: "Would the planner still beat ", mark: count(best), after: " if trains broke down at random?" },
        sub: "The challenge's runner can switch on malfunctions: trains then stop at random for a while, and every plan has to cope.",
        turn: "Switch on the challenge's malfunctions? Trains then break down at random, the same breakdowns in both runs, and every key figure is worked out again.",
        decision: { primary: "Switch malfunctions on", secondary: "Leave them off" }
      }
  ];
  return steps.map((s, i) => ({ ...s, index: i, number: i + 1 }));
}

/** The step's claim as plain words (for tests and the document's title). */
export const claimText = (s) => `${s.claim.before}${s.claim.mark}${s.claim.after}`;
