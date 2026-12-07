// What differs between Victor's prototypes in the shared Vici tests (tests/tokens.mjs,
// tests/shape.mjs, tests/page-icon.mjs and tests/vici-files.mjs, taken from Rebate Hunter). This
// file is the one place that is Dispatch Lab's own.

/** The prototype's name, as on its page (and, once listed, on its card on Victor's website). */
export const NAME = "Dispatch Lab";

/**
 * Colour pairs only this prototype draws (the shared shell's pairs are in tests/tokens.mjs):
 * [what, foreground token, background token, kind]. kind "text" needs 4.5:1, "mark" (a line, an
 * icon, a control's border, a bar) 3:1 (WCAG 2.2, 1.4.3 and 1.4.11). Tokens are Vici's, without "--vc-".
 */
export const COLOUR_PAIRS = [
  // The network on its canvas (bg-sunken).
  ["Tracks and buffer stops on the canvas", "neutral-solid", "bg-sunken", "mark"],
  ["Platforms' outline on the canvas", "border-strong", "bg-sunken", "mark"],
  ["The stops of the selected train: their ink frame", "text", "bg-sunken", "mark"],
  ["Station names on the canvas", "text", "bg-sunken", "text"],
  ["Numbered stops' names on the canvas", "text-muted", "bg-sunken", "text"],
  // Trains on the canvas, and their numbers on their fill.
  ["A train on time (ink) on the canvas", "text", "bg-sunken", "mark"],
  ["A train on time: its number", "surface", "text", "text"],
  ["A train behind its timetable: its outline on the canvas", "warning-text", "bg-sunken", "mark"],
  ["A train behind its timetable: its number on its fill", "text", "warning-border", "text"],
  ["A blocked train on the canvas", "danger-solid", "bg-sunken", "mark"],
  ["A blocked train: its number on its fill", "text", "danger-border", "text"],
  ["A standing train: its outline on the canvas", "text", "bg-sunken", "mark"],
  ["A standing train: its number on the surface fill", "text", "surface", "text"],
  ["A stuck train: its outline on the canvas", "danger-solid", "bg-sunken", "mark"],
  ["A stuck train: its number", "danger-text", "danger-bg", "text"],
  ["The selected train's ring on the canvas", "text", "bg-sunken", "mark"],
  // Malfunctions on: a broken-down train, hatched in the danger family's solid step on the surface.
  ["A broken-down train: its outline on the canvas", "danger-solid", "bg-sunken", "mark"],
  ["A broken-down train: its stripes against their ground", "danger-solid", "surface", "mark"],
  ["A broken-down train: its number on its halo", "text", "surface", "text"],
  // The runs' series colours (Vici's two-series pair: the point and the rest) on the panel, the tracks and the control bar.
  ["Baseline series (bars, lines, swatches) on panels", "data-rest", "surface", "mark"],
  ["Optimized series on panels", "data-point", "surface", "mark"],
  ["Baseline bar on its track", "data-rest", "bg-subtle", "mark"],
  ["Optimized bar on its track", "data-point", "bg-subtle", "mark"],
  ["The leaderboard's dashed bar and reference line", "text-muted", "surface", "mark"],
  ["Chart axis labels", "chart-axis", "surface", "text"],
  ["The cursor at the step on screen", "text", "surface", "mark"],
  // The breakdown and the timetable.
  ["Breakdown: failures (collisions, stops not served, not arrived)", "danger-solid", "surface", "mark"],
  ["Breakdown: delays (late, early)", "warning-text", "surface", "mark"],
  ["Train badges: the number in its ink square", "surface", "text", "text"],
  ["Events: a lost stop or a collision, its stripe", "danger-solid", "surface", "mark"],
  ["Events: a breakdown, its dashed stripe", "danger-solid", "surface", "mark"],
  ["Events: a delay, its stripe", "warning-text", "surface", "mark"],
  ["Events: a stop served, its stripe", "success-solid", "surface", "mark"],
  ["The check of a score (same as the Python runner)", "info-text", "surface", "text"],
  ["Floating cards on the canvas: their text", "text", "surface", "text"],
  // The legend strip under the map and the symbols in the Method tab, on the surface.
  ["Legend: names of the symbols", "text-muted", "surface", "text"],
  ["Legend and Method tab: tracks and buffer stops on the surface", "neutral-solid", "surface", "mark"],
  ["Legend and Method tab: platforms' outline on the surface", "border-strong", "surface", "mark"],
  ["Legend and Method tab: a train behind its timetable, its outline", "warning-text", "surface", "mark"],
  ["Legend and Method tab: a blocked train, its outline and dashed ring", "danger-solid", "surface", "mark"],
  ["Legend and Method tab: a train on time", "text", "surface", "mark"],
  ["Legend and Method tab: a broken-down train, its stripes and outline", "danger-solid", "surface", "mark"],
  // The Malfunctions switch in the control bar: its zap while malfunctions are on, on the pressed button.
  ["The Malfunctions switch, on: its zap", "danger-solid", "surface", "mark"],
  ["The Malfunctions switch: its name on the pressed button", "text", "surface", "text"],
  ["The Malfunctions switch: its name, off", "text-muted", "bg-subtle", "text"],
  // The situation line in the map's caption (on the surface).
  ["Situation line: gridlock, trains held back", "danger-text", "surface", "text"],
  ["Situation line: trains broken down", "danger-text", "surface", "text"],
  ["Situation line: its hatched marker, trains broken down", "danger-solid", "surface", "mark"],
  ["Situation line: all trains arrived", "success-text", "surface", "text"],
  ["Situation line: trains waiting", "text-muted", "surface", "text"],
  ["Situation line: its marker, gridlock", "danger-solid", "surface", "mark"],
  ["Situation line: its marker, all arrived", "success-solid", "surface", "mark"],
  // The Story tab (on the surface): the moments' stripes, the moment on screen, the shares.
  ["Story: a collision, a gridlock, a station passed, a train done as it enters or a breakdown, its stripe", "danger-solid", "surface", "mark"],
  ["Story: a wait, its stripe", "warning-text", "surface", "mark"],
  ["Story: a stop served, an arrival, its stripe", "success-solid", "surface", "mark"],
  ["Story: the moment on screen, its ink frame", "text", "surface", "mark"],
  ["Story: a moment's step and text", "text-muted", "surface", "text"],
  ["Story: the run's figures on their quiet fill", "text", "bg-subtle", "text"],
  ["Story: the figures' names, a moment under the pointer", "text-muted", "bg-subtle", "text"],
  ["Story: a failure's share of the points", "danger-text", "surface", "text"],
  ["Story: a delay's share of the points", "warning-text", "surface", "text"],
  // The guide (Vici's dialog on surface-raised; its chapter list on bg-subtle).
  ["Guide: chapter text and headings", "text", "surface-raised", "text"],
  ["Guide: secondary text, figure captions", "text-muted", "surface-raised", "text"],
  ["Guide: a chapter's name in the list", "text-muted", "bg-subtle", "text"],
  ["Guide: the open chapter in the list", "text", "bg-subtle", "text"],
  ["Guide: icon cells (ink on sunken)", "text", "bg-sunken", "text"],
  ["Guide: the pieces drawing's labels", "text-muted", "surface-raised", "text"],
  ["Guide: the pieces drawing's leader lines", "text-muted", "surface-raised", "mark"],
  ["Guide: the pieces drawing's tracks", "neutral-solid", "surface-raised", "mark"],
  ["Guide: the pieces drawing's platforms", "border-strong", "surface-raised", "mark"],
  ["Guide: the dashed cell", "text-muted", "bg-sunken", "mark"],
  ["Guide: numbered markers (a phone)", "surface-raised", "text", "text"],
  ["Guide: a blocked train's arrow in the scenes", "danger-solid", "bg-sunken", "mark"],
  ["Guide: the network drawing's names", "text", "bg-sunken", "text"],
  ["Guide: penalties, a failure's marker", "danger-solid", "surface-raised", "mark"],
  ["Guide: penalties, a delay's marker", "warning-text", "surface-raised", "mark"],
  ["Guide: the leaderboard's dashed bar", "text-muted", "surface", "mark"]
];

