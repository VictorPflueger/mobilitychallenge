# Dispatch Lab: T-Brain Mobility Challenge

Dispatch Lab runs the T-Brain Mobility Challenge in the browser, on two of its maps: Köln, with 36 trains and 108 timetabled stops, and Neu-Frankfurt, with 19 trains and 59 stops. Each is simulated and scored step by step under the challenge's baseline and a planner, and measured against the leaderboard's current best of −37,374, a figure from the project brief. The challenge comes from Deutsche Telekom's Group Technology and T-Systems International, for the Deutsche Telekom data scientist community, and is built on the Flatland railway simulator.

The page is an exhibit in six steps: the challenge, the baseline's jam, its score, the planner, the planner against the best, and a decision (switch the challenge's malfunctions on, or leave them off). It opens on Köln; a switch in the band changes the map, and each map has its own runs, guide and story. **Malfunctions**, a switch beside the runs, shows both runs again with the challenge's malfunctions on: trains break down at random, the same breakdowns in both runs, as the challenge's loader makes them when asked. Nothing moves on by itself: a step opens on a click, a key or a clicker, and the page waits there. A guide, How it works, explains the challenge to someone who has never heard of it, explains every key figure and ends in a timed presenter's script: it opens once per browser tab, and any time from the band.

**Live:** https://victorpflueger.github.io/mobilitychallenge/ (Köln; Neu-Frankfurt: `?map=frankfurt`)

**Version 2.0.0**, rebuilt on Vici 2.0, Victor Pflüger's design system, copied unchanged from ViciDesign at commit `bc5a0e6c168528a2f8efdf2c28bbffa9fde5f235` (Vici's package version 2.0.0), in a light and a dark theme. Static website on the `gh-pages` branch, no backend, nothing loaded from other sites; the page needs no build step (`tools/build-page.mjs` writes Köln's claim and guide into `index.html` ahead of time, so they read without JavaScript). The challenge itself (Python, flatland-rl) lives on `main`, which this branch leaves untouched. `DEMO_SCRIPT.md` is the presenter's script.

---

## What it shows

**The guide**, How it works, in eight short chapters, told on the map on screen: the challenge (get every train through a busy rail hub, on time, for as few penalty points as possible), the network (a railway made of grid cells, with the real map drawn small), the timetables (every train has a window at each station, with a real example), the decisions (one command per train per step, and what happens when trains meet), the score (the penalties and what they cost, as the challenge's code sets them for the map, when they count, and the best score any dispatcher can reach there), the results, and how to present the page in seven minutes. Every figure in it but the leaderboard's, which comes from the brief, is computed from the scenario, the challenge's rules or the runs, and all of them are checked (`tests/guide.mjs`).

**The story** runs along the band's stepper, six steps per map. Each step has a claim with its figure marked, the four key figures (score, against the best, trains arrived, stops served) for the run and step on screen, the network map as Exhibit 1 with its source line, and a decision bar that says what comes next. **Next** glides the map to the step's moment in at most four seconds and stops there; a click on the stepper, Back and reduced motion jump at once. The last step asks the decision: "Switch malfunctions on" turns the challenge's malfunctions on, "Leave them off" keeps the page as it is. Between steps the map can be stepped and sought by hand (one step back or forward, or the slider), and either run picked; every train moves at its own speed, and a standing train stays at the centre of its cell. With malfunctions on, a broken-down train is drawn hatched. Under the tracks, the grid of square cells the railway is laid out on shows faintly; **Grid**, beside the map's views, switches it off and on for the page on screen. **The Story tab**, open first, tells each run in a few moments worth watching (the first collision, the gridlock, the longest wait, the first stop served, the last arrival …), each of which jumps to its step and rings its train on the map, and says why the run scores what it scores. A line under the map's title says what is going on at the step on screen: a gridlock, trains held back, trains waiting at their entry, all trains arrived. The other tabs hold the score's breakdown and its course, the timetable each train actually ran, a log of events that jumps to its step, and the method. The map, the story's step, the run and the step of the simulation live in the address, so a moment can be shared as a link, e.g. `?map=koeln&story=2` (the baseline's jam), `?map=frankfurt&run=baseline&step=600` or `?map=koeln&run=optimized&step=400`; the address always names the map, and one that names none opens Köln. With malfunctions on it says so too: `?map=koeln&malfunctions=on&story=6`. The page keeps nothing in the browser but Vici's own two marks: the theme chosen and that the guide was seen in this tab.

The score is the sum of penalties, so zero is perfect. The challenge scales its penalties to the length of the map's episode, so the two maps' scores cannot be compared with each other.

### Neu-Frankfurt: three scores

The challenge's default map, the one its runner loads: 19 trains, 59 stops, 1,248 steps.

| Run | Score | What it is | Trains arrived | Stops served |
|---|---:|---|---:|---:|
| Baseline | −74,022.6 | `OrderedController`, the challenge's default: every train takes the shortest branch towards its destination and never waits, neither for other trains nor at its stations | 7 / 19 | 0 / 59 |
| Current best | −37,374 | The leaderboard's figure, from the project brief, and the target to beat; the page shows the same figure on both maps. The entry's code is not public, so it is not simulated here | — | — |
| Optimized | −1,014.0 | `PlannerController v2`: plans every train through all its stops in time and space before the first step, so no two trains ever want the same cell, then improves the plan train group by train group. On this map it gives the first version's plan, action for action | 19 / 19 | 59 / 59 |

**No dispatcher can score better than −944 on this map.** The two S-Bahns of the airport loop (S FF Hbf FF 1 and 2) cannot keep their timetables even on empty track, at full speed and without halting: each reaches its stops and its destination too late to lose fewer than 472 points. `tools/score_floor.py` computes this bound on flatland's own rail (and checks the timing it assumes in every recorded run), `js/floor.js` computes it in the browser, and `tests/guide.mjs` holds the two together. The optimized run is 70 points above the bound.

Where the points go, as the Score tab breaks them down (checked term by term against the Python reward function):

| Penalty | Baseline | Optimized |
|---|---:|---:|
| Collisions (936 × speed) | 44 → −33,040.8 | — |
| Stops never reached (499.2 each) | 32 → −15,974.4 | — |
| Stops passed without stopping (499.2 each) | 27 → −13,478.4 | — |
| Trains not arrived by the end (their remaining delay) | 12 → −11,529.0 | — |
| Late at stops (0.5 per step) | — | 16 → −654.0 |
| Late at the destination (1 per step) | — | 2 → −360.0 |
| **Score** | **−74,022.6** | **−1,014.0** |

### Köln: three scores

The larger of the two maps the challenge's final ran on (T-Systems' whitepaper, October 2026), and the one the page opens on: 36 trains, 108 stops, 1,710 steps, sixteen stations around a hub (Stop 14) where 12 of the 16 lines meet. Its file never names Köln; its line names mention only Essen and Frankfurt, so the other stations keep their numbers.

