// The page icon: a prototype's mark is the icon its card shows on Victor's website, a Vici icon. Vici
// 2.0 sets no icon in a coloured shape, so the page shows it on its own.
//   favicon   favicon.svg is exactly the icon drawn for small sizes, paper on an ink square as Vici
//             draws its own favicon (byte for byte);
//   page      the band's brand and the loading screen show the icon with Vici's classes (the loading
//             screen's at vc-icon--xl), hidden from screen readers beside the name, and no 1.x cell
//             (vc-cell) or former logo is left;
//   website   when a checkout of the website (VictorPflueger/VIP) sits next to this repository, its
//             data/prototypes.js still gives this prototype the same icon and kind. Without one,
//             that part is skipped and says so. If the card changes, the page icon changes with it.
// The values are in tests/lib/prototype.mjs.
// Usage: node tests/page-icon.mjs
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { APP_ROOT } from "./lib/harness.mjs";
import { NAME, PAGE_ICON } from "./lib/prototype.mjs";

const results = [];
const check = (ok, what) => results.push([ok, what]);
const read = (f) => readFileSync(path.join(APP_ROOT, f), "utf8");

// favicon.svg, byte for byte.
const favicon = read("favicon.svg");
check(favicon === PAGE_ICON.favicon, `favicon.svg is exactly the ${PAGE_ICON.icon} icon, paper on ink${favicon === PAGE_ICON.favicon ? "" : ` (${favicon.length} bytes, expected ${PAGE_ICON.favicon.length})`}`);
const html = read("index.html");
check(/<link rel="icon" href="favicon\.svg" type="image\/svg\+xml">/.test(html), "index.html names favicon.svg as the page's icon");

/** The Vici icons in a stretch of markup: [{ classes, icon, hidden }]. */
function icons(markup) {
  const out = [];
  for (const m of markup.matchAll(/<span\b([^>]*\bclass="vc-icon vc-icon--([a-z0-9-]+)[^"]*"[^>]*)><\/span>/g)) {
    const classes = (m[1].match(/\bclass="([^"]*)"/) || [])[1].split(/\s+/).filter(Boolean);
    out.push({ classes, icon: m[2], hidden: /\baria-hidden="true"/.test(m[1]) });
  }
  return out;
}
const section = (re) => (html.match(re) || [])[0] || "";
const brand = section(/<span class="vc-header__brand">[\s\S]*?<\/span>(?=\s*<)(?:[^<]*<\/span>)?/);
const boot = section(/<p class="dl-boot-brand">[\s\S]*?<\/p>/);
const want = (c, extra = []) => c.icon === PAGE_ICON.icon && c.hidden && ["vc-icon", ...extra].every((x) => c.classes.includes(x))
  && c.classes.every((x) => ["vc-icon", `vc-icon--${PAGE_ICON.icon}`, ...extra].includes(x));
const inBrand = icons(brand);
check(inBrand.length === 1 && want(inBrand[0]), `the band's brand shows the icon: vc-icon vc-icon--${PAGE_ICON.icon}, hidden from screen readers (${JSON.stringify(inBrand)})`);
check(brand.replace(/<[^>]+>/g, "").trim() === NAME, `the band's brand names "${NAME}" beside the icon ("${brand.replace(/<[^>]+>/g, "").trim()}")`);
const inBoot = icons(boot);
check(inBoot.length === 1 && want(inBoot[0], ["vc-icon--xl"]) && boot.includes(NAME), `the loading screen shows the icon at vc-icon--xl next to the name (${JSON.stringify(inBoot)})`);
check(!/\bvc-cell\b/.test(html), "no 1.x cell (vc-cell) is left on the page: 2.0 sets no icon in a coloured shape");
check(!/class="brand-mark"/.test(html), "the former logo (brand-mark) is gone from the page");

// The website's card, when its checkout sits next to this repository.
const site = ["VIP", "vip"].map((d) => path.resolve(APP_ROOT, "..", d, "data", "prototypes.js")).find((f) => existsSync(f));
let skipped = null;
if (site) {
  const context = { window: {} };
  vm.runInNewContext(readFileSync(site, "utf8"), context, { filename: site });
  const card = (context.window.PROTOTYPES || []).find((p) => p.name === NAME);
  if (card) {
    const kind = (card.kind || "prototype").trim().toLowerCase();
    check(card.icon === PAGE_ICON.icon, `the website's card shows the icon "${PAGE_ICON.icon}" (it shows "${card.icon}")`);
    check(kind === PAGE_ICON.kind, `the website's card is a ${PAGE_ICON.kind} (it is a ${kind})`);
  } else {
    // Dispatch Lab is new: until the website lists it (README, "A card for Victor's website"), there
    // is no card to compare. Once it is there, its icon and kind are checked like the others'.
    skipped = `the website (${path.relative(APP_ROOT, site)}) does not list ${NAME} yet: no card to compare`;
  }
} else {
  skipped = "no checkout of the website (VIP) next to this repository: its card was not compared";
}

for (const [ok, what] of results) console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
if (skipped) console.log(`SKIP  ${skipped}`);
const failed = results.filter(([ok]) => !ok).length;
if (failed) {
  console.error(`\n${failed} page-icon check(s) failed.`);
  process.exit(1);
}
console.log(`\nThe page icon matches ${NAME}'s card${skipped ? " (the website itself not compared)" : " on the website"}.`);
