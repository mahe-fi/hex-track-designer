# Multi-level layouts

How the designer handles two levels and the ramps between them. Figures are Hex TRAK's unless a hex system is named;
each system's sizes are in `src/systems/` (Rokuhan: [`z-hex-track.md`](z-hex-track.md) §8). Background figures are in
[`background/clearances.md`](background/clearances.md).

**Levels are 60 mm apart** (tile top to tile top) and **tiles are 12 mm thick**, as Train Trax UK's MDF modules, which
leaves about 42 mm above the lower rail: enough for NEM with overhead wire (41 mm) and, just, NMRA Classic (42 mm), but
not NMRA Modern (44 mm).

## 1. Levels

- Each placed tile has a **`level`**: 0 (the ground) or 1 (the upper level), at a height of 60 mm × level. The data
  allows more levels; the app offers two.
- **Both levels are always shown** (§3). Where a level 1 tile lies over a level 0 tile, its base is see-through (and
  casts no shadow), so the track below shows.
- **The active level** is set by the toolbar's level switch (`L`). It decides where palette drops and pastes land, and
  which tile a click picks where both levels have one on the same hex. Page Up / Page Down (or the context menu) move
  the selection up or down a level.
- **Overlap is counted per level.** A level 1 tile above a level 0 tile is normal; two tiles on the same level and hex
  are overlapping.
- **Selections ignore levels:** Shift-click adds neighbours on either level, and Ctrl+A follows neighbours on any level,
  but not from a tile to the one directly above or below it.
- **Connections only count at the same height.** A track end meets the neighbouring tile's track only if it is at the
  same height at the shared edge (same level, or the matching end of a ramp). Otherwise the end is open.
- **Clearance needs no separate check.** Levels only cross where they are fully separated: a flat level 1 tile above a
  flat level 0 tile, always a whole level higher. Nothing may lie above or below a ramp (§2.4), so a crossing with too
  little clearance can't be valid.

## 2. Ramps

### 2.1 Making a ramp

**A ramp has no direction of its own.** It is a run of track whose two ends lead to different levels; which end is low
is read from those ends every time the layout changes.

1. Select the tiles: one continuous run of track, on any levels.
2. Choose **Make ramp** in the context menu.
3. The planner checks the run (§2.2) and that **the track enters at one level and leaves at another**: at one end it
   runs into a tile on one level, at the other end into a tile on another level. Only tiles the track lines up with
   count (not tiles merely beside the end, or tiles parked on top of others): when a ramp climbs over its own start,
   both ends face the same hex. Where the track runs into another ramp's tile, it is followed on through that ramp's
   tiles to where it ends, so a way back down can end on the tile the way up starts on. The ramp's tiles all move to
   the lower level; from then on their level doesn't matter to the ramp, only its ends do. **Remove ramp** turns it back
   into plain tiles.

If the ends change later (the tile at one end is deleted, or its level changes), the ramp follows: it climbs the other
way, or shows as broken (§2.5).

### 2.2 What run can be a ramp

- **One run of track:** the track runs from each tile into the next, from one end to the other, without branching or
  closing into a loop. The selection order doesn't matter; the planner finds the two ends. Only the track counts: other
  tiles, on either level, may border the ramp anywhere, and so may other tiles of the ramp where no track runs between
  them, as when a ramp curls round a hex. The one rule about other tiles is that nothing lies above or below a ramp
  tile (§2.4).
- **Track runs through it:** between each pair of neighbouring tiles, track crosses the shared edge, and the connection
  check finds it connected (no mismatched lanes).
- **Climbing and level track:** a track that runs through the whole ramp and joins a tile on one level at one end and a
  tile on another level at the other **climbs**; every other track on the ramp's tiles **stays level**, on the level its
  ends meet, or the low level when they meet nothing. So a straight + curve tile can climb its straight while its curve
  stays level, and double track can carry one climbing and one level track. At least one track must climb; climbing
  tracks all climb the same way, between the same edges of each tile. Level track may leave through any edge. Which
  tracks climb is worked out from the ends after every change, like the low end.
- **Ramps may share tiles,** as long as each climbs its own track: for example double track whose lanes part, one
  climbing to a level 1 U-turn (ramp A) and the other coming back down from it (ramp B), or two parallel tracks climbing
  opposite ways. **A track climbs in one ramp only**: a later ramp that would climb it again is broken, and Make ramp
  refuses a ramp that would break another. Track that runs through several ramps from one level to another climbs in
  the first ramp, in the order they were made, that it runs through from end to end; in the others it is level, on the
  level of its end on that side of the climb. On a shared tile each ramp has its own grade and heights; tracks the other
  ramp climbs aren't level track to it. Make ramp works on a selection that includes other ramps' tiles, unless it is
  exactly one ramp already; Remove ramp names the ramp it removes (one the selection covers whole, else one of a tile
  only it holds).