/**
 * Colours that must stay apart, beyond the shared ones in tests/tokens.mjs: [what, token, token].
 * The test reports how far apart they stay under colour-vision deficiency; it does not fail on them.
 */
export const SEPARATIONS = [
  ["Runs: baseline vs optimized", "data-rest", "data-point"],
  ["Trains: on time (ink) vs blocked (its danger fill)", "text", "danger-border"],
  ["Trains: behind (warning fill) vs blocked (danger fill)", "warning-border", "danger-border"],
  ["Trains: on time (ink) vs behind (its warning fill)", "text", "warning-border"],
  ["Trains: standing on time (surface) vs behind (its warning fill)", "surface", "warning-border"],
  ["Trains: broken down (its stripes) vs behind (its warning fill)", "danger-solid", "warning-border"],
  ["Trains: broken down (its stripes) vs on time (ink)", "danger-solid", "text"]
];

/**
 * The shape test's tour of the page (tests/shape.mjs): its main states, the dialogs and views on the
 * way. The page has just been opened without SKIP_INTRO and without ?map=, so it shows Köln, the
 * default map, and Vici's guide opens by itself: all eight chapters, and the guide on a phone (its
 * rail a strip of numbered squares, the pieces drawing with numbered markers, the tables). Then the
 * story's six steps on Köln from the band, its runs with their story and situation line, and
 * Neu-Frankfurt from the map switch: its runs, its story, its middle view and its guide; then
 * malfunctions on from the switch beside the runs.
 * visit(name, { settle }) checks the page as it is, settle ms (250) after the step.
 */
