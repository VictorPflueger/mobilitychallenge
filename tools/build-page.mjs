// Writes the parts of index.html that the page's data decides, for the map the page opens on (Köln,
// without malfunctions): the How it works guide's chapters (js/guide-html.js) and the first step's
// claim. In the browser js/main.js writes the same parts for the map on screen; here they are written
// into the file, so the page reads whole without scripts and Vici's checks read the real guide.
// Usage: node tools/build-page.mjs           rewrite index.html
//        node tools/build-page.mjs --check   exit 1 when index.html is not what this would write
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pageModel, ROOT } from "./page-model.mjs";
import { guideSections, chaptersHtml, claimHtml, marked } from "../js/guide-html.js";
import { DEFAULT_MAP } from "../js/maps.js";

const file = path.join(ROOT, "index.html");
const html = readFileSync(file, "utf8");
const model = pageModel(DEFAULT_MAP, false);
const first = model.steps[0];

const parts = {
  guide: chaptersHtml(guideSections(model.F, model.steps)),
  claim: claimHtml(first),
  sub: marked(first.sub)
};

let out = html;
for (const [name, body] of Object.entries(parts)) {
  const re = new RegExp(`(<!-- build:${name} -->)[\\s\\S]*?(<!-- /build:${name} -->)`);
  if (!re.test(out)) { console.error(`index.html has no <!-- build:${name} --> block`); process.exit(2); }
  out = out.replace(re, (_, a, b) => `${a}${body}${b}`);
}

if (process.argv.includes("--check")) {
  if (out !== html) { console.error("index.html is not up to date: run node tools/build-page.mjs"); process.exit(1); }
  console.log("BUILD_UP_TO_DATE index.html");
} else {
  writeFileSync(file, out);
  console.log(`index.html written: ${model.map.name}, step 1 "${first.label}", ${model.steps.length} steps, guide of ${guideSections(model.F, model.steps).length} chapters`);
}