- **Junctions don't climb:** turnouts, crossovers and wyes don't (uneven pickup, and cars roll away), which leaves
  straights, curves and S-tracks of any kind. **A junction beside the climbing track stays level**, like level track, but
  only on the ramp's low level, where it lies on the base tile: there is no spacer to raise it, so a junction meeting
  track on another level is refused. A tile with only a junction can't be part of a ramp. R216 curves can climb; the
  grade check (§2.3) warns when they make a ramp too steep.
- **Parked tiles are ignored:** tiles overlapping the run (red, §2.4) don't count in these checks.
- **Any length from one tile up.** A single tile climbs a whole level at about 24%, so its grade will warn.

When a check fails, Make ramp does nothing and a notice says which check failed and on which tile.

### 2.3 Heights and grades

The ramp rises one level (60 mm) from its low end to its high end at an **even grade along the track**: grade = 60 mm ÷
the ramp's total track length, and each tile rises its track length × the grade. A curve tile, with longer track than a
straight, climbs a little more; the grade doesn't jump where a straight meets a curve. Every ramp tile has its own entry
and exit height.

- **Parallel climbing tracks** (double straight, double curve, wide S) share the tile's edge heights, so the tile rises
  by the mean of their track lengths × the grade; level track beside them doesn't count. Each track's own grade is that
  rise over its own length, so an inner track is a little steeper than an outer one.
- **Curve drag:** a curve pulls like extra grade, about 4.445 mm ÷ the radius in mm
  ([`background/clearances.md`](background/clearances.md)): +1.8% on R249, +2.1% on R216. A track's **effective grade**
  is its grade plus its curve drag; a tile shows the highest over its tracks (on a double curve, the inner R216 one).
- **The grade limit** is a setting in the parts panel, **5% by default** (Rokuhan: 4%), compared against the effective
  grade. It is saved with the layout.

Effective grade on the curves by ramp make-up (hand calculation: straight 248 mm, R249 60° arc 249·π/3 = 260.8 mm, R216
arc 216·π/3 = 226.2 mm; e.g. 6 straights + 2 R249: 60 ÷ 2009.5 mm = 3.0%, + 1.8% = 4.8% on the curves):

| Ramp | Grade | Effective on the curves | Against 5% |
|---|---|---|---|
| 4 straights (992 mm) | 6.0% | — | ⚠ |
| 5 straights (1240 mm) | 4.8% | — | ✔ |
| 6 straights (1488 mm) | 4.0% | — | ✔ |
| 4 straights + 2 R249 curves (1513.5 mm) | 4.0% | 5.7% | ⚠ |
| 6 straights + 2 R249 curves (2009.5 mm) | 3.0% | 4.8% | ✔ |
| 6 straights + 2 R216 curves (1940.4 mm) | 3.1% | 5.2% | ⚠ |
| 7 straights + 2 R216 curves (2188.4 mm) | 2.7% | 4.8% | ✔ |

So at 5%, a straight ramp needs 5 tiles, one with two R249 curves 8, and one with two R216 curves 9.

Heights are shown **rounded to 0.1 mm**; exact values are used for the grades.

### 2.4 Nothing above or below a ramp

Levels only cross where they are fully separated (§1). So **a tile on another level above or below a ramp tile is a
conflict**, treated like an overlapping tile: drawn red, counted in the status line and warned about on saving, but not
refused, so tiles can still be parked anywhere while working.

