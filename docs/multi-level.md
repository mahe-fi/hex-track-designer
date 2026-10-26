# Multi-level layouts: draft (milestone 3.1)

Draft of 2026-10-23, reviewed and agreed the same day. It replaces the fixed ramp rule decided on 2026-10-21
(10 mm per hex, 6 tiles per level, a fixed list of ramp tiles) with a **ramp tool**: select a chain of tiles, make it a ramp, and the planner works out each
tile's heights and grade, and warns when a grade is too steep. Background figures are in
[`background/clearances.md`](background/clearances.md).

Still as decided: **levels are 60 mm apart** (tile top to tile top) and **tiles are 10 mm thick**, which leaves about
44 mm above the lower rail.

## 1. Levels

- Each placed tile gets a **`level`**: 0 (the ground) or 1 (the upper level), at a height of 60 mm × level. Phase 3 has
  two levels; the data allows more later.
- **All levels are always visible, tinted by height** (§3). Level 1 is drawn above level 0, so a level 0 tile under a
  level 1 tile is hidden apart from its tint showing through at the edges of the upper tile.
- **The active level** is set by a toolbar switch (*Level 0 · Level 1*). It decides where tiles dropped from the palette
  land, and which tile a click picks where both levels have one on the same hex. Elsewhere a click picks whatever tile is
  there, on either level.
- **Overlap (milestone 2.3) is counted per level.** A level 1 tile above a level 0 tile is normal, not red. Two tiles on
  the same level and hex are still overlapping work in progress.
- **Connections only count at the same height.** A track end meets the neighbouring tile only if that tile's track is at
  the same height at the shared edge (same level, or the matching end of a ramp). Otherwise the end is open.
- **Clearance needs no separate check.** Levels only cross where they are fully separated: a flat level 1 tile above a
  flat level 0 tile, always 60 mm higher, which is enough. Nothing may lie above or below a ramp (§2.4), so a crossing
  with too little clearance can't be valid.

## 2. Ramps

### 2.1 Making a ramp

Reworked 2026-10-26: **a ramp has no direction of its own.** It is a run of track whose two ends lead to different
levels; which end is low is read from those ends every time the layout changes.

1. Select the tiles: one continuous run of track, on any levels (Shift-click picks neighbours on either level).
2. Choose **Make ramp** in the context menu.
3. The planner checks the run (§2.2) and that **the track enters at one level and leaves at another**: at one end it
   runs into a tile on one level, at the other end into a tile on another level. Only tiles the track lines up with
   count (not tiles merely beside the end, tiles parked on top of others, or tiles of other ramps): when a ramp climbs
   over its own start, both ends face the same hex. The ramp's tiles all move to the lower level; from then on their
   level doesn't matter to the ramp, only its ends do. **Remove ramp** turns it back into plain tiles.

If the ends change later (the tile at one end is deleted, or its level changes), the ramp follows: it climbs the other
way, or shows as not joined up (§2.5). There is no Reverse ramp.

### 2.2 What chain can be a ramp

- **One run of track:** the track runs from each tile into the next, from one end to the other, without branching or
  closing into a loop. The selection order doesn't matter; the planner finds the two ends. Only the track counts: other
  tiles, on either level, may border the ramp anywhere, and so may other tiles of the ramp where no track runs between
  them, as when a ramp curls round a hex (corrected 2026-10-24; the first rule refused tiles touching the chain). The
  one rule about other tiles is that nothing lies above or below a ramp tile (§2.4).
- **Track runs through it:** between each pair of neighbouring tiles, track crosses the shared edge, and the connection
  check finds it connected (no mismatched lanes).
- **No side exits:** every track in a ramp tile runs from the edge it shares with the previous tile to the edge it
  shares with the next. A track leaving through another edge would end at no defined height.
- **No junctions:** no turnouts, crossovers or wyes (uneven pickup, and cars roll away). That leaves straights, curves
  and S-tracks of any kind. **R216 curves are allowed now**; the grade check (§2.3) warns when they make a ramp too steep.
- **Ignores parked tiles:** tiles overlapping the chain (red, §2.4) don't count in these checks.
- **Any length from one tile up.** A single tile climbs a whole level at about 24%, so its grade will warn.

When a check fails, Make ramp does nothing and a notice says which check failed and on which tile.

### 2.3 Heights and grades