| Run | Score | What it is | Trains arrived | Stops served |
|---|---:|---|---:|---:|
| Baseline | −270,672.75 | `OrderedController`, as on Neu-Frankfurt. 163 collisions; from step 228 on, 16 trains block each other and nothing moves again | 20 / 36, 6 of them as they enter | 4 / 108 |
| Current best | −37,374 | The same figure as on Neu-Frankfurt: the leaderboard's, from the project brief, and the target to beat. Not simulated | — | — |
| Optimized | −27,655.25 | `PlannerController v2`, run on this map through the challenge's runner (about seven and a half minutes of search). Every train departs and arrives, without a collision; the six S-Bahn loops are done as they enter, as on any run | 36 / 36, 6 of them as they enter | 72 / 108 |

The page rounds both scores to one decimal: −270,672.8 and −27,655.3.

**No dispatcher can score better than −25,010.5 on Köln.** The six S-Bahn loops (S clock 1–3, S counter 1–3) start on the cell that is their destination, and flatland finishes such a train in the step it enters: its six stops are lost, 684 points each, 4,104 per train and 24,624 in all. Six local trains (RB süd 1–3, RB nord 1–3) cannot keep their timetables even on empty track, at full speed and without halting, and lose at least 386.5 points between them. The optimized run is 2,644.75 points above the bound: the loops lose their 24,624, and the other 30 trains 3,031.25, where the bound allows them 386.5. Of these, 3,001.5 are for arriving late at stops and at their destinations. The other 29.75 come from two of the three stops booked in Python's hash order (below): booked at the platform they share with the first call, RB nord2's and RB nord3's second calls at Stop 2 count as left 10 and 7 steps before that call's earliest departure, although both trains stopped for those calls on platforms of their own and did not leave them early. No train leaves a stop early, and every stop of those 30 trains is served.

