// The documents describe the page as it now is: version 2.0.0 on Vici 2.0 at the pinned commit.
// README.md, DESIGN.md, TECH_NOTES.md, DEMO_SCRIPT.md and tests/README.md must name the version where
// they say which it is, the pin where they say where Vici comes from, and nothing the rebuild removed
// (Play and its speeds, hexagons and the honeycomb as the page's form, Vici v1.0.0, the browser
// remembering the grid). The page itself carries the same version (index.html's data-dl-version).
// DEMO_SCRIPT.md must say what the guide's own presenter's script says, sentence for sentence, as
// tools/build-page.mjs writes it into index.html for Köln. No dashes as punctuation in the documents.
// Usage: node tests/docs.mjs   Prints DOCS_OK version=2.0.0
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { APP_ROOT } from "./lib/harness.mjs";

const VERSION = "2.0.0";
const PIN = "bc5a0e6c168528a2f8efdf2c28bbffa9fde5f235";
const read = (f) => readFileSync(path.join(APP_ROOT, f), "utf8");
const fails = [];
const need = (ok, what) => { if (!ok) fails.push(what); };

const DOCS = ["README.md", "DESIGN.md", "TECH_NOTES.md", "DEMO_SCRIPT.md", "tests/README.md"];
for (const f of DOCS) need(existsSync(path.join(APP_ROOT, f)), `${f} is missing`);
if (fails.length) { console.error(fails.join("\n")); process.exit(1); }
const doc = Object.fromEntries(DOCS.map((f) => [f, read(f)]));

need(doc["README.md"].includes(`Version ${VERSION}`), "README.md does not name version 2.0.0");
need(doc["README.md"].includes(PIN) && doc["DESIGN.md"].includes(PIN), "README.md and DESIGN.md do not both name the Vici pin");
need(doc["DESIGN.md"].includes(`Version ${VERSION}`), "DESIGN.md does not name version 2.0.0");
need(doc["DEMO_SCRIPT.md"].includes(`Version ${VERSION}`), "DEMO_SCRIPT.md does not name version 2.0.0");
need(doc["TECH_NOTES.md"].includes(VERSION), "TECH_NOTES.md's verification log has no entry for 2.0.0");
need(new RegExp(`data-dl-version="${VERSION.replace(/\./g, "\\.")}"`).test(read("index.html")), "index.html does not carry data-dl-version 2.0.0");
const viciReadme = read("vici/README.md");
need(viciReadme.includes(PIN) && viciReadme.includes(VERSION), "vici/README.md does not name Vici 2.0.0 at the pin");

// What the rebuild removed must not be described as the page's.
const GONE = [
  [/\bVici v?1\.\d\.\d\b/, "Vici 1.x"],
  [/\bthree speeds\b|\bspeed buttons\b/i, "the playback speeds"],
  [/\bPlay\b(?! button)(?!, no autoplay)/, "Play"],
  [/\bhexagon (rule|cell|pip)s?\b|\bflat-top hexagons\b|\bon Vici's honeycomb\b/i, "hexagons as the page's form"],
  [/\bbrowser remembers the (choice|grid)\b/i, "the grid remembered in the browser"],
  [/\bseven (short )?chapters\b/i, "the old seven-chapter guide"]
];
for (const f of ["README.md", "DESIGN.md", "DEMO_SCRIPT.md", "tests/README.md"]) {
  for (const [re, what] of GONE) {
    const m = doc[f].match(re);
    if (m && !(what === "Play" && /no Play/.test(doc[f].slice(Math.max(0, m.index - 3), m.index + 5)))) need(false, `${f} still describes ${what}: "${m[0]}"`);
  }
}
// No dashes as punctuation: an em or en dash between words (a minus before a figure, a range in a
// table and "—" alone in a table cell are not punctuation).
for (const f of DOCS) {
  doc[f].split("\n").forEach((line, i) => {
    if (/\S — \S|\S—\S|[a-z] – [a-z]/i.test(line.replace(/\| — (?=\|)/g, "|  "))) need(false, `${f}:${i + 1} uses a dash as punctuation`);
  });
}

// The presenter's script: every sentence the guide asks the presenter to say is in DEMO_SCRIPT.md.
const html = read("index.html");
const present = html.match(/data-vc-chapter="present"[\s\S]*?<\/section>/)?.[0] ?? "";
const says = [...present.matchAll(/class="vc-guide__say">([\s\S]*?)<\/span>\s*<span class="vc-guide__time"/g)]
  .map((m) => m[1].replace(/<[^>]+>/g, "").replace(/&#39;/g, "'").replace(/&amp;/g, "&").replace(/[“”]/g, "").replace(/\s+/g, " ").trim());
need(says.length === 6, `the guide's presenter's script has ${says.length} lines, not six`);
const lacking = (script) => says.flatMap((s) => s.split(/(?<=\.) (?=[A-Z])/).filter((x) => !/^Point at /.test(x)).filter((x) => !script.includes(x)));
const script = doc["DEMO_SCRIPT.md"].replace(/\s+/g, " ");
for (const sentence of lacking(script)) need(false, `DEMO_SCRIPT.md lacks the guide's line "${sentence}"`);
// Control: the same comparison on the script with one figure of the guide's first line changed.
const figure = says[0]?.match(/\d[\d,.]*/)?.[0];
const changed = figure ? script.replace(figure, `${figure}1`) : script;
need(figure && lacking(changed).length > 0, "control: a changed figure in DEMO_SCRIPT.md went unnoticed");

if (fails.length) { console.error(fails.map((f) => `✗ ${f}`).join("\n")); process.exit(1); }
console.log(`${DOCS.join(", ")}: version ${VERSION}, Vici 2.0 at ${PIN.slice(0, 7)}, nothing the rebuild removed; DEMO_SCRIPT.md says the guide's ${says.length} lines.`);
console.log(`DOCS_OK version=${VERSION}`);
