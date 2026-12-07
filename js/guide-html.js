// The How it works guide in Vici 2.0's markup: one <section> per chapter, each with one heading, one
// lead and one body, as Vici's guide standard asks (components/guide.html). The words and figures are
// js/guide-content.js's, computed from the scenario, the rules and the runs; this module only lays
// them out, as HTML strings, so the same code writes the guide into index.html at build time
// (tools/build-page.mjs, for Köln, the map the page opens on) and rewrites it in the browser for the
// map on screen (js/ui/guide.js). The drawings (the network, the pieces of track, the conflicts, the
// trains' symbols) are placeholders here, data-dl-drawing, which js/ui/guide.js fills in the browser.
// Pure: no DOM.

import { chapters, pageHowto } from "./guide-content.js";
import { count, points, score, signed } from "./format.js";

const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
/** Text as HTML. */
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ESC[c]);
/**
 * Proper names as the sources write them (the challenge's, its organisers', the maps', the trains'
 * and stations' names from the scenario, the controllers' class names): marked data-vc-verbatim, so
 * Vici's short-form check reads them as a source's words rather than as short forms to write out.
 */
export const VERBATIM = ["T-Brain Mobility Challenge", "T-Systems", "PlannerController v2", "OrderedController", "High-Speed", "Neu-Frankfurt", "PYTHONHASHSEED"];
let verbatimRe = null;
let verbatimKey = "";
/** Text as HTML, its proper names marked verbatim. names: the map's own (trains, stations). */
export function marked(text, names = []) {
  const all = [...new Set([...VERBATIM, ...names])].filter((n) => /[A-ZÄÖÜ].*[A-ZÄÖÜ]/.test(n)).sort((a, b) => b.length - a.length);
  const key = all.join("|");
  if (key !== verbatimKey) {
    verbatimKey = key;
    verbatimRe = all.length ? new RegExp(`(?<![\\p{L}\\p{N}])(${all.map((n) => esc(n).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})(?![\\p{L}\\p{N}])`, "gu") : null;
  }
  const e = esc(text);
  return verbatimRe ? e.replace(verbatimRe, '<span data-vc-verbatim>$1</span>') : e;
}
const attrs = (o) => Object.entries(o).filter(([, v]) => v !== null && v !== undefined && v !== false).map(([k, v]) => ` ${k}="${esc(v)}"`).join("");
const el = (tag, a, ...inner) => `<${tag}${attrs(a || {})}>${inner.flat().join("")}</${tag}>`;

const COMMANDS = [
  { name: "Forward", text: "Keep straight on and speed up." },
  { name: "Left", text: "At a switch, take the left branch." },
  { name: "Right", text: "At a switch, take the right branch." },
  { name: "Stop moving", text: "Brake to a halt (it takes a step or two)." },
  { name: "Do nothing", text: "Carry on as before: moving on, or standing still." }
];

/** A table of points: what each item is, in a row of its own. */
function pointsTable(caption, items, T = esc) {
  return el("div", { class: "vc-table-wrap" }, el("table", { class: "vc-table vc-table--compact dl-guide-points" },
    el("caption", {}, T(caption)),
    el("tbody", {}, items.map((p) => el("tr", {}, el("th", { scope: "row" }, T(p.title)), el("td", {}, T(p.text)))))));
}

const block = (c, type) => c.blocks.find((b) => b.type === type);
const blocks = (c, type) => c.blocks.filter((b) => b.type === type);

/** The key figures' rows in the How it works chapter: the names on the tiles (js/ui/kpis.js). */
export const KPI_NAMES = { score: "Score", best: "Against the best", trains: "Trains arrived", stops: "Stops served" };

/**
 * The guide's chapters as Vici sections: [{ id, nav, html }]. F: guideFacts() (js/guide-content.js);
 * steps: the story's steps (js/steps.js), for the presenting chapter.
 */