**Three stops are booked in Python's hash order.** RB nord1, RB nord2 and RB nord3 call at Stop 2 twice, and the timetable lists five of the same eight platforms for both calls. In the optimized run each of them serves its first call at one of those shared platforms and its second at a platform listed only for the second call, both with a real stop. The challenge's reward function (`rewards_fix.py`) books a stop at `list(set(listed) & set(arrivals))[0]`; flatland's `Waypoint` is an attrs class whose hash is salted per process, so for the second call the booking falls on either platform depending on `PYTHONHASHSEED`. CPython builds that intersection by walking the smaller set, here the call's listed platforms, and adds the matches in that order; the three calls list the same platforms in the same order and the trains stood on the same two, so one interpreter books all three alike. The run therefore has exactly two possible scores: −27,655.25 with all three booked at the shared platform (they cost 0, 17.5 and 12.25 points there), and −27,655.0 with all three at their own (8, 1 and 20.5, for arriving late). The hash seed moves the score by a quarter of a point. Replayed under seeds 0 to 11, the run scored exactly these two: −27,655.25 under seeds 0–2, 6–8, 10 and 11, −27,655.0 under seeds 3–5 and 9. The page shows it as scored under `PYTHONHASHSEED=0`, −27,655.25: `tools/export_fixtures.py` records the seed and, for every such stop, the platform Python booked and what each platform the train stood on would add (`hash_seed` and `runs.<run>.bookings` in `data/koeln/reference.json`), and asserts that the intersection walks the listed platforms; the page's engine books those stops where Python did, and the page works out the two scores from the record and the scenario (`js/hashorder.js`). The Method tab says all this; the Score and Story tabs, where the two early departures appear, and the trains' timetables point to it.

Where the points go on Köln:

| Penalty | Baseline | Optimized |
|---|---:|---:|
| Collisions (1,282.5 × speed) | 163 → −177,626.25 | — |
| Stops never reached (684 each) | 67 → −45,828.0 | 36 → −24,624.0 |
| Stops passed without stopping (684 each) | 37 → −25,308.0 | — |
| Trains not arrived by the end (their remaining delay) | 16 → −21,875.0 | — |
| Late at stops (0.5 per step) | 4 → −35.5 | 25 → −1,895.5 |
| Leaving a stop early (1.75 per step) | — | 2 → −29.75 |
| Late at the destination (1 per step) | — | 8 → −1,106.0 |
| **Score** | **−270,672.75** | **−27,655.25** |

### Malfunctions: the switch beside the runs

The challenge's loader can switch malfunctions on (`scenario_loader.load(..., use_malfunctions=True)`); its runner and the leaderboard run without them, and its final ran with fixed disruptions of its own (T-Systems' whitepaper, October 2026), which are not public. With the switch on, the page shows both runs of the map with the loader's malfunctions: in every step every train breaks down with a probability of 3.9 % (1 − e^−0.04), unless it is broken down already, and then stands for 3 to 11 steps. A breakdown has no penalty of its own; it costs the delays and lost stops it causes. The draws come from flatland's random generator, which the loader seeds from the system; the page's runs seed it with 1 (`env._seed(1)`, fixed before any result was seen), and since flatland draws for every train in every step whatever the trains do, both runs meet the same breakdowns. The switch loads the same map at the same run and step, so a moment can be compared with and without them.

