// Icons: Vici's icon set, and the app's own drawings for the few things Vici has no icon for yet.
// An icon is a <span class="vc-icon"> that Vici's stylesheet paints as a mask in the current text
// colour, hidden from screen readers. A drawing of the app's own is set as the span's --_icon with
// element.style.setProperty(), which the content security policy allows (no style attribute in the
// markup). The drawings follow Vici 2.0's icon grid: 24 x 24 with 2 px to spare, 1.75 px strokes with
// square caps and mitred joins, and no round line (guidelines/icons.html, DESIGN.md §11).

/** The app's names for Vici's icons. */
const VICI = {
  play: "play", restart: "refresh", back: "chevron-left", forward: "chevron-right", info: "info",
  close: "close", x: "close", flag: "flag", check: "check", warning: "warning", error: "error", success: "success",
  clock: "clock", chart: "chart-line", globe: "globe", external: "external",
  list: "layers", hub: "grid", pin: "pin", up: "chevron-up", down: "chevron-down", code: "code",
  arrowUp: "arrow-up", more: "more", book: "book", map: "layout", eye: "eye", users: "users", zap: "zap",
  stop: "stop", toStart: "arrow-left", toEnd: "arrow-right"
};

/** The app's own drawings (static, trusted strings; never built from data). */
const DRAWN = {
  // Straight on, then the branch to the left or to the right, as at a switch.
  turnLeft: "<path d='M15 20.5 V12.5 L9.5 7'/><path d='M9 12 V6.5 H14.5'/>",
  turnRight: "<path d='M9 20.5 V12.5 L14.5 7'/><path d='M15 12 V6.5 H9.5'/>",
  // A rail vehicle seen from the front, square, with square lamps (a train).
  train: "<path d='M5.5 3.5 H18.5 V18 H5.5 Z'/><path d='M5.5 11 H18.5'/><path d='M8 18 L6 21 M16 18 L18 21'/><path d='M7.6 13.4 H9.4 V15.2 H7.6 Z M14.6 13.4 H16.4 V15.2 H14.6 Z' fill='black' stroke='none'/>"
};

const masks = new Map();
/** A drawing as the CSS value Vici's .vc-icon masks with: black strokes on a 24 x 24 grid. */
function maskOf(name) {
  if (!masks.has(name)) {
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.75' stroke-linecap='square' stroke-linejoin='miter'>${DRAWN[name]}</svg>`;
    masks.set(name, `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
  }
  return masks.get(name);
}

/** The names icon() knows: Vici's and the app's own. */
export const ICON_NAMES = [...Object.keys(VICI), ...Object.keys(DRAWN)];

/**
 * A Vici icon, <span class="vc-icon vc-icon--NAME" aria-hidden="true">, or one of the app's own
 * drawings in the same form. size (px) sets its size where no Vici component sizes it. An unknown
 * name draws "info".
 */
export function icon(name, size = 20, cls = "") {
  const span = document.createElement("span");
  const own = Object.hasOwn(DRAWN, name);
  const vici = own ? null : VICI[name] || "info";
  span.className = ["vc-icon", vici ? `vc-icon--${vici}` : "app-icon", cls].filter(Boolean).join(" ");
  span.setAttribute("aria-hidden", "true");
  if (own) span.style.setProperty("--_icon", maskOf(name));
  if (size) span.style.setProperty("--vc-icon-size", `${size}px`);
  return span;
}
