# Dispatch Lab: design

How the page looks and why. Version 2.0.0 is an exhibit on Vici 2.0, Victor Pflüger's design system (`vici/`: Vici's `dist/` and `assets/`, unchanged, from ViciDesign at `bc5a0e6c168528a2f8efdf2c28bbffa9fde5f235`). Where the page adds to Vici, §7 says so.

## 1. The brief

One page that a jury, a team or a curious engineer can open and understand in a minute, even one who has never heard of the challenge: what the challenge asks, how a run is scored, where a dispatching strategy loses its points, and how far each run is from the leaderboard's current best. It opens on Köln, the larger map of the challenge's final; Neu-Frankfurt, the map the challenge's runner loads, is one click away: the same page on a smaller network. It has to read on a projector (1920 × 1080 down to 1280 × 720) and still work on a phone. Every figure on it must be the engine's, and the engine must be the challenge's; every figure in its words must come from the scenario, the rules or the runs, never typed in. The one exception is the leaderboard's −37,374, which comes from the project brief and says so wherever it appears.

## 2. The exhibit (Vici 2.0's screen)

The page is Vici's `vc-screen`, read from top to bottom like a slide that a presenter walks through:

- **The band** (`vc-header`): the flag icon and the name, the SIMULATION tag, the story's stepper (six steps, the current one marked), the map switch (Köln, Neu-Frankfurt), *How it works* and the theme toggle. Below 1,280 px *How it works* keeps its icon and the stepper only the current step's name, so the band keeps one row down to 1,000 px.
- **The head**: the claim of the step on screen, one sentence with its figure marked in Vici's highlighter, a sub-line that says what the step is about, and the four key figures to its right: the score, against the best (the leaderboard's −37,374, on both maps), trains arrived, stops served, each for the run and step on screen. When a step moves a figure, the figure is marked. Below 1,280 px the head stacks: the claim, the sub-line, the figures.
- **The body**: two panels with their labels and one line that relates them. Left, *The network*: Exhibit 1, the map, with the controls above it (the run switch, the Malfunctions switch, one step back and forward, the slider) and its source line below. Right, *The story*: the tabs Story, Score, Trains, Events and Method.
- **The decision bar** (`vc-turn`): what the step asks, Back, and the one primary action, Next, which names where it leads ("Next: the baseline jams"). The last step asks the decision: "Switch malfunctions on" or "Leave them off".
- **The foot**: Vici's byline, with Victor's LinkedIn and website. The page links to its author, never to its own source code.
- **The boot screen** while the browser simulates the map's runs, with what it is doing and, if a file is missing, why it stopped.

Nothing moves on by itself: no Play, no autoplay, no countdown. A step opens on a click, a key or a clicker, and the page waits there (`tests/idle.mjs` leaves every step 30 s untouched). **Next** glides the map to the step's moment in at most four seconds and stops; a click on the stepper, Back and reduced motion jump at once. When the reader moves the map away from the step (another run, another moment), a line under the sub-line says so, with a way back.

## 3. Colour grammar

Every colour is one of Vici's semantic tokens, so both themes follow from one set of rules. JavaScript draws no colour; it sets data attributes that the CSS maps to tokens.

1. **Ink and Vici's highlighter** carry the exhibit: the claim's figure, a key figure a step moved. The band is Vici's band colour; Next is Vici's attention button.
2. **Danger, warning, success** are the trains' outcomes: blocked, stuck and lost (danger), behind the timetable (warning), on time and served (success). Every state also differs in form, so no state depends on colour alone (below).
3. **Info** is checking: "same score as the Python runner".
4. **Each run keeps one series colour** from Vici's exhibit palette: the baseline the rest's grey (`data-rest`), the optimized run the point (`data-point`). The leaderboard's figure, which is not simulated, is a dashed outline.
5. **Ink** carries everything else: the network, labels, a train on time.

**Trains** are squares with their number when the marker is large enough (17 px). Form first, colour second:

| State | Form | Colour |
|---|---|---|
| On time | filled | ink |
| Behind its timetable | filled, also when standing | warning fill, warning outline |
| Standing (at a platform or holding) | hollow | ink outline |
| Blocked by a train in its way | filled, with a dashed ring | danger fill and outline |
| Stuck (standing 40 steps past its time) | hollow, with the dashed ring | danger outline on the danger background |
| Broken down (malfunctions on) | hatched at 45°, like a closed track, its number on a halo of the surface | danger stripes and outline on the surface |
| Selected | an ink ring around it | ink |

`tests/tokens.mjs` measures every one of these pairs for WCAG 2.2 contrast in both themes (4.5:1 for text, 3:1 for marks) and reports how far the states stay apart under colour-vision deficiencies; the dashed ring tells blocked from behind where their colours come close. The ring stands still: nothing on the page blinks (WCAG 2.2.2).

## 4. The map