| Map, seed 1 | Baseline | Optimized | Without malfunctions (optimized) |
|---|---:|---:|---:|
| Köln | −250,457.5: 16 of 36 arrive, 159 collisions, gridlock | −34,999.0: 36 of 36 arrive, no collision, 72 of 108 stops (the other 36 are the six loops') | −27,655.25 (× 1.27) |
| Neu-Frankfurt | −80,766.5: 5 of 19 arrive, 53 collisions, gridlock | −3,192.5: 19 of 19 arrive, no collision, 59 of 59 stops | −1,014.0 (× 3.15) |

The optimized run under malfunctions is `PlannerController v2` as it ran through the challenge's runner with that seed: it plans before the first step, as without malfunctions, and from the first breakdown on (step 1 on both maps) follows its plan in a safe mode: every train keeps its planned route and the planned order of trains through every cell, enters a cell only once the trains planned before it have left it, stops where its plan stops and never leaves early. The browser replays its actions and the generator's draws; it cannot repeat numpy's random generator, so the draws are recorded in Python (`data/<map>/malfunctions.json`), like the plan.

**The test over many seeds** (`tools/malfunction_test.py`, `data/<map>/malfunction_test.json`, summarised in the Method tab): the optimized run on seeds 1 to 100, the baseline on 1 to 20, through the challenge's runner.

| Map | Optimized, 100 seeds | Baseline, 20 seeds |
|---|---|---|
| Köln | every train arrives on every seed, no collision on any; −35,899.5 to −32,282.5, median −34,167.0; beats −37,374 on all 100 | 14 to 22 of 36 arrive, collisions on every seed; −290,331.25 to −223,473.0 |
| Neu-Frankfurt | every train arrives on every seed, no collision on any; −5,260.5 to −2,186.0, median −3,766.75; beats −37,374 on all 100 | 2 to 9 of 19 arrive, collisions on every seed; −106,277.2 to −72,084.8 |

Seed 1, the page's, was fixed before any result was seen; from the best, it is the 89th of Köln's 100 seeds for the optimized run and the 20th of Neu-Frankfurt's. Against the runs without malfunctions, the breakdowns cost the optimized run 4,627.25 to 8,244.25 points on Köln (median 6,511.75) and 1,172.0 to 4,246.5 on Neu-Frankfurt (median 2,752.75): it holds every train to its planned order through every cell, so trains queue behind a broken-down one, and on Köln a train reaches its destination up to 839 steps after its latest arrival. Köln's optimized run books three stops in Python's hash order (below) under malfunctions too, and there the two bookings differ by 151 points: −34,999.0 as shown (`PYTHONHASHSEED=0`), −35,150.0 with the other.

## How it works

```
 data/frankfurt/, data/koeln/   one folder per map:
   <the map's file>             the challenge's map, byte for byte (rail grid, stations,
                                timetable, trains): neufrankfurt_19agents.json, kk_36agents.json
   planner_actions.json         the optimized run's actions: PlannerController v2's plan
   planner_actions_malfunctions.json   the same with malfunctions on (seed 1)
   malfunctions.json            the malfunctions' seed and the generator's draws: which train breaks
                                down at which step, for how long
   malfunction_test.json        both runs with malfunctions over many seeds (tools/malfunction_test.py)
   reference.json               the Python runner's scores, which the page checks against; the hash
                                seed they were scored under, and the stops a run booked in Python's
                                hash order (where Python booked each, what each platform would add);
                                the same for the runs with malfunctions, under "malfunctions"
 js/maps.js                     the maps (Köln the default): files, runs, the leaderboard's figure,
                                station names, views
            │
            ▼
 js/engine/   flatland-rl 4.2.2's RailEnv.step in JavaScript, line by line: speed counter,
              state machine, motion check (conflicts, swaps, deadlocks), level-free crossings,
              distance maps, malfunctions (the generator's recorded draws); the challenge's reward
              rules (rewards_fix.py, scaled "balanced" to the map's episode); CPython's sum(), set
              order and round() where flatland's results depend on them
 js/controllers/   ordered.js (baseline, live), replay.js (optimized: recorded actions)
            │
            ▼
 js/sim.js    runs a controller through the engine once, keeps every step's state, the score's
              terms, the timetable as run and the events; js/glide.js, where the map draws each
              train between steps
            │
            ▼
 js/story.js, js/guide-content.js   a run's facts and moments, the guide's chapters: text and
                                    figures computed from the scenario, the rules and the runs
            │
            ▼
 js/steps.js  the story's six steps: claim, figure, run, moment, tab, decision bar
            │
            ▼
 js/ui/       map (SVG on a grid of square cells), key figures, controls, Story/Score/Trains/
              Events/Method, the guide's chapters and their drawings; Vici's vici.js runs the
              band, the stepper's keys, the guide dialog and the theme
```

When the page opens it reads the map from the address (`?map=frankfurt` or `?map=koeln`; Köln without one, or with one it does not know) and whether malfunctions are on (`malfunctions=on`), simulates that map's two runs itself (well under a second on either map) and shows "same score as the Python runner" next to each score that matches the map's `reference.json` to the last digit; a banner would say so if one did not. The baseline runs live in the browser. The optimized run replays recorded actions: `PlannerController v2` plans them in Python before the first step, and the browser's engine then simulates and scores those actions like any other; the few stops the Python run booked in hash order it books where `reference.json` says Python did (see Köln above). The map switch loads the other map's page, its address naming the map, and keeps the run on screen.

## Run it locally

The page uses JavaScript modules, which browsers load only over http, not from a file opened directly. From this folder:

```
python3 -m http.server 8000
```

and open http://localhost:8000/ (Köln; Neu-Frankfurt: http://localhost:8000/?map=frankfurt). Any static server works. To get this branch next to the challenge:

```
git clone https://github.com/VictorPflueger/mobilitychallenge.git
cd mobilitychallenge
git worktree add ../mobilitychallenge-pages gh-pages
```

## How it is verified

`tests/README.md` lists every check and how to run it. In short:

- **Engine parity.** `tools/export_fixtures.py` runs each map's controllers through the challenge's own runner (flatland-rl 4.2.2, Python 3.13), without and with malfunctions, and records every step: actions, and each train's position, direction, state, speed, distance in the cell, reward and done flag, with malfunctions also its malfunction counter. `tests/engine.mjs` replays all eight runs in the JavaScript engine and compares every value at every step with no tolerance, plus every train's distance map on both maps, and CPython's `sum()`, set order and `round()` on 11,010 random inputs.
- **The malfunctions.** The exporter makes the generator's draws in a dry run that never steps the environment, asserts that every recorded run met exactly those, and writes them to `data/<map>/malfunctions.json`; `tests/data.mjs` reads every draw's effect off the Python traces' counters (a draw breaks a train down exactly when no breakdown is running), and holds the test over many seeds to the reference. `tools/check_plan.py --malfunctions` reruns the planner with malfunctions and compares its actions with `planner_actions_malfunctions.json`.
- **The score's terms.** The exporter also splits every reward the reward function hands out into its terms (a crash, a stop not served, a delay, a cancellation, …), asserting that they add up to exactly what the function returned; the page's breakdown must list the same terms in the same order, for every run on both maps.
- **Negative controls.** `tests/engine-negctl.mjs` plants small errors (braking 0.4 instead of 0.5, the higher index winning a conflict, a crash penalty of 935, one action of the plan changed, the train that waits longest at its entry entering a step early, a term booked under the wrong heading; on Köln one action of its plan changed, a crash penalty of 1,282 and a lost stop of 683, the S-Bahn loops' destination moved off their first cell, a stop booked in hash order recorded at the train's other platform, those stops without their record, and the scores they allow worked out stop by stop; with malfunctions, on both maps, the draws a step late, a breakdown a step longer, every draw given to the next train, a running breakdown overwritten, no draws at all and one action of the plan under malfunctions changed, …); the checks must catch every one.
- **The plans.** `tools/check_plan.py --map frankfurt|koeln` runs `PlannerController v2` through the challenge's runner and compares its actions with each map's `planner_actions.json`; it needs the planner's two files in the challenge checkout's `src/controller/`, which are not part of this repository.
- **The hash seed.** The Python tools run under `PYTHONHASHSEED=0`, the seed the plans record, and refuse to run without a fixed one: the reward function books a stop the train reached on two of its listed platforms in Python's hash order. The exporter records every such stop in `reference.json`; `tests/engine.mjs` checks that the engine books exactly those stops, each where the record says, that the record's value for every platform is what the engine books there, and that the scores the page says the run can have are exactly the engine's when every group of stops one interpreter books alike is booked at one of its platforms.
- **The words.** `tests/story.mjs` holds every figure and moment of the Story tab and the map's situation line, on both maps, against facts worked out from the Python traces alone (arrivals, collisions, the gridlock's first step, stops served and passed, the longest wait, the trains done as they enter; with malfunctions, the breakdowns, read off the traces' malfunction counters, and every breakdown the Events tab lists, with its train, step, length and place); `tests/guide.mjs` holds every figure in both guides against the scenario file, the penalties as the challenge's own code sets them for the map, the floor as `tools/score_floor.py` computes it on flatland's rail, and the same traces (when each penalty is booked, trains turning round at the Hauptbahnhof, every train of Köln's optimized run setting off and arriving), and the leaderboard's −37,374 as the brief gives it.
- **The motion.** `tests/glide.mjs` holds the map's drawing against the Python traces of all four runs: no train Python moves is drawn standing (except while it inches forward inside one cell between two halts), a standing train stays at the centre of its cell, a train running steadily at half speed (Neu-Frankfurt's S-Bahns, Köln's local trains) moves exactly half a cell per step and a full-speed train a cell per step through cell centres; the old drawing, which held a train still in every step it stayed in its cell, even while it moved more slowly than a cell per step, fails these checks.
- **The page.** Chromium suites (Playwright) for the main flows, the stepper, Next's glide, the guide and the Story tab, the map switch and the default map, every viewport from 1920 × 1080 to 320 × 640 on both maps (the guides' eight chapters at each, their drawings' words 10 px or larger, every target 40 px or more), contrast in both themes, Vici's files at the pinned commit, and Vici 2.0's square rule (every box square).
- **Vici's own checks.** Vici's page check (`check-page.mjs`) passes on every page, Vici's guide test (`check-guide-render.mjs`) passes against the served page, and the first view at 1280 × 720 holds the exhibit's parts on both maps and themes (`tests/exhibit.mjs`).
- **Nothing moves on by itself.** `tests/idle.mjs` opens every step of both maps, without and with malfunctions, as a person would, and leaves each 30 seconds untouched: the step, the run, the moment and every train stay where they were, nothing animates and nothing counts down. A planted timer that presses Next is caught.
- **The case.** `tests/case-unchanged.mjs` holds the engine, the controllers, the simulation, the data, the Python traces and tools byte for byte to gh-pages before the rebuild, and every test file of that version to this one: none deleted or skipped.