- **Parked tiles on a ramp hex** (on the ramp's own level) are ordinary overlapping work in progress, red until moved.
- **Make ramp** works on a run with tiles above or below it; those tiles turn red.

### 2.5 Keeping ramps up to date

A ramp is stored as the list of its tile ids in run order, from either end. The direction and heights are not stored;
they are worked out from the tiles and the track at the ends, so they follow any change. After every change the run and
its ends are checked again (§2.1, §2.2):

- Moving, turning or mirroring the **whole ramp** keeps it valid.
- Deleting a ramp tile, moving part of the ramp, or turning a single ramp tile usually breaks the run, and removing or
  changing the tile at one end leaves the ramp not joined up to two levels. The ramp is then **broken**: drawn with a
  dashed red outline and counted in the status line ("1 broken ramp"), until it is fixed (undo, or put the tile back) or
  removed. It goes away on its own only with its last tile.
- Copy and paste of a whole ramp copies it as a ramp; copying part of one copies plain tiles.

### 2.6 How ramp tiles are built

Every ramp tile is:

- **one base tile**: the plain scenery tile (no track), standing on the ramp's low level, and
- **one ramp spacer under each climbing track**: a strip of plastic as wide as the track and shaped like it, on which
  the track sits. Its top climbs evenly from its **base height** (the track height at the tile's lower edge) to its
  **top height** (at the upper edge), measured from the base tile's top. It is flat across the track.
- **A tile two ramps share** (§2.2) has one base tile, counted with the first ramp that lists it; the other ramp's list
  says "B1 on A1's base tile". Each ramp lists the spacers of the tracks it climbs.
- **Level track** lies on the base tile when it is on the ramp's low level, with no spacer; on the upper level it sits
  on a **flat spacer** the full level height, listed as "flat, 60 mm".

Spacer **shapes** follow the track: Hex TRAK's straight (248 mm), curve R216 or R249 (60°), S-track (2 × R481 15°) and wide
S (4 × R249 15°); each system lists its own (`spacerShapes` in its primitive set). Curve spacers also differ by which way
they turn going uphill, as a left-turning one is the mirror image of a right-turning one; an S-track turned end for end
is the same shape, so it is named by which way it shifts. Each spacer is made to measure from a parametric model
(shape, hand, base height, top height), so any ramp works and nothing needs printing in advance
([`tile-design.md`](tile-design.md)).

### 2.7 Level supports

How a level 1 tile is held up, with track free to run under it:

- **Always a tile under it.** Every raised tile stands on a tile on the level below; where nothing else goes there, a
  scenery tile. So every support has the same height.
- **Six hexagonal posts per raised tile, one in each corner, not shared.** A hexagon's corners are 120°, like a hex
  tile's, so each post sits with one corner in the tile's corner and two sides along its edges, held in **sockets** in
  the corners of the tiles above and below.
- **Size:** 48 mm visible height (60 mm between levels less the 12 mm tile), sides of 8 mm (16 mm corner to corner,
  13.9 mm across the flats).
- **Why corners:** track crosses an edge only near its middle (lanes at −33, 0 and +33 mm on a 143.2 mm edge), so the
  corners are always free. Over the whole Hex TRAK catalog, no track centreline comes within 37.9 mm of a corner (the wide
  S and the outer R249 curve come closest), or within 34 mm of a post's centre. With a post reaching 8 mm from its centre
  and a train needing 17 mm beside its centreline (NMRA's 34 mm wide outline), that leaves about 9 mm for curve widening
  and tolerances. A catalog test keeps it that way for every system: every tile's track stays more than post side + the
  system's train half-width from every post centre (Hex TRAK: 8 + 17 = 25 mm).
- **The planner counts, doesn't draw:** the parts list (panel, copied text, PDF) gives the number of posts (six per
  raised tile; ramp tiles and tiles parked on top of others don't count), and flags raised tiles with no tile under
  them, as does the status line ("1 raised with nothing under").

## 3. On the canvas

- **Ramp tiles:** chevrons along the track pointing uphill, and the tile's effective grade at its centre ("4.6%"). Entry
  and exit heights appear at the ramp's two ends ("0 mm", "60 mm"), and at every tile edge when the ramp is selected,
  together with each tile's number in the parts list ("A3"). On a tile two ramps share, each ramp gets one line at the
  centre, its number (or letter) and grade ("A1 ⚠ 5.9%"), and their height labels sit on either side of each edge.
- **Steep tiles** (effective grade above the limit): amber hex outline with "⚠ 6.2%". The status line counts them
  ("2 steep ramp tiles", amber), and hovering it shows the steepest grade. Advice only, like open track ends; it doesn't
  block saving.
- **Broken ramps:** dashed red outline (§2.5).
- **Level tinting:** level 1 tiles have their own tint and cast a light shadow, on the canvas and in the PDF; ramp tiles
  shade from the level 0 tint to the level 1 tint along the climb, by their height. The red of overlapping tiles and
  the amber of steep ramp tiles stay on top of the tint.

## 4. Parts list and PDF

- **Ramp tiles are listed tile by tile.** The summary shows the ramp tiles beside the hex count ("14 hexes · 21 track
  pieces · 8 ramp tiles"). A **Ramp parts** section gives the totals (base tiles and spacers) and then, per ramp, each
  tile as its number, its base tile and its spacers with their base and top heights. For a two-tile straight ramp:

  | Tile | Spacer | Base | Top |
  |---|---|---|---|
  | A1 | Straight 248 mm | 0 mm | 30 mm |
  | A2 | Straight 248 mm | 30 mm | 60 mm |

  Double track has two rows per tile, one per spacer. A ramp that doesn't work says why instead. Ramps are lettered A, B,
  C… in the order they were made; tiles are numbered from the low end (A1, A2…), and the numbers appear on the canvas for
  a selected ramp and on every ramp tile in the PDF drawing.
- **Track pieces** for ramp tiles are counted in the normal list, as they are bought the same way.
- **Ready-made modules** (Hex TRAK): the list also gives Train Trax UK's MDF modules to buy instead of printing the
  tiles ([`design.md`](design.md) §5). A raised tile and the tile under it are one Double-Height Module, which needs no
  posts; a ramp tile is a Standard Module with the printed spacers on it, at the same heights, as both are 12 mm thick.
- **PDF:** the drawing shows both levels with the same tints and the ramp tile numbers; the Ramp parts list follows the
  track pieces, and the copied text includes it too.

## 5. File format

Tiles have `level` (missing means 0); the document has `ramps` (`{ id, tileIds }`, in run order) and `gradeLimit`
(percent). Both are optional when reading (missing means no ramps and the system's default limit). A ramp that fails its
checks when loaded is kept, and shows as broken.
