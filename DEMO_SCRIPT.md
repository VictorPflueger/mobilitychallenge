# Dispatch Lab: the presenter's script

Version 2.0.0. Seven minutes in six steps, on Köln, the map the page opens on. The same script closes the guide (How it works, its last chapter, "How to present"), where its figures are worked out from the runs on screen; `tests/docs.mjs` holds this file to the guide's words. Nothing on the page moves on by itself: every step waits until you press Next, an arrow key or a clicker.

**Before you start.** Open https://victorpflueger.github.io/mobilitychallenge/ in a fresh tab. The guide opens; read its first chapters if the room does not know the challenge, or close it with Escape. Light theme for a lit room (the moon in the band switches it). At 1280 × 720 or larger everything of a step is on one screen.

| Step | Say | Point at | Time |
|---|---|---|---|
| 1. The challenge | "36 trains must serve 108 stops on Köln's rail network, on time and without getting in each other's way. The best entry on the leaderboard loses 37,374 points." | The claim, then the map: every square is a train | 1 min |
| 2. The baseline jams | "From step 228 the baseline is stuck: 16 trains block each other for good." | The trains with dashed rings around the hub | 1 min |
| 3. Its score | "The baseline loses 270,672.8 points, 7.2 times the 37,374 the best entry loses." | Score, top right, and the Score tab | 1 min |
| 4. The planner | "The planner gets all 36 trains to their destination by step 886, without a collision." | Trains arrived, top right | 2 min |
| 5. Against the best | "The planner scores −27,655.3, 9,718.8 points better than the best entry's −37,374. No dispatcher can score better than −25,010.5." | Against the best, top right | 1 min |
| 6. Your turn | "Switch the breakdowns on: every key figure is worked out again with trains breaking down at random." | The decision bar: Switch breakdowns on, or Leave them off | 1 min |

**After step 6.** With the breakdowns on, the key figures show the runs with the challenge's malfunctions (seed 1), the values without them struck through in front: the planner still gets every train home, for −34,999.0. Back, in the decision bar, returns one step at a time.

**Questions that come up.**
- *Is the planner running live?* No: it plans in Python before the first step (about seven and a half minutes on Köln); the browser replays its actions through the challenge's rules and scores them itself, to the same score as the Python runner.
- *Where does −37,374 come from?* From the project brief: the leaderboard's best. That entry's code is not public, so it is not simulated.
- *Why not zero?* Six S-Bahn loops on Köln start on their destination and are finished as they enter, so their stops are lost on any run; no dispatcher can beat −25,010.5.

**On Neu-Frankfurt** (the map switch in the band) the same six steps run with its own figures: 19 trains and 59 stops; stuck from step 319 with 12 trains; −74,022.6, 2.0 times the best; all 19 home by step 597; −1,014.0, 36,360.0 points better than the best, against a floor of −944.0.