export async function shapeTour(page, visit) {
  const rail = (k) => page.click(`#guide .vc-guide__rail li:nth-child(${k}) button`);
  const pickRun = (id) => page.click(`.dl-run-switch label[data-run="${id}"]`);
  await page.waitForSelector('html[data-boot="ready"]', { timeout: 30000 });
  await page.waitForSelector("#guide[open]", { timeout: 10000 });
  const chapters = await page.$$eval("#guide .vc-guide__chapter", (l) => l.map((c) => c.dataset.vcChapter));
  for (const [k, id] of chapters.entries()) {
    await rail(k + 1);
    await visit(`the guide: ${id}`);
  }
  const size = page.viewportSize();
  await page.setViewportSize({ width: 360, height: 740 });
  for (const id of ["network", "timetable", "score", "results"]) {
    await rail(chapters.indexOf(id) + 1);
    await visit(`the guide on a phone: ${id}`);
  }
  await page.setViewportSize(size);
  await page.keyboard.press("Escape");
  await page.waitForSelector("#guide:not([open])", { state: "attached", timeout: 5000 });
  for (let k = 1; k <= 6; k += 1) {
    await page.click(`#stepper li:nth-child(${k}) button`);
    await visit(`Köln: the story's step ${k}`);
  }
  await page.click("#btn-back");
  await visit("Köln: back one step, the decision bar's Back");
  await page.click("#stepper li:nth-child(1) button");
  await pickRun("optimized");
  await visit("Köln: the optimized run picked away from the step, the way back to it");
  await pickRun("baseline");
  await page.evaluate(() => window.dispatchLab.seek(600));
  await visit("Köln: baseline at step 600: gridlock, its story");
  await page.click('.moment[data-kind="collision"]');
  await visit("Köln: a story moment picked: its train ringed");
  await page.click('.moment[data-kind="at-target"]');
  await visit("Köln: a train done as it enters, picked");
  await page.click(".map-views button:nth-child(2)");
  await visit("Köln: around Stop 14");
  await page.click("#tab-trains");
  await page.click('tr[data-train="11"] .train-pick');
  await visit("Köln: a train's timetable");
  await page.click("#tab-events");
  await visit("Köln: events");
  await page.click("#tab-method");
  await visit("Köln: method");
  await page.evaluate(() => document.querySelector(".method-symbols").scrollIntoView());
  await visit("Köln: method: reading the map");
  await pickRun("optimized");
  await page.evaluate(() => window.dispatchLab.seek(50));
  await page.click("#tab-score");
  await visit("Köln: optimized run at step 50 (trains waiting at their entry), the scores and the current best");
  await page.click("#btn-end");
  await page.click("#tab-story");
  await visit("Köln: optimized run at the end, its story");
  // Neu-Frankfurt, from the map switch in the band.
  await Promise.all([page.waitForNavigation(), page.click('#map-switch label:has(input[value="frankfurt"])')]);
  await page.waitForSelector('html[data-boot="ready"]', { timeout: 30000 });
  await visit("Neu-Frankfurt: the story's step on screen");
  await pickRun("baseline");
  await page.evaluate(() => window.dispatchLab.seek(600));
  await visit("Neu-Frankfurt: baseline at step 600, gridlock");
  await page.click('.moment[data-kind="collision"]');
  await visit("Neu-Frankfurt: a story moment picked: its train ringed");
  await page.click(".map-views button:nth-child(2)");
  await visit("Neu-Frankfurt: around the Hbf");
  await page.click("#tab-score");
  await visit("Neu-Frankfurt: the scores and the current best");
  await page.click("#btn-about");
  await page.waitForSelector("#guide[open]", { timeout: 5000 });
  for (const id of ["what", "score", "results", "present"]) {
    await rail(chapters.indexOf(id) + 1);
    await visit(`Neu-Frankfurt: the guide: ${id}`);
  }
  await page.keyboard.press("Escape");
  await page.waitForSelector("#guide:not([open])", { state: "attached", timeout: 5000 });
  // Malfunctions on, from the last step's decision: hatched broken-down trains, the situation line,
  // the breakdowns among the events, the method with the test, and the guide's note.
  await page.click("#stepper li:nth-child(6) button");
  await visit("Neu-Frankfurt: the decision on the last step");
  await Promise.all([page.waitForNavigation(), page.click("#btn-next")]);
  await page.waitForSelector('html[data-boot="ready"]', { timeout: 30000 });
  await visit("Neu-Frankfurt with malfunctions: the last step, the score struck through");
  await page.evaluate(() => window.dispatchLab.seek(200));
  await page.click("#tab-story");
  await visit("Neu-Frankfurt with malfunctions: trains broken down, the story");
  await page.click(".map-views button:nth-child(2)");
  await visit("Neu-Frankfurt with malfunctions: around the Hbf");
  await page.click("#tab-events");
  await visit("Neu-Frankfurt with malfunctions: breakdowns among the events");
  await page.click("#tab-method");
  await page.evaluate(() => document.querySelector(".malf-test")?.scrollIntoView());
  await visit("Neu-Frankfurt with malfunctions: the method and the test");
  await page.click("#btn-about");
  await page.waitForSelector("#guide[open]", { timeout: 5000 });
  await rail(chapters.indexOf("results") + 1);
  await visit("Neu-Frankfurt with malfunctions: the guide's results");
  await page.keyboard.press("Escape");
}

/**
 * The page icon (tests/page-icon.mjs): the icon and kind for this prototype's card on Victor's
 * website (VictorPflueger/VIP, data/prototypes.js), and favicon.svg exactly. Vici 2.0 sets no icon
 * in a coloured shape: the page shows the icon on its own.
 */
export const PAGE_ICON = {
  icon: "flag",
  kind: "prototype",
  favicon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" role="img"><title>Dispatch Lab</title>
  <!-- Dispatch Lab's page icon: Vici's flag icon, the icon of its card on Victor Pflüger's website,
       in paper (#f3ebe7) on an ink square (#250010), as Vici 2.0 draws its own favicon. The flag is
       drawn bolder than in the band so that it still reads at 16 px. -->
  <path d="M0 0H120V120H0Z" fill="#250010"/>
  <g transform="translate(12 10) scale(4)" fill="none" stroke="#f3ebe7" stroke-width="2.4" stroke-linecap="butt" stroke-linejoin="miter">
    <path d="M5 21.5 V3 M5 4 H19 L16 8.5 L19 13 H5"/>
  </g>
</svg>
`
};