The ramp rises 60 mm from its low end to its high end, in **equal steps per tile** (decided 2026-10-23, to suit the
stacked construction in §2.6): a ramp of n tiles has a step of s = 60 mm ÷ n, and tile k climbs from (k − 1) s to k s.
Heights are interpolated tile by tile, so every ramp tile has its own entry and exit height, while each tile type's
wedge is the same all along the ramp.

- **Grade per tile:** the step ÷ the tile's track length. Where a tile has several parallel tracks (double straight,
  wide S), the shortest one counts, because it is the steepest. Curve tiles, with longer or shorter track than a
  straight, get a slightly different grade from straights on the same ramp.
- **Curve drag:** a curve pulls like extra grade, about 4.445 mm ÷ the radius in mm (clearances.md): +1.8% on R249,
  +2.1% on R216. The **effective grade** on a tile is its grade plus its curve drag.
- **The grade limit** is a setting, **5% by default**, compared against the **effective grade** (decided 2026-10-23). It
  is saved with the layout, like the build options.

Effective grade by ramp length (hand calculation: straight 248 mm, R249 60° arc 249·π/3 = 260.8 mm, R216 arc
216·π/3 = 226.2 mm; e.g. 8 tiles: 7.5 mm ÷ 260.8 mm = 2.9%, + 1.8% = 4.7% on R249):

| Tiles | Step | Straight / S | R249 curve | R216 curve |
|---|---|---|---|---|
| 5 | 12 mm | 4.8% | 6.4% ⚠ | 7.4% ⚠ |
| 6 | 10 mm | 4.0% | 5.6% ⚠ | 6.5% ⚠ |
| 7 | 8.6 mm | 3.5% | 5.1% ⚠ | 5.9% ⚠ |
| 8 | 7.5 mm | 3.0% | 4.7% | 5.4% ⚠ |
| 10 | 6 mm | 2.4% | 4.1% | 4.7% |
| 12 | 5 mm | 2.0% | 3.7% | 4.3% |

So at 5%, a straight ramp needs 5 tiles, one with R249 curves 8, and one with R216 curves 10.

Heights are shown **rounded to 0.1 mm**; exact values are used for the grades. (Steps like 8.57 mm are fine for printed
parts.)

### 2.4 Nothing above or below a ramp

Levels only cross where they are fully separated (§1). So **a tile on another level above or below a ramp tile is a
conflict**: it is treated like an overlapping tile from milestone 2.3. That means it is drawn red, counted in the status
line and warned about on saving, but it isn't refused. You can still park tiles anywhere while working.

- **Parked tiles on a ramp hex** (on the ramp's own level) are fine. They are ordinary overlapping work in progress,
  red until moved.
- **Make ramp** works on a chain with tiles above or below it; those tiles turn red.
- A track passing under the high end of a ramp, where there would be room, needs a real clearance check. It is left for
  later.

### 2.5 Keeping ramps up to date

A ramp is stored as the list of its tile ids in chain order, from either end. The direction and heights are not stored;
they are worked out from the tiles and the track at the ends, so they follow any change. After every change the chain
and its ends are checked again (§2.1, §2.2):

- Moving, turning or mirroring the **whole ramp** keeps it valid (the track still runs through it).
- Deleting a ramp tile, moving part of the ramp, or turning a single ramp tile usually breaks the chain, and removing
  or changing the tile at one end leaves the ramp not joined up to two levels. The ramp is then
  **broken**: drawn with a dashed red outline and counted in the status line ("1 broken ramp"), until it is fixed (undo,
  or put the tile back) or removed. It is not silently deleted, unless none of its tiles are left: then there is nothing
  to fix, and the ramp goes with its last tile (added 2026-10-24).
- Copy and paste of a whole ramp copies it as a ramp; copying part of one copies plain tiles.

### 2.6 How ramp tiles are built (decided 2026-10-23)

Ramp tiles are 3D-printed and **stacked** on a flat base:

- **Ramp tile k** of a ramp with step s = one flat base tile + one **spacer** (k − 1) × s high + a **wedge** that rises
  s along the track. The first tile has no spacer.
- Spacers and wedges come from **parameterised CAD designs**: a spacer by its height, a wedge by its tile type and
  rise. So any step works, and nothing needs printing in advance.
- The **wedge** is nearly zero thick at the edge where the track enters and s thick at the exit edge, with a track bed
  that is flat across the track and climbs evenly along it. Away from the track it fades smoothly towards the other
  edges. On curve tiles the track bed follows the arc, so its surface is twisted rather than a plane.
- A ramp of n tiles uses n base tiles, n wedges (all rising s) and n − 1 spacers, of heights s, 2s, … (n − 1) s.

The planner only needs the edge heights for this, so the construction doesn't change the data model. It decides the
parts list (§4). Design details for the CAD side, outside the planner: the wedge can't be truly zero thick at the entry,
so the base tile under a ramp may need to be that much thinner, to keep the track level at the joint; and level 1 tiles
over level 0 track need supports with 44 mm of clearance rather than stacks.

## 3. On the canvas

- **Ramp tiles:** chevrons along the track pointing uphill, and the tile's effective grade at its centre ("4.6%").
  Entry and exit heights appear at the ramp's two ends ("0 mm", "60 mm"), and at every tile edge when the ramp is selected,
  together with each tile's spacer height ("spacer 22.5 mm").
- **Steep tiles** (effective grade above the limit): amber hex outline with "⚠ 6.2%". The status line counts them
  ("2 steep ramp tiles", amber), and hovering it shows the steepest grade. This is advice only, like open track ends; it
  doesn't block saving.
- **Broken ramps:** dashed red outline (§2.5).
- **Level tinting:** each tile's base is tinted by its height: level 0 the usual tan, level 1 a distinct tint (for
  example a cool blue-grey), so both levels read at a glance without hiding either. Level 1 tiles also get a light
  shadow, so it's clear they sit above the ground. Ramp tiles shade from the level 0 tint to the level 1 tint along the
  climb, by their interpolated height, so the tint also shows how far up the ramp a tile is. A small legend by the level
  switch shows the tints.