export function guideSections(F, steps) {
  const list = chapters(F);
  const byId = Object.fromEntries(list.map((c) => [c.id, c]));
  const o = F.runs.optimized;
  const b = F.runs.baseline;
  const M = F.malfunctions.on;
  const names = [...F.trainNames, ...F.namedNames];
  const T = (x) => marked(x, names);
  const out = [];
  const section = (id, nav, title, lead, body) => out.push({ id, nav, html: el("h3", {}, T(title)) + el("p", { class: "vc-guide__lead" }, T(lead)) + body });

  // 1. What it does: the challenge, on the map on screen.
  {
    const c = byId.challenge;
    const net = block(c, "diagram");
    const note = block(c, "note");
    section("what", "What it does", c.title, c.lead,
      el("figure", { class: "dl-guide-figure" },
        el("div", { class: "dl-drawing", "data-dl-drawing": "network" }),
        el("figcaption", {}, T(`${net.caption} ${note.text}`)),
        pointsTable("What the dispatcher must do", block(c, "points").items, T)));
  }

  // 2. How it works: the four key figures, with the optimized run's values.
  {
    const oScore = o.score;
    const rows = [
      [KPI_NAMES.score, "The run's points so far at the step on screen; minus the sum of its penalties, so zero is perfect", score(oScore)],
      [KPI_NAMES.best, `The run's final score minus the best entry on the challenge's leaderboard (${count(F.leaderboard)}): above zero beats it`, signed(oScore - F.leaderboard)],
      [KPI_NAMES.trains, "Trains that have reached their destination by the step on screen, of all the map's trains", `${count(o.arrived)} of ${count(o.n)}`],
      [KPI_NAMES.stops, "Stops where a train halted at a platform in time, of all the timetabled stops", `${count(o.served)} of ${count(o.stops)}`]
    ];
    section("how", "How it works", "Four figures follow the run on screen",
      `Your browser simulates every step with the challenge's rules and gets the Python runner's scores to the last digit. The four figures at the top right follow the step on screen.`,
      el("div", { class: "vc-table-wrap" }, el("table", { class: "vc-table vc-table--compact" },
        el("caption", {}, "Key figures"),
        el("thead", {}, el("tr", {}, el("th", { scope: "col" }, "Figure"), el("th", { scope: "col" }, "What it measures"), el("th", { scope: "col", class: "vc-num" }, M ? "Optimized run, with breakdowns" : "Optimized run, at its end"))),
        el("tbody", {}, rows.map(([name, what, value]) => el("tr", {}, el("th", { scope: "row" }, T(name)), el("td", {}, T(what)), el("td", { class: "vc-num" }, T(value))))))));
  }

  // 3. The network: the pieces of a Flatland railway.
  {
    const c = byId.network;
    section("network", "The network", c.title, c.lead,
      el("figure", { class: "dl-guide-figure" },
        el("div", { class: "dl-drawing", "data-dl-drawing": "pieces" }),
        el("figcaption", {}, T(block(c, "diagram").caption)),
        pointsTable("The pieces", block(c, "points").items, T)));
  }

  // 4. Trains and timetables: the example timetable, then what the timetable means.
  {
    const c = byId.timetable;
    const ex = block(c, "timetable").example;
    const step = (v) => (v === null ? "none" : `step ${count(v)}`);
    const kinds = block(c, "kinds").kinds;
    section("timetable", "Trains and timetables", c.title, c.lead,
      el("figure", { class: "dl-guide-figure" },
        el("div", { class: "vc-table-wrap" }, el("table", { class: "vc-table vc-table--compact dl-guide-timetable" },
          el("caption", {}, T(`Example: the timetable of ${ex.name}`)),
          el("thead", {}, el("tr", {}, el("th", { scope: "col" }, "Station"), el("th", { scope: "col" }, "Role"), el("th", { scope: "col", class: "vc-num" }, "Arrive by"), el("th", { scope: "col", class: "vc-num" }, "Leave from"))),
          el("tbody", {}, ex.rows.map((r) => el("tr", {},
            el("th", { scope: "row" }, T(r.station)),
            el("td", {}, T(r.role)),
            el("td", { class: "vc-num" }, T(r.role === "start" ? "none" : step(r.arriveBy))),
            el("td", { class: "vc-num" }, T(r.role === "destination" ? "none" : step(r.leaveFrom)))))))),
        el("div", { class: "vc-table-wrap" }, el("table", { class: "vc-table vc-table--compact dl-guide-kinds" },
          el("caption", {}, T(`The ${count(F.trains)} trains: ${c.kinds}`)),
          el("tbody", {}, kinds.map((k) => el("tr", {}, el("th", { scope: "row" }, el("span", { class: "dl-drawing dl-drawing--swatch", "data-dl-drawing": "train" }), T(k.label)), el("td", {}, T(`${count(k.count)} trains, ${k.pace}`))))))),
        pointsTable("What the timetable means", block(c, "points").items, T)));
  }

  // 5. Decisions and conflicts: the five commands, then what happens when trains meet.
  {
    const c = byId.decisions;
    const conflicts = block(c, "conflicts");
    const tip = block(c, "note");
    section("decisions", "Decisions and conflicts", c.title, c.lead,
      el("figure", { class: "dl-guide-figure" },
        el("div", { class: "vc-table-wrap" }, el("table", { class: "vc-table vc-table--compact dl-guide-commands" },
          el("caption", {}, "The five commands"),
          el("tbody", {}, COMMANDS.map((x) => el("tr", {}, el("th", { scope: "row" }, T(x.name)), el("td", {}, T(x.text))))))),
        el("div", { class: "dl-drawing dl-drawing--scenes", "data-dl-drawing": "conflicts", "data-dl-taken": conflicts.taken }),
        pointsTable("Speed and what the dispatcher sees", [...block(c, "points").items, { title: tip.title, text: tip.text }], T)));
  }

  // 6. The score: the seven penalties, and what they add up to.
  {
    const c = byId.score;
    const note = block(c, "note");
    section("score", "The score", c.title, c.lead,
      el("figure", { class: "dl-guide-figure" },
        el("div", { class: "vc-table-wrap" }, el("table", { class: "vc-table vc-table--compact dl-guide-penalties" },
          el("caption", {}, "The penalties"),
          el("thead", {}, el("tr", {}, el("th", { scope: "col" }, "Penalty"), el("th", { scope: "col" }, "When"), el("th", { scope: "col", class: "vc-num" }, "Points"))),
          el("tbody", {}, block(c, "penalties").rows.map((r) => el("tr", { "data-tone": r.tone, "data-kind": r.kind },
            el("th", { scope: "row" }, T(r.name)), el("td", {}, T(r.text)), el("td", { class: "vc-num" }, T(r.cost))))))),
        pointsTable("What the points add up to", [{ title: note.title, text: note.text }, ...block(c, "points").items], T)));
  }

  // 7. The results: the three scores on one scale, the planner's marked, and what each run does.
  {
    const c = byId.results;
    const cards = block(c, "results").cards;
    const note = blocks(c, "note")[0];
    const scale = Math.abs(b.score);
    const value = (card) => (card.run === "best" ? Math.abs(F.leaderboard) : Math.abs(F.runs[card.run].score));
    const order = ["baseline", "best", "optimized"];
    const sorted = order.map((id) => cards.find((x) => x.run === id)).filter(Boolean);
    const bars = el("div", { class: "vc-bars", role: "img", "aria-label": `Points lost: ${sorted.map((x) => `${x.name} ${x.score}`).join(", ")}` },
      sorted.map((x) => el("div", { class: `vc-bars__row${x.run === "optimized" ? " is-point" : ""}`, "data-run": x.run },
        el("span", { class: "vc-bars__label" }, T(x.name), el("small", {}, T(x.source))),
        el("span", { class: "vc-bars__track" }, el("span", { class: "vc-bars__bar", "data-dl-value": Math.max(0.6, (100 * value(x)) / scale).toFixed(1) })),
        el("span", { class: "vc-bars__value" }, T(x.score)))));
    const show = (x) => (x.watch
      ? el("p", {}, el("button", { type: "button", class: "vc-button vc-button--secondary vc-button--sm", "data-dl-show": x.run === "baseline" ? "jam" : "planner" }, T(x.run === "baseline" ? "Show it on the map" : "Show the planner on the map")))
      : "");
    const rows = sorted.map((x) => el("tr", { "data-run": x.run },
      el("th", { scope: "row" }, T(x.name)),
      el("td", {}, el("p", {}, T(x.does)), el("p", {}, T(x.happens)), show(x))));
    const table = el("div", { class: "vc-table-wrap" }, el("table", { class: "vc-table vc-table--compact dl-guide-cards" },
      el("caption", {}, "What each one does"), el("tbody", {}, rows)));
    const caption = el("figcaption", {}, T(`Points lost on ${F.map.name}, on the baseline's scale: the shorter, the better.${note ? ` ${note.title}: ${note.text}` : ""}`));
    section("results", c.nav, c.title, c.lead, el("figure", { class: "dl-guide-figure dl-guide-results" }, bars, caption, table));
  }

  // 8. How to present: the story's steps, timed, each saying the figure its step shows.
  {
    const [s1, s2, s3, s4, s5, s6] = steps;
    const say = (fig, text) => el("span", { "data-fig": fig }, T(text));
    const item = (what, words, min) => el("li", {}, el("strong", {}, T(what)), " ", el("span", { class: "vc-guide__say" }, "“", ...words, "”"), " ", el("span", { class: "vc-guide__time" }, `${min} min`));
    const plain = (s) => `${s.claim.before}${s.claim.mark}${s.claim.after}`;
    section("present", "How to present", "Show it in seven minutes",
      "Six steps, seven minutes in all. Close the guide on the first step and move on with Next, the arrow keys or a clicker.",
      el("ol", { class: "vc-guide__path" },
        item(`${s1.number}. ${s1.label}.`, [say("step.challenge", plain(s1)), ` The best entry on the leaderboard loses ${count(Math.abs(F.leaderboard))} points.`], 1),
        item(`${s2.number}. ${s2.label}.`, [say("step.jam", plain(s2))], 1),
        item(`${s3.number}. ${s3.label}.`, [say("step.baseline-score", plain(s3)), " Point at Score."], 1),
        item(`${s4.number}. ${s4.label}.`, [say("step.planner", plain(s4)), " Point at Trains arrived."], 2),
        item(`${s5.number}. ${s5.label}.`, [say("step.best", plain(s5)), ` No dispatcher can score better than −${points(F.floor.total).replace(/\.0$/, ".0")}.`], 1),
        item(`${s6.number}. ${s6.label}.`, [M ? "Switch the breakdowns off: the key figures go back to the runs without them." : "Switch the breakdowns on: every key figure is worked out again with trains breaking down at random."], 1)));
  }
  return out;
}

/** The whole <div class="vc-guide__chapters"> body, as index.html holds it. */
export function chaptersHtml(sections) {
  return sections.map((s) => `\n        <section class="vc-guide__chapter" data-vc-chapter="${esc(s.id)}" data-vc-nav="${esc(s.nav)}">${s.html}</section>`).join("") + "\n      ";
}

/** The claim of a step, as HTML: its figure in a mark. */
export function claimHtml(step) {
  return `${marked(step.claim.before)}<mark>${marked(step.claim.mark)}</mark>${marked(step.claim.after)}`;
}

export { pageHowto };
