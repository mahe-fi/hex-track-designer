# Using the designer

The designer runs in your browser; nothing is installed or sent anywhere. [Open the designer](/app/){target="_self"}.

## Start a layout

- **New** starts an empty layout in a hex system, each with its track: Hex TRAK (KATO Unitrack), Z Hex Track 220 or
  Z Hex Track 275 (Rokuhan), or T Hex Track 180 (Eishindo, T gauge).
- Your layout is saved in the browser as you work, and is there when you come back.
- Give it a name in the toolbar; it is used for the file and the PDF.

## Place tiles

- **Drag a tile** from the palette on the left onto the grid. Tabs sort the tiles by kind (straight, curve, lane change,
  turnout, crossing, scenery); the buttons above them show tiles with 1, 2 or 3 tracks.
- **Fits here:** click an empty hex next to the end of a track, and the palette shows only the tiles that join it, already
  turned the right way. Click one to place it. It works on the active level: on level 1, a hex with a tile only on level
  0 counts as empty.
- **Rotate** with R (Shift+R the other way) or the mouse wheel over a selected tile. **Mirror** with F: a tile with a left and
  right version switches to the other.
- **Move** a tile by dragging it. Hold Alt as you start the drag to move a copy.

## Select and edit

- Click a tile to select it; Shift-click adds or removes neighbouring tiles. Ctrl+A selects everything connected to the
  selection.
- Rotate, mirror, move and delete work on the whole selection. Right-click for the menu of actions.
- Copy, cut and paste with Ctrl+C, Ctrl+X and Ctrl+V. Undo with Ctrl+Z, redo with Ctrl+Shift+Z or Ctrl+Y.

## Check the track

- **Orange marks** are track ends with no tile beyond them.
- **Red marks** are track that doesn't line up with the next tile.
- **Purple marks** are joints where two tiles' track ends meet more than 2 mm apart. Point at one to see the two tiles.
  Check that joint on real track before fixing anything down (see [Building the tiles](/building#fit-between-tiles)).
- **Red tiles** lie on top of another tile, or above or below a ramp: move them to a free hex.
- The status line counts each of these, and shows the tightest curve in the layout.

## Levels and ramps

- **Level 0 / Level 1** in the toolbar sets where new tiles go (L switches). Page Up and Page Down move the selection up
  or down a level.
- Level 1 is drawn tinted. A tile on level 1 needs a tile under it to stand on.
- **Make a ramp:** lay a run of track whose ends lead to a tile on level 0 and a tile on level 1. Select the run's tiles
  (Shift-click), right-click and choose **Make ramp**. The designer works out which end is low, the
  height of every tile and its grade, and marks tiles steeper than the limit.
- Only plain track can climb: straights, curves and S-tracks, no turnouts. Track beside a climbing track can stay level,
  and so can a turnout beside it, on the ramp's low level.

## Parts list

**Parts list** shows what to buy for the layout:

- **Packs to buy:** the pieces rounded up to the maker's packs, with the spare pieces left over.
- **Pieces used:** every track piece, by kind.
- **Ramp parts and level supports:** the spacers with their heights, and the posts.
- **Joints to check:** the joints with the purple marks, naming both tiles.
- **Train Trax UK MDF modules** (Hex TRAK): the modules to buy instead of printing the tiles.
- **Build options:** other pieces that lay the same track (for example 2 × 124 mm instead of one 248 mm straight).
- **Ramps:** the grade limit, when the layout has ramps.

## Save and share

- **Export** saves the layout as a file (.json); **Import** opens one. Files work in any browser.
- **PDF** saves the drawing at a standard scale, on A4, with the parts list.

## Something wrong?

See [Reporting a problem](/report): open an issue on GitHub and attach the exported layout.
