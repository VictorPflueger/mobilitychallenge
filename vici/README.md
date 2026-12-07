# Vici, copied into this prototype

These files come unchanged from Vici, Victor Pflüger's design system
(<https://victorpflueger.github.io/ViciDesign/index.html>), release **v2.0.0** (commit `bc5a0e6c168528a2f8efdf2c28bbffa9fde5f235` on its main branch, the commit every prototype rebuilt on Vici 2.0 shares).
Its `dist/` and `assets/` folders are copied whole, as Vici's prototype brief says. The prototype loads them from here rather than from a CDN, so every page is served from this site alone.

| File here | What it is |
|---|---|
| `dist/vici.css` | Vici's stylesheet, readable |
| `dist/vici.min.css` | The same, minified: the one the page links |
| `dist/vici-theme.js` | Sets the theme before the page is drawn (the visitor's choice, kept under `vc-theme`) |
| `dist/vici.js` | Vici's script: theme toggle, tooltips, the How it works guide, key figures (`Vici.figure`) and the screen's frame |
| `dist/vici-icons.svg` | Vici's icons as a sprite |
| `dist/vici-tokens.css` | The tokens alone, as custom properties |
| `dist/tokens.json` | Vici's token values, light and dark, for scripts and tests (the colour checks read it) |
| `assets/fonts/*.woff2` | Source Serif 4, Source Sans 3 and Source Code Pro, as the stylesheet expects them |
| `assets/fonts/OFL-*.txt` | The SIL Open Font License of each family |
| `assets/brand/*.jpg` | Victor's portrait; the byline uses `portrait-96.jpg` |
| `assets/brand/icons/*` | Victor's app icons, as Vici ships them |
| `assets/docs/*` | Pictures of Vici's documentation, as Vici ships them |
| `assets/logo/*` | Vici's logo files, as Vici ships them |
| `assets/logo/*/*` | The same, by kind |
| `assets/logo/*/*/*` | The same, by kind and size |
| `assets/marks/*` | LinkedIn's and GitHub's marks, with their README and licence |
| `LICENSE` | Vici's licence |

Keep the folder structure: the stylesheet finds the fonts at `../assets/fonts/`. Never edit these
files; a fix belongs in Vici, and comes here with its next release.

**Licence.** `LICENSE` covers all of it.

**Updating.** Copy `dist/` and `assets/` whole from the ViciDesign commit the batch pins, and `LICENSE`,
over these (`rm -rf vici/dist vici/assets && cp -R ../ViciDesign/dist ../ViciDesign/assets vici/`), and
change the release and commit above. Then run `node tests/vici-files.mjs --vici ../ViciDesign` and the
page check (`node tests/vici-check.mjs`).
