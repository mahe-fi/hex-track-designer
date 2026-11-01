# Tile design (for the CAD models)

What the 3D-printed tiles must provide, collected from the plan and the multi-level draft. All sizes in mm. The planner
works from the same numbers (`src/geometry/hex.ts`, `ports.ts`, `supports.ts`, `src/state/layout.ts`, and each track
system's sizes in `src/systems/`). The sections up to "Open questions" are HEX TRAK's, for KATO N; Rokuhan Z tiles
follow in [their own section](#rokuhan-z-tiles-option-b).

## Basic tile

- **Shape:** a pointy-top hexagon, **248 across the flats** (the length of a KATO S248 straight), so the edges are
  **143.2** long and the corners 143.2 from the centre.
- **Thickness:** **10**.
- **Track positions (ports):** track crosses an edge at right angles, at the edge midpoint or **33** either side of it
  (KATO double-track spacing): three lanes, offsets −1, 0 and +1. The rail joint, where one tile's track meets the next,
  is exactly at the tile edge.
- **Every tile has the same base,** scenery tiles included, so any tile can sit next to, under or above any other.

## Wire notches at the ports (decided 2026-10-26)

At **every port position on every edge** (3 lanes × 6 edges = 18 per tile) there is a small notch in the tile's edge for
the wire of a **KATO Terminal Unijoiner (24-818)**. The rail joint sits at the tile edge, so a terminal unijoiner there
can be wired down through the notch, and power can be fed or carried on between tiles through the unijoiners.

- The notches of two neighbouring tiles meet at the shared edge, so the notch can be half on each side.
- It must take the wires from both rails of a track (the rails are 9 apart, either side of the lane's centreline), or
  one notch per rail.
- **Still to measure:** where the 24-818 wire leaves the joiner and its diameter, to size the notch.
- Where to feed power is up to whoever builds the layout. The planner doesn't count terminal unijoiners or track
  wiring; the notches only make it possible anywhere.

## Corner sockets for level support posts (decided 2026-10-26)

From [`multi-level.md`](multi-level.md) §2.7. A tile on level 1 stands on six **hexagonal posts** of its own, one in each
corner, on a tile below.

- **Post:** a regular hexagon with **8** sides (16 corner to corner, 13.9 across the flats), **50** visible height
  (levels are 60 apart, tile top to tile top, less the 10 tile).
- **Socket:** in each of the six corners of every tile, top and underside, a hexagonal recess for the post, with one
  corner of the hexagon in the tile's corner and two sides along its edges (both are 120° corners). Socket depth, and so
  the printed post length, is up to the CAD model.
- Track never comes within 34 of a post's centre; the planner's catalog test keeps it at more than 25 (post 8 + half the
  34 wide clearance outline).

## Ramp tiles

From [`multi-level.md`](multi-level.md) §2.6. A ramp tile is a plain base tile (the scenery tile) with a **spacer** under
each track: a track-wide strip shaped like the track (straight 248, curve R216 or R249 60°, S-track 2 × R481 15°, wide S
4 × R249 15°; curves left or right), flat across the track and climbing evenly from its base height to its top height.
The planner lists every spacer with its heights. The very first spacer of a ramp can't be zero thick at its low end, so
it may need a recess or a slightly lowered base tile there to keep the track level at the joint.

## Open questions

- Unitrack height (deck to rail top), assumed about 6: it sets the clearance under level 1 (about 44).
- The 24-818's wire exit and diameter, for the notches.
- How neighbouring tiles are fixed to each other on one level (clips, pins, magnets), beyond the post sockets.

## Rokuhan Z tiles (option B)

Milestone Z.5 of [`rokuhan-z-scale.md`](rokuhan-z-scale.md): the same design as HEX TRAK's, on a smaller hex, with the
level and ramp figures decided in [`background/clearances-z.md`](background/clearances-z.md) (2026-11-01).

- **Shape:** a pointy-top hexagon, **220 across the flats** (one Rokuhan S220 straight), so the edges are **127.0** long
  and the corners 127.0 from the centre.
- **Thickness:** **10**, as HEX TRAK.
- **Ports:** track crosses an edge at right angles, at the edge midpoint or **25** either side of it (Rokuhan's
  double-track spacing): three lanes, offsets −1, 0 and +1. The rail joint is at the tile edge. A track end may miss its
  port by at most 1 (Rokuhan joiners have little play); the catalog's worst is 0.47.
- **Every tile has the same base,** scenery tiles included.

### Joints and wiring

- **Joints:** until the test fit (Z.2) settles the rule, every port is bare and loose joiners join the tiles: 2 metal rail
  joiners and 1 plastic roadbed joiner per joint (study §7). The planner counts them in the parts list.
- **Wire notches:** as HEX TRAK, a notch at every port position on every edge (18 per tile), half on each side of the
  shared edge, for wires from both rails (6.5 apart, either side of the lane's centreline). Rokuhan has no counterpart to
  KATO's terminal unijoiner that we know of, so the wires would be soldered to the rail joiners.
- **Power feed:** Rokuhan's S220 (R009) has a feed point of its own. A straight tile needs a hole or a channel under it
  for the feeder's cable; where on the S220 it sits is still to measure.

### Corner sockets for level support posts

As HEX TRAK: six hexagonal posts per raised tile, one in each corner, in sockets in the tiles above and below.

- **Post:** a regular hexagon with **8** sides, **40** visible height (levels are **50** apart, tile top to tile top,
  less the 10 tile).
- **Clearance:** track keeps more than **20** from a post's centre (post 8 + half NMRA Modern's 24 wide Z clearance
  outline); the planner's catalog test checks every tile.
- **Under a level:** with Rokuhan track at most 6 tall (still to measure), at least **34** is left above the lower
  rail, more than NEM with overhead wire (27) and NMRA Modern (32).

### Ramp tiles

As HEX TRAK: a scenery tile with a spacer under each track, shaped like it and climbing evenly. The Rokuhan spacers:
straight 220; curves R165.5, R190.5 and R215.5 60°; the lane-change curve, 43.3 straight + R165.5 60°, left or right;
and the S-track, 2 × R490 13°. At the 4% default grade limit, one level (50) takes 1250 of track, about 6 straight tiles.
Curves count 3.2 ÷ radius extra (R165.5: +1.9%).

### Printed curve guides

The flex-track curves (R016 bent on a printed guide, study §6) are bent on guides made from one parametric OpenSCAD model,
[`../models/curve-guide/model.scad`](../models/curve-guide/model.scad): a base plate with a wall either side of the
roadbed, along a curve of any radius and angle, with an optional straight before or after it. Its presets
(`meta.yaml`) are the guides the Rokuhan catalog needs, named as in the parts list:

| Preset | Radius | Straight before | Used in |
|---|---|---|---|
| R190.5 60° | 190.5 | — | curves on lane 0 |
| R165.5 60° | 165.5 | — | inner curves (one lane in) |
| R215.5 60° | 215.5 | — | outer curves (one lane out) |
| S43.3 + R165.5 60°, left / right | 165.5 | 43.3 | the lane-change curve, one per hand |

The guide is a **bending tool**, not part of the tile: bend the R016 in it, fit its roadbed pieces, then pin or screw
the track to the tile through the roadbed collars (pins or 1.4 mm screws, per the R016 manual) and take the guide off
for the next curve. One guide of each shape is enough; the parts list says how many flex tracks each one bends. The tile
needs no pocket: the flex track sits on the deck like stock track. A printed or drawn mark of the curve on the deck, or
pilot holes for the pins, helps to place it.

A plain arc's guide serves both hands, as the other way round it turns the other way. The lane-change guide doesn't: its
straight is on one side and its walls are on top, so it can't be turned over. The planner lists left and right ones
apart.

- **Channel:** the 16 roadbed plus 0.4 play, 2 walls, a 1.6 base plate and 2.5 walls above it (4.1 in all), as the
  test-fit guides; all of these are parameters.
- **Printing:** flat side down, no supports; 7.4 to 9.6 cm³ each. Render a preset in desktop OpenSCAD (set the
  values in its Customizer) and export STL; the customizer site of phase 7 will offer them online.
- **Licence:** the models in `models/` are CC BY-NC-SA 4.0 ([`../models/LICENSE`](../models/LICENSE)).

### Open questions (Z)

- Rokuhan track height, deck to rail top (planned as at most 6).
- Where the S220's feed point is, for the cable hole.
- Whether R016's loose roadbed is as tall as stock roadbed, so the rails are level where flex and stock track meet.
- Whether the bent R016 keeps its curve once pinned, with the guide taken off (test fit, study §9).
- The joint rule (study §7), which decides whether ports carry joiners.