- The red of overlapping tiles and the amber of steep ramp tiles stay on top of the tint, so warnings still stand out.

## 4. Parts list and PDF

- **Ramp tiles are a separate item** (decided 2026-10-23: a count by type). Hex counts are split: "14 hexes · 8 ramp
  tiles". A **Ramp parts** section counts what to print for the stacks (§2.6): wedges by tile type and rise, spacers by
  height, and flat base tiles. Equal parts from different ramps are added together (heights compared at 0.1 mm). For
  one 8-tile ramp with two R249 curves:

  | Part | Size | Qty |
  |---|---|---|
  | Wedge, straight | rises 7.5 mm | 6 |
  | Wedge, curve R249 | rises 7.5 mm | 2 |
  | Spacer | 7.5, 15, 22.5, 30, 37.5, 45, 52.5 mm | 1 each |
  | Flat base tile | | 8 |

  In the app each spacer height is its own row. Heights per tile, and which spacer goes where, are shown on the canvas
  when a ramp is selected (§3).
  Ramps are lettered A, B, C… in the order they were made, and the letters appear on the canvas and in the PDF.
- **Track pieces** for ramp tiles are still counted in the normal list, because they are bought the same way.
- **PDF:** the drawing shows both levels with the same height tints, and the ramp letters and grades; the Ramp parts
  table follows the parts list.

## 5. File format

Version 2: tiles get `level` (missing means 0, so version 1 files load unchanged); the document gets `ramps`
(`{ id, tileIds }`, low end first) and `gradeLimit` (percent). Both are optional when reading (missing means no ramps and
5%), so version 2 files saved before milestone 3.3 load unchanged. A ramp that fails its checks when loaded is kept, and shows
as broken.

## 6. Milestones

- **3.2 Levels.** `level` on tiles, file version 2, active level switch, height tinting, overlap and connections per
  level/height.
- **3.3 Ramp tool.** Chain checks, Make / Reverse / Remove ramp, interpolated heights (equal steps), grade limit setting,
  tiles above or below ramps marked as conflicts, broken ramps, canvas markers and status counts.
- **3.4 Ramps in the parts list and PDF.** Split hex count, Ramp parts table, both levels and ramp labels in the drawing.

## 7. Open questions

1. ~~"No overlapping on ramps"~~ Decided 2026-10-23: nothing on another level above or below a ramp; parked tiles are
   fine (§2.4).
2. ~~Effective or plain grade~~ Decided 2026-10-23: effective (with curve drag).
3. ~~Compensated or even rise~~ Decided 2026-10-23: even, as equal steps per tile (§2.3), to suit the stacked tiles.
4. ~~Easing~~ Decided 2026-10-23: not now. It could become an optional per-ramp feature later (a gentler first and last
   tile); heights aren't stored, so the file format wouldn't change.
5. ~~Ramp tiles in the parts list~~ Decided 2026-10-23: a count by type (§4).
6. ~~How ramp tiles are built~~ Decided 2026-10-23: stacked 3D-printed parts, flat base + spacers + wedge (§2.6).
