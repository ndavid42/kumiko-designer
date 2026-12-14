# Kumiko Designer

A browser-based designer for Japanese kumiko lattice panels (shoji screens, ranma transoms, decorative panels).

## Features

- Square 90° and triangle 60° lattices; the 60° lattice can also be rotated 30° so triangle edges run vertically
- Square and triangle cell patterns, including asanoha, stars, diamonds, koshi grids and slats, plus approximations of goma and rindō
- Per-cell rotation, mirror painting (H/V), checker fill, pick and erase tools
- Separate woods and widths for frame, lattice and infill strips, with an editable stain palette
- Panel size in mm, dimension lines and a materials list (strip lengths per wood and width)
- Backlit preview (💡 button or `L`): the panel lit from behind, with lamp brightness, warmth and room-light sliders
- Picture → kumiko: load or drop an image and each cell gets a pattern whose density matches the picture's brightness there, like a halftone mosaic. Includes dithering, brightness/contrast, invert, optional varying strip widths, staining of the darkest cells, a selectable tone palette (showing how much light each pattern lets through), and matching the panel shape to the picture
- Save and load designs as `.json`; export SVG and PNG; undo/redo; autosave in the browser

## Usage

Open `index.html` in any modern browser. It's a single file with no build step and no dependencies.

Or try it online [here](https://ndavid42.github.io/kumiko-designer/).

## File format

Designs are saved as JSON with `"format": "kumiko-designer"`. Each cell stores its pattern (`p`) and, when set, its wood (`w`), strip width in mm (`t`) and rotation step (`a`).