## Files

```
index.html, favicon.svg, .nojekyll   the page (strict Content Security Policy: everything from this site)
css/            style.css (the exhibit on Vici's frame), components.css, map.css, panel.css, guide.css
js/             main.js (start, the story's steps, Next's glide, the map switch), steps.js (the
                story), guide-html.js (the guide's chapters as HTML), maps.js (the maps), sim.js,
                glide.js (where the map draws a train between steps), network.js (names, track
                drawing), runs.js, story.js (a run's facts, moments, situation), guide-content.js
                (the guide's text), floor.js (the best score any dispatcher can reach), hashorder.js
                (stops booked in Python's hash order, and the scores they allow), format.js
js/engine/      env.js, rail.js, motion.js, py.js
js/controllers/ ordered.js, replay.js
js/ui/          map.js, kpis.js, controls.js, panel.js, charts.js, guide.js, diagrams.js
data/<map>/     each map, its plan, the Python scores (frankfurt, koeln)
vici/           Vici 2.0's dist/ and assets/, unchanged, at the pinned commit (tests/vici-files.mjs)
tools/          build-page.mjs (Köln's claim and guide into index.html; --check for CI),
                page-model.mjs, maps.py (the maps), export_fixtures.py, check_plan.py, score_floor.py (the floor,
                on flatland's rail), malfunction_test.py (both runs with malfunctions over many seeds)
tests/          the checks, and fixtures/<map>/ (the Python traces and the rules, used by the tests only)
DESIGN.md       the exhibit on Vici 2.0: colour grammar, layout, where the page adds to Vici
TECH_NOTES.md   the engine port, Python semantics, the controllers, the floor, verification log
DEMO_SCRIPT.md  the presenter's script, seven minutes in six steps
history/        GATES.md, the rebuild's gates and their evidence
```

