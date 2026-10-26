# Tile design (for the CAD models)

What the 3D-printed tiles must provide, collected from the plan and the multi-level draft. All sizes in mm. The planner
works from the same numbers (`src/geometry/hex.ts`, `ports.ts`, `supports.ts`, `src/state/layout.ts`). The models
themselves, and the sizes chosen there that aren't decided here yet, are in [`../CAD/`](../CAD/README.md).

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

## Joining neighbouring tiles (decided 2026-10-26)

Detachable, no glue, and no particular direction of movement: track and unijoiners stick out of the edges, and a tile
may go into a gap between several neighbours. So: **disc magnets just inside the tile edges**, two per edge at ±55
from the edge midpoint, pushed after printing into slots open at the tile's underside (the top is for scenery) and
held by crush ribs. The one clockwise of the midpoint
has N facing out, the other S; a neighbour's edge runs the other way, so N meets S and any two tiles attract at any
rotation. Sizes in [`../CAD/README.md`](../CAD/README.md).

## Ramp tiles

From [`multi-level.md`](multi-level.md) §2.6. A ramp tile is a plain base tile (the scenery tile) with a **spacer** under
each track: a track-wide strip shaped like the track (straight 248, curve R216 or R249 60°, S-track 2 × R481 15°, wide S
4 × R249 15°; curves left or right), flat across the track and climbing evenly from its base height to its top height.
The planner lists every spacer with its heights. The very first spacer of a ramp can't be zero thick at its low end, so
it may need a recess or a slightly lowered base tile there to keep the track level at the joint.

## Open questions

- Unitrack height (deck to rail top), assumed about 6: it sets the clearance under level 1 (about 44).
- The 24-818's wire exit and diameter, for the notches.
- Whether 6 × 3 magnets pull hard enough through the two 0.6 walls (to test with a printed pair of edges).