- The network is drawn from the scenario's own transitions: one segment per transition, straight through the cell centre or cutting the corner at 45° (there are no arcs), a stub and a bar for a buffer stop, a small square for a level-free crossing, and the stations' platforms as boxes. Every box is square (Vici 2.0's form; `tests/shape.mjs`).
- Under the network lies the **grid** it is laid out on, Flatland's square cells (100 × 60 on Neu-Frankfurt, 120 × 100 on Köln), so the reader sees that a track runs through the middle of its cell and a train fills one: a line along every cell edge, one screen pixel at any zoom, in ink at 7 % on the canvas (`--grid-line`), equally faint in both themes. **Grid**, beside the views, switches it off and on for the page on screen; the page keeps nothing in the browser.
- Tracks scale with the panel; train markers (14–26 px) and station names keep their size on screen, so they stay legible on a projector and on a laptop. Station names sit beside their platforms where they cover no other name, no platform and as few tracks as possible; numbered stops lose their name before anything overlaps.
- Two views: the whole network, and the busy middle (around the Hauptbahnhof on Neu-Frankfurt, around the hub, Stop 14, on Köln).
- The **legend** is a strip under the map, always visible; the Method tab explains every symbol in full.
- Each train moves at its own speed between steps (`js/glide.js`); a standing train stays at the centre of its cell. A reader who prefers reduced motion sees every train jump from cell to cell.
- On a phone the map runs edge to edge and takes two thirds of the screen's height.

## 5. The story panel

- **Story**: what the run's dispatcher does, its figures, the moments worth watching, each with its step, and why the run scores what it scores. A moment jumps to its step and rings its train on the map. A button at the end leads on to the next run, and after the optimized run to the comparison of the scores.
- **Score**: the map's scores as bars on one scale (a shorter bar is better), where the points go as a table of the penalty kinds, and the score over time for both runs, with a line at −37,374 and a square marker at the step on screen.
- **Trains**: every train with its state at the step on screen; picking one frames its stops on the map and opens its timetable as run.
- **Events**: newest first, up to the step on screen; each jumps to its step and picks its train.
- **Method**: what runs in the browser, how it is checked, the runs, reading the map, how the score works (with the three stops of Köln's optimized run booked in Python's hash order), the malfunctions and the limits.

With malfunctions on the page is the same page: the legend gains "Broken down", the story counts the breakdowns and tells the first, the events list every breakdown, and the key figures a step moved keep their values without malfunctions, struck through, in front of the new ones.

## 5a. The guide

Vici's guide (`dialog.vc-guide`), *How it works*: it opens once per browser tab and any time from the band, with its chapters on Vici's stepper (a row of numbered squares below 900 px, the whole screen on a phone). Eight chapters, for a reader who knows nothing of the challenge, told on the map on screen: (1) the challenge; (2) the key figures, each explained; (3) a railway made of grid cells; (4) trains and timetables, with one train's real timetable; (5) decisions and conflicts; (6) the score and why zero is out of reach; (7) the three results, each with a button that closes the guide and shows it on the map; (8) how to present it, a timed script for six steps in seven minutes, which ends the guide with *Start*. Words in the drawings stay 10 px or larger on any screen.

## 6. Built for the room

- Targets are 40 px or more each way (Vici's rule), 44 px for the tabs, the trains' rows, the events and the byline's links. Vici's switch reaches through its label, a segmented option through its radio.
- From 1,000 × 600 the page does not scroll: the head, the body, the decision bar and the foot share the screen, and the panels scroll inside.
- Fluid root size: 15 px at 1280 px wide, about 17 px at 1920 px, never more than 18 px.
- Keyboard: the stepper's buttons, Vici's tabs with the arrow keys, Escape closes the guide, the skip link, visible focus. Forced colours keep tracks and trains visible.
- A strict Content Security Policy: scripts, styles, fonts and data from this site only, no inline style.
- The page keeps nothing but Vici's own two marks: the theme chosen (`vc-theme`) and that the guide was seen in this tab.

## 7. What the page adds to Vici

- The network map is the page's own drawing, on Vici's tokens; train markers are not keyboard-focusable, and the Trains tab is the keyboard path to every train.
- The grid's line is a mix of two of Vici's tokens (ink at 7 % on the canvas), so that it is equally faint in both themes.
- The stepper's buttons are 40 px squares in the band, where Vici's show a bare number narrower than that.
- Vici's own switch knob and loading spinner are round in `vici/dist`; they are Vici's, copied unchanged, and the shape test names them as Vici's.

## 8. The checks

| Check | What it guards |
|---|---|
| `tests/tokens.mjs` | the colour grammar's contrast, both themes, and that every token exists |
| `tests/shape.mjs` | every box square, in the files and in the rendered app, both themes |
| `tests/page-icon.mjs` | the flag in the band, the boot screen, `favicon.svg` and the website's card |
| `tests/vici-files.mjs` | `vici/` is Vici 2.0's `dist/` and `assets/` at the pinned commit, unchanged |
| `tests/vici-check.mjs` | Vici's page check on every page |
| `tests/guide-render.mjs` | Vici's guide test against the served page |
| `tests/exhibit.mjs` | the first view at 1280 × 720 as an exhibit; nothing kept; records by name |
| `tests/idle.mjs` | nothing moves on by itself: 30 s on every step of both maps |
| `tests/layout.mjs` | nine viewports from 1920 × 1080 to 320 × 640, on both maps, the guide's chapters at each, target sizes |
| `tests/smoke.mjs` | the main flows: the stepper and Next's glide, the guide, the Story tab, the map switch, the grid and the Malfunctions switch |