## Limits

- The planner does not run in the browser; its actions are replayed. That they are exactly what `PlannerController v2` produces is checked by `tools/check_plan.py`, where the planner's code is available.
- The leaderboard's −37,374 is a figure from the project brief, not simulated: the entry's code is not public. The page shows the same figure on both maps as the target to beat.
- Three stops of Köln's optimized run are booked in Python's hash order, so its score depends on the hash seed, by a quarter of a point: −27,655.25 or −27,655.0. The page shows the run as scored under `PYTHONHASHSEED=0`.
- Malfunctions are off, as in the challenge's runner, until the switch turns them on; then the page shows one seed of them (1), recorded in Python and replayed. Other seeds break other trains down at other steps; the Method tab gives the test over 100.
- This branch is public, and so is the page: anyone can see and replay the optimized schedules. The planner's source is not published here.
- Station names come from the scenario's line names; stations no line names keep their number ("Stop 17").

## For Victor's website

A card for `data/prototypes.js` in VictorPflueger/VIP, if you want it listed:

```js
  {
    name: "Dispatch Lab",
    kind: "prototype",
    subtitle: "T-Brain Mobility Challenge",
    description: "The challenge's Köln and Neu-Frankfurt rail networks, simulated in your browser in six steps: the challenge's baseline jams, a planner gets every train to its destination without a collision, and beats the leaderboard's best.",
    url: "https://victorpflueger.github.io/mobilitychallenge/",
    icon: "flag",
    tags: ["Optimization", "Rail"],
    note: "Runs in your browser, no data leaves it. The scenarios are the challenge's own maps.",
  },
```

`tests/page-icon.mjs` then checks that the card keeps the page icon's `flag` and `prototype`.
