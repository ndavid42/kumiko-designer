# Kumiko Designer

A browser-based designer for Japanese kumiko lattice panels (shoji screens, ranma transoms, decorative panels).

![Kumiko Designer](/docs/images/example.png)

## Features

- Square 90° and triangle 60° lattices; the 60° lattice can also be rotated 30° so triangle edges run vertically
- Square cell patterns: crosses, diamonds, stars, octagons, koshi grids, slats and more
- Triangle (60°) patterns: Mitsugumite, Asanoha, Tsumisshi-Kikko, Tsunoasanoha, Yaeasa, Niyuasanoha, Shippouasanoha (bent arcs), Goma, Kawarigoma, Mikado (Mikadotsunagi), Sakura, Bebten-Kikko, Rindo, Rindo asa-no-ha and Dahlia, plus altitude, inner-triangle, thirds and slat fills. Their geometry is measured from published kumiko drawings
- Rindo, Rindo asa-no-ha and Dahlia orient themselves by position so that "Fill all" builds the full flower layout; the Rotate tool shifts which lattice vertices the flowers centre on
- Strips are clipped to their cell so they never run over the lattice, and strips that meet are mitred (e.g. clean 120° three-way joints); strips that cross simply overlap
- Per-cell rotation, mirror painting (H/V), checker fill; paint, erase, pick and rotate tools in the floating palette at the bottom right of the canvas (shortcuts B, E, I, R). Clicking a cell that already has the brush's pattern rotates it one step
- Wood dropdowns show a colour swatch for each wood
- The version number is shown next to the title. Bump `VERSION` in `js/app.js` with each release
- Separate woods and widths for frame, lattice and infill strips, with an editable stain palette
- Panel size in mm, dimension lines and a materials list (strip lengths per wood and width)
- Backlit preview (💡 button or `L`): the panel lit from behind, with lamp brightness, warmth and room-light sliders
- 3D preview (🧊 button or `3`, three.js): orbit, pan and zoom around the panel with frame, lattice and infill extruded to different depths and washi paper behind, under front light or backlit. A simplified look, without real half-lap joints. Frame, lattice and infill depths are set there (saved with the design and shown in the materials list as width × depth), and the model can be exported as STL (wood only, millimetres) or GLB (with colours and paper)
- Picture → kumiko: load or drop an image and each cell gets a pattern whose density matches the picture's brightness there, like a halftone mosaic. Includes dithering, brightness/contrast, invert, optional varying strip widths, staining of the darkest cells, a selectable tone palette (showing how much light each pattern lets through), and matching the panel shape to the picture
- New, Open and Save icons in the top bar (Ctrl+O, Ctrl+S); the ⋯ icon opens a Save & load dialog to export SVG and PNG or copy/paste JSON; undo/redo; autosave in the browser

![3D preview](/docs/images/3d.png)

## Usage

Open `index.html` in any modern browser. There is no build step: `index.html` holds the markup, `css/style.css` the styles, `js/app.js` the app and `js/i18n.js` the Hungarian texts. The only dependency is three.js for the 3D preview, loaded from a CDN the first time you open it, so that view needs an internet connection; everything else works offline.

Or try it online [here](https://ndavid.eu/kumiko).

## File format

Designs are saved as JSON with `"format": "kumiko-designer"`. Each cell stores its pattern (`p`) and, when set, its wood (`w`), strip width in mm (`t`) and rotation step (`a`).

---

*Built with the help of Claude (Anthropic)*

## Languages

English and Hungarian. The flag switch in the top bar changes the language; the first visit follows the browser's language and the choice is remembered after that. English is the source text in the code; to add or change a Hungarian text, edit `HU` (exact strings) or `HU_RX` (strings with numbers or names in them) in `js/i18n.js`.

## Accessibility

The page passes an automated axe-core scan (WCAG 2.1 AA rules) with every section open and in the Save & load dialog. All controls work from the keyboard, including the wood lists (arrow keys, Enter, Esc). Painting single cells on the canvas still needs a mouse or touch; Fill all, Checker and Picture → kumiko are the keyboard routes.

The favicon (`favicon.svg`, `favicon-32.png`, `apple-touch-icon.png`) and the share image (`og.jpg`, 1200 × 630) sit next to `index.html`. The Open Graph tags point to `https://ndavid.eu/kumiko/`.
