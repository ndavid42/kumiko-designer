# Kumiko Designer

A browser-based designer for Japanese kumiko lattice panels (shoji screens, ranma transoms, decorative panels).

## Features

- Square 90° and triangle 60° lattices; the 60° lattice can also be rotated 30° so triangle edges run vertically
- Square and triangle cell patterns, including asanoha, stars, diamonds, koshi grids and slats, plus approximations of goma and rindō
- Per-cell rotation, mirror painting (H/V), checker fill, pick and erase tools
- Separate woods and widths for frame, lattice and infill strips, with an editable stain palette
- Panel size in mm, dimension lines and a materials list (strip lengths per wood and width)
- Save and load designs as `.json`; export SVG and PNG; undo/redo; autosave in the browser

## Usage

Open `index.html` in any modern browser. It's a single file with no build step and no dependencies.

To try it online, enable GitHub Pages for this repository (Settings → Pages → Deploy from branch → `main` / root). It will then be served at `https://<your-username>.github.io/<repo-name>/`.

## File format

Designs are saved as JSON with `"format": "kumiko-designer"`. Each cell stores its pattern (`p`) and, when set, its wood (`w`), strip width in mm (`t`) and rotation step (`a`).

---

*Built with the help of Claude (Anthropic)*
