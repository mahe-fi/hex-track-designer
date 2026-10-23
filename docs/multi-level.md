# Multi-level layouts: draft (milestone 3.1)

Draft of 2026-10-23, for review. It replaces the fixed ramp rule decided on 2026-10-21 (10 mm per hex, 6 tiles per level,
a fixed list of ramp tiles) with a **ramp tool**: select a chain of tiles, make it a ramp, and the planner works out each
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

1. Select a chain of tiles on the active level (Shift-click, as for any group).
2. Choose **Make ramp** (toolbar button or context menu).
3. The planner checks the chain (§2.2), puts the low end at the active level and the high end one level up, and shows
   the grades. **Reverse ramp** swaps the ends; **Remove ramp** puts the tiles back on the level of the low end.

The low end is the end whose outer neighbour is on the active level. When both or neither are, it's the first tile
selected, and Reverse fixes it if that's wrong.

### 2.2 What chain can be a ramp

- **A simple path:** each tile shares an edge with the next, and no tile touches the chain anywhere else. The selection
  order doesn't matter; the planner finds the two ends.
- **Track runs through it:** between each pair of neighbouring tiles, track crosses the shared edge, and the connection
  check finds it connected (no mismatched lanes).
- **No side exits:** every track in a ramp tile runs from the edge it shares with the previous tile to the edge it
  shares with the next. A track leaving through another edge would end at no defined height.
- **No junctions:** no turnouts, crossovers or wyes (uneven pickup, and cars roll away). That leaves straights, curves
  and S-tracks of any kind. **R216 curves are allowed now**; the grade check (§2.3) warns when they make a ramp too steep.
- **Ignores parked tiles:** tiles overlapping the chain (red, §2.4) don't count in these checks.
- Any length from one tile up. A short ramp is allowed, but its grade will warn.

When a check fails, Make ramp does nothing and a notice says which check failed and on which tile.

### 2.3 Heights and grades

The ramp rises 60 mm from its low end to its high end. **Heights are interpolated along the track**, so every ramp
tile has its own entry height and exit height, which are the heights at its two shared edges. The rise is shared out
by track length, not by hex count, so a longer curve tile climbs more than a straight one.

- **Track length per tile:** where a tile has several parallel tracks (double straight, wide S), the shortest one counts,
  because it is the steepest.
- **Curve drag:** a curve pulls like extra grade, about 17.5 ÷ radius in inches (clearances.md): +1.8% on R249,
  +2.1% on R216. The **effective grade** on a tile is its grade plus its curve drag.
- **Even rise (decided 2026-10-23):** the grade is the same on every tile, 60 mm ÷ the ramp's total track length, so each
  tile rises its track length × that grade. Curve tiles therefore have the highest effective grade, and they are the ones
  the limit catches. (Compensated rise, with curves climbing less so the effective grade is equal everywhere, was
  considered and not chosen.)
- **The grade limit** is a setting, **5% by default**, compared against the **effective grade** (decided 2026-10-23). It
  is saved with the layout, like the build options.

Worked examples (hand calculation: straight 248 mm, R249 60° arc 249·π/3 = 260.8 mm, R216 arc 216·π/3 = 226.2 mm):

| Ramp | Grade | Effective on the curves | Against 5% |
|---|---|---|---|
| 4 straights (992 mm) | 6.0% | — | ⚠ |
| 5 straights (1240 mm) | 4.8% | — | ✔ |
| 6 straights (1488 mm) | 4.0% | — | ✔ |
| 4 straights + 2 R249 curves (1513.5 mm) | 4.0% | 5.7% | ⚠ |
| 6 straights + 2 R249 curves (2009.5 mm) | 3.0% | 4.8% | ✔ |
| 6 straights + 2 R216 curves (1940.4 mm) | 3.1% | 5.2% | ⚠ |
| 7 straights + 2 R216 curves (2188.4 mm) | 2.7% | 4.8% | ✔ |

So a straight ramp needs 5 tiles; with two R249 curves it needs 8, with two R216 curves 9.

Heights are shown and listed **rounded to 0.5 mm**. Exact values are used for the grades.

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

A ramp is stored as the ordered list of its tile ids. The heights are not stored; they are worked out from the tiles, so
they follow any change. After every change the chain is checked again (§2.2):

- Moving, turning or mirroring the **whole ramp** keeps it valid (the track still runs through it).
- Deleting a ramp tile, moving part of the ramp, or turning a single ramp tile usually breaks the chain. The ramp is then
  **broken**: drawn with a dashed red outline and counted in the status line ("1 broken ramp"), until it is fixed (undo,
  or put the tile back) or removed. It is not silently deleted.
- Copy and paste of a whole ramp copies it as a ramp; copying part of one copies plain tiles.

## 3. On the canvas

- **Ramp tiles:** chevrons along the track pointing uphill, and the tile's effective grade at its centre ("4.6%").
  Entry and exit heights appear at the ramp's two ends ("0 mm", "60 mm"), and at every tile edge when the ramp is selected.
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

- **Ramp tiles are a separate item.** Hex counts are split: "14 hexes · 6 ramp tiles". A **Ramp tiles** section lists every
  ramp tile, because each one is built to its own heights:

  | Ramp | # | Tile | In | Out | Grade (effective) |
  |---|---|---|---|---|---|
  | A | 1 | Straight | 0 mm | 10 mm | 4.0% |
  | A | 2 | Curve R249 | 10 mm | 20 mm | 4.0% (5.7% ⚠) |

  Ramps are lettered A, B, C… in the order they were made, and the letters appear on the canvas and in the PDF.
- **Track pieces** for ramp tiles are still counted in the normal list, because they are bought the same way.
- **PDF:** the drawing shows both levels with the same height tints, and the ramp letters and grades; the Ramp tiles
  table follows the parts list.
- Supports (KATO incline piers, or a builder's own risers) are not counted in phase 3 (open question 6).

## 5. File format

Version 2: tiles get `level` (missing means 0, so version 1 files load unchanged); the document gets `ramps`
(`{ id, tileIds }`, low end first) and `gradeLimit` (percent). A ramp that fails its checks when loaded is kept, and shows
as broken.

## 6. Milestones

- **3.2 Levels.** `level` on tiles, file version 2, active level switch, height tinting, overlap and connections per
  level/height.
- **3.3 Ramp tool.** Chain checks, Make / Reverse / Remove ramp, interpolated heights (even rise), grade limit setting,
  tiles above or below ramps marked as conflicts, broken ramps, canvas markers and status counts.
- **3.4 Ramps in the parts list and PDF.** Split hex count, Ramp tiles table, both levels and ramp labels in the drawing.

## 7. Open questions

1. ~~"No overlapping on ramps"~~ Decided 2026-10-23: nothing on another level above or below a ramp; parked tiles are
   fine (§2.4).
2. ~~Effective or plain grade~~ Decided 2026-10-23: effective (with curve drag).
3. ~~Compensated or even rise~~ Decided 2026-10-23: even rise.
4. **Easing** (a gentler first and last tile, to soften the kink at each end): leave out for now?
5. **Ramp tiles in the parts list:** is one row per ramp tile with its heights (§4) what you had in mind, or a count of
   ramp tiles by type?
6. **How ramp tiles are built:** track on piers above a flat tile, or a tilted tile? The planner only needs the edge
   heights either way, but this decides whether supports could be added to the parts list later.
