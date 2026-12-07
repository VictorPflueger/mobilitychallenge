# Gates: Dispatch Lab on Vici 2.0 (version 2.0.0)

OWNS: **

Scope: Dispatch Lab (the gh-pages branch of VictorPflueger/mobilitychallenge) rebuilt as a Vici 2.0 exhibit on ViciDesign bc5a0e6c168528a2f8efdf2c28bbffa9fde5f235, with its case, its engine's figures and its tests intact, and nothing that moves on by itself.

Run from the repository's root on the gh-pages branch, with ViciDesign checked out at the pinned commit in ../ViciDesign, the challenge's main branch in ../mc-main (git worktree add ../mc-main origin/main), Node.js 22 and Playwright with Chromium (NODE_PATH="$(npm root -g)").

- [x] G1: vici/ holds ViciDesign's dist/ and assets/ at the pinned commit, byte for byte, and nothing of Vici 1.x
  CHECK: node tests/vici-files.mjs --vici ../ViciDesign --commit bc5a0e6c168528a2f8efdf2c28bbffa9fde5f235
  EXPECT: VICI_FILES_OK 2.0.0 bc5a0e6c168528a2f8efdf2c28bbffa9fde5f235
  EVIDENCE: VICI_FILES_OK 2.0.0 bc5a0e6c168528a2f8efdf2c28bbffa9fde5f235 (2026-12-07, local and CI)

- [x] G2: Vici's page check passes on every HTML file of the site (names, byline, writing, guide, exhibits, counts, unknowns, short forms, no auto-advance, storage, security policy)
  CHECK: node tests/vici-check.mjs --vici ../ViciDesign
  EXPECT: VICI_CHECK_OK pages=1
  EVIDENCE: VICI_CHECK_OK pages=1 (2026-12-07, local and CI)

- [x] G3: the guide's browser test passes against the page served over http
  CHECK: node tests/guide-render.mjs --vici ../ViciDesign
  EXPECT: GUIDE BEHAVIOUR OK
  EVIDENCE: GUIDE BEHAVIOUR OK (2026-12-07, local and CI)

- [x] G4: no step moves on by itself: on both maps, without and with malfunctions, every story step opened and left 30 s without input keeps its step, its time step and shows no countdown; a planted timer that presses Next is caught
  CHECK: node tests/idle.mjs
  EXPECT: IDLE_OK steps=24 control=caught
  EVIDENCE: IDLE_OK steps=24 control=caught (2026-12-07, local and CI)

- [x] G5: the Node.js suites pass: colours, page icon, Vici's files, data, engine, negative controls, story, guide, glide
  CHECK: node tests/run-all.mjs tokens page-icon vici-files data engine negctl story guide glide
  EXPECT: ALL_SUITES_PASSED 9/13
  EVIDENCE: ALL_SUITES_PASSED 9/13 (2026-12-07, CI node job on 3a47dfb)

- [x] G6: the browser suites pass: smoke, layout, shape (Chromium)
  CHECK: node tests/run-all.mjs smoke layout shape exhibit
  EXPECT: ALL_SUITES_PASSED 4/13
  EVIDENCE: ALL_SUITES_PASSED 4/13 (2026-12-07, CI browser job on 3a47dfb; locally all 13 in one run)

- [x] G7: the case is unchanged: the engine, the controllers, the simulation, the data, the fixtures and the Python tools are byte for byte as on gh-pages before the rebuild
  CHECK: node tests/case-unchanged.mjs c86994b
  EXPECT: CASE_UNCHANGED files=
  EVIDENCE: CASE_UNCHANGED files=43 (2026-12-07)

- [x] G8: no test was skipped or deleted: every test file of gh-pages before the rebuild still runs (renamed ones named), and no test file holds a skip
  CHECK: node tests/case-unchanged.mjs c86994b --tests
  EXPECT: TESTS_KEPT
  EVIDENCE: TESTS_KEPT files=19 (2026-12-07)

- [x] G9: the first view at 1280 × 720, in light and dark, on both maps, shows the band (name, icon flag, SIMULATION, the stepper with the current step, How it works, theme), the claim with its marked figure, four key figures top right, Exhibit 1 and the decision bar, the byline in the screen's foot, and the page does not scroll
  CHECK: node tests/exhibit.mjs
  EXPECT: EXHIBIT_OK
  EVIDENCE: EXHIBIT_OK (2026-12-07)

- [x] G10: nothing is kept: after a full walk through every step on both maps, the browser holds only vc-theme and vc-guide: keys, and the page's scripts use no storage
  CHECK: node tests/exhibit.mjs storage
  EXPECT: STORAGE_OK
  EVIDENCE: STORAGE_OK (2026-12-07)

- [x] G11: records appear by name: at every step of both maps, no train or station id of the data reaches the screen as an id (recordIdProblems)
  CHECK: node tests/exhibit.mjs ids
  EXPECT: IDS_OK
  EVIDENCE: IDS_OK (2026-12-07)

- [x] G12: README, DESIGN.md, TECH_NOTES.md and the new DEMO_SCRIPT.md describe the page as it now is, version 2.0.0, Vici 2.0 at the pinned commit
  CHECK: node tests/docs.mjs
  EXPECT: DOCS_OK version=2.0.0
  EVIDENCE: DOCS_OK version=2.0.0 (2026-12-07)

- [x] G13: screenshots at 1920 × 1080, 1280 × 720 and 375 px wide, light and dark, of every story step of both maps, are on the pull request
  EVIDENCE: 2026-12-07: history/screenshots/ (first view and all twelve steps at 1920 × 1080, 1280 × 720 and 375, light and dark), shown in the body of pull request #1

- [x] G14: the review skills ran (impeccable audit and critique, unslop, accessibility review against WCAG 2.2 AA, UX heuristics, refactoring UI, design audit, the cold look, code review) and their findings are fixed or answered in the pull request
  EVIDENCE: 2026-12-07. code-review (9 findings: the figures' highlighter after a glide, the struck-through score, PageUp/PageDown in the panel, the map switch keeping the run, the docs control, a tie's tone, the idle snapshot's train key, a stale comment, dead code; all fixed). design:accessibility-review with axe-core 4.10 in six states (heading order in the story panel, the guide's scroll region without keyboard access; both fixed, axe clean). impeccable, unslop, ux-heuristics, refactoring-ui and steve-jobs-design-review in one pass (genjutsu has no design-audit skill; noted): fixed the whole map not fitting 1280 × 720, the story panel clipping at 1,024 px, Next out of reach on phones, two words for one switch; answered in the pull request: -ize spelling (Oxford British, as Vici's check passes it), SIMULATION (the brief asks for it), every moved figure marked (Vici's rule), the grid on by default (the design's choice).

- [x] G15: the partner review's verdict is "ready" with nothing on its fix list
  EVIDENCE: 2026-12-07, cold at 1280 × 720 over the twelve steps (history/screenshots/steps-1280x720-*.jpg). First pass not ready: the map cut off below the fold, a file name (kk_36agents) on the Score tab. Both fixed; second pass ready. The pull request carries the verdict and its lists.

- [x] G16: every CI check on the pull request is green
  EVIDENCE: 2026-12-07: both jobs green on pull request #1 at 3a47dfb (after one fix: the page check now gets the pinned clone)

- [ ] G17: merged into gh-pages by hand, GitHub Pages deployed it, and the live address serves version 2.0.0 (tests/remote.mjs and tests/pages.mjs pass)
  EVIDENCE: pending
