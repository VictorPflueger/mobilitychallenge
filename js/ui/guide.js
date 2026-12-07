// The How it works guide: Vici's guide dialog in index.html (data-vc-guide, data-vc-guide-auto), which
// vici.js opens once per browser tab, moves through by Back, Next and its rail, and reopens from How it
// works. index.html holds Köln's chapters (tools/build-page.mjs); here they are written again for the
// map on screen and its runs (js/guide-html.js, the same code), and the drawings the chapters name
// (data-dl-drawing) are drawn: the network, the pieces of track, the conflicts and the trains' symbols.
// A results chapter's "Show it on the map" closes the guide and opens that step of the story at once.

import { guideSections } from "../guide-html.js";
import { networkDiagram, piecesDiagram, conflictScenes } from "./diagrams.js";
import { trainSwatch } from "./map.js";
import { h } from "../dom.js";

/**
 * Writes the guide for the map on screen. ctx: { F (guideFacts), steps (storySteps), scenario, network,
 * map }; onShow(stepId) opens that step of the story.
 */
export function fillGuide(ctx, { onShow }) {
  const dialog = document.getElementById("guide");
  const sections = guideSections(ctx.F, ctx.steps);
  dialog.querySelector(".vc-dialog__title").textContent = "How the challenge works";
  for (const s of sections) {
    const el = dialog.querySelector(`.vc-guide__chapter[data-vc-chapter="${s.id}"]`);
    if (!el) continue;
    // Only the chapter's content changes, so the rail vici.js built from the sections stays as it is.
    if (el.getAttribute("data-vc-nav") !== s.nav) el.setAttribute("data-vc-nav", s.nav);
    const heading = el.querySelector("h3");
    const keepFocus = heading && document.activeElement === heading;
    el.innerHTML = s.html; // our own markup: every word escaped by js/guide-html.js
    const h3 = el.querySelector("h3");
    if (h3) { h3.tabIndex = -1; if (keepFocus) h3.focus({ preventScroll: true }); }
  }
  draw(dialog, ctx);
  for (const b of dialog.querySelectorAll("[data-dl-show]")) {
    b.addEventListener("click", () => {
      dialog.close("show");
      onShow(b.dataset.dlShow);
    });
  }
  // The bars of the results chapter: their length, set from the script, as the policy allows.
  for (const bar of dialog.querySelectorAll(".vc-bars__bar[data-dl-value]")) bar.style.setProperty("--value", bar.dataset.dlValue);
}

/** Draws every placeholder the chapters hold. */
function draw(root, { scenario, network, map }) {
  for (const slot of root.querySelectorAll("[data-dl-drawing]")) {
    const kind = slot.dataset.dlDrawing;
    let drawing = null;
    if (kind === "network") drawing = networkDiagram(scenario, network, map);
    else if (kind === "pieces") drawing = piecesDiagram();
    else if (kind === "train") drawing = trainSwatch("ontime", "moving");
    else if (kind === "conflicts") {
      // One drawing in four scenes, each with its words under it.
      drawing = h("div", { class: "dl-guide-scenes" }, conflictScenes().map((s) =>
        h("div", { class: "dl-guide-scene", dataset: { scene: s.id } }, s.drawing, h("p", {}, h("strong", {}, s.title), " ", s.text, s.id === "taken" ? slot.dataset.dlTaken : ""))));
    }
    if (drawing) slot.replaceChildren(drawing);
  }
}

/** Opens the guide at its first chapter, as the band's How it works does. */
export function openGuide() {
  if (window.Vici?.guide) window.Vici.guide.open("guide");
  else document.getElementById("guide").showModal();
}
