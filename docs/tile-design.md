# Tile design (for the CAD models)

What the 3D-printed tiles provide. All sizes in mm. Sizes marked *draft* are the current design, not yet printed and
tried; the OpenSCAD models of the tile parts ([#35](https://github.com/mahe-fi/hex-track-designer/issues/35)) and the
measurements they need ([#45](https://github.com/mahe-fi/hex-track-designer/issues/45)) confirm or change them. The
Rokuhan curve guide is the one part already modelled. The planner works from the same numbers (`src/geometry/hex.ts`,
`ports.ts`, `supports.ts`, `src/state/layout.ts`, and each system's sizes in `src/systems/`). The first sections
are Hex TRAK's, for Hex TRAK; [Z Hex Track 220](#rokuhan-z-tiles) and [Z Hex Track 275](#rokuhan-z-l-tiles) tiles follow in their
own sections.

## Basic tile

- **Shape:** a pointy-top hexagon, **248 across the flats** (the length of a KATO S248 straight), so the edges are
  **143.2** long and the corners 143.2 from the centre.
- **Thickness:** **12**, as Train Trax UK's MDF modules (6 mm plate on 6 mm feet), so printed and MDF tiles can stand
  side by side with their track at the same height.
- **Track positions (ports):** track crosses an edge at right angles, at the edge midpoint or **33** either side of it
  (KATO double-track spacing): three lanes, offsets −1, 0 and +1. The rail joint, where one tile's track meets the next,
  is exactly at the tile edge.
- **Every tile has the same base,** scenery tiles included, so any tile can sit next to, under or above any other.

## Where the track sits

Some tiles' track doesn't fit the hex exactly: built from one edge, its other ends miss their ports, most by about 1 and
the #6 turnout's diverging route by 2.3 (the research's fits). The track is placed so the misfit is **spread evenly over
its ends**: each separate track moved by the centre of the smallest circle round its ends' misfits, which leaves every
end at most that circle's radius from its port (the #6 turnout: 1.14 at each of its three ends; R216 curves 0.61). The
planner's joint check assumes this placement, and any track locating features on the printed tile follow it.

## Wire notches at the ports

At **every port position on every edge** (3 lanes × 6 edges = 18 per tile) there is a small notch in the tile's edge for
the wire of a **KATO Terminal Unijoiner (24-818)**. The rail joint sits at the tile edge, so a terminal unijoiner there
can be wired down through the notch, and power can be fed or carried on between tiles through the unijoiners.

- The notches of two neighbouring tiles meet at the shared edge, so the notch can be half on each side.
- It must take the wires from both rails of a track (the rails are 9 apart, either side of the lane's centreline), or
  one notch per rail.
- Where to feed power is up to whoever builds the layout. The planner doesn't count terminal unijoiners or track
  wiring; the notches only make it possible anywhere.
- *Draft size* (the 24-818's wire exit and diameter are not yet measured): **14 wide along the edge, 2.5 deep into each tile, through the full
  thickness.**

## Corner sockets for level support posts

As in [`multi-level.md`](multi-level.md) §2.7. A tile on level 1 stands on six **hexagonal posts** of its own, one in each
corner, on a tile below.

- **Post:** a regular hexagon with **8** sides (16 corner to corner, 13.9 across the flats), **48** visible height
  (levels are 60 apart, tile top to tile top, less the 12 tile).
- **Socket:** in each of the six corners of every tile, top and underside, a hexagonal recess for the post, with one
  corner of the hexagon in the tile's corner and two sides along its edges (both are 120° corners).
- *Draft:* sockets **4 deep**, top and underside, leaving a 4 web, with **0.15 clearance** per side. The tiles rest on
  the post ends, so the printed post length (48 + 2 × 4 = 56) sets the level spacing exactly.
- Track never comes within 34 of a post's centre; the planner's catalog test keeps it at more than 25 (post 8 + half the
  34 wide clearance outline).

## Joining neighbouring tiles

Tiles on one level are held together by **disc magnets just inside their edges**: detachable, no glue.

- **Why magnets:** they need no movement in a particular direction. Track and unijoiners stick out of the edges, so a
  tile has to go into its place however it fits round them, also into a gap between several neighbours; clips, pins
  or dovetails would need it to slide in from one side.
- **Placement:** every edge has **two 6 × 3 magnets, at ±55 from the edge midpoint**, halfway up the tile, axis across
  the edge.
- **Polarity:** the magnet clockwise of the midpoint (seen from above) has its **N pole facing out**, the other **S**.
  A neighbour's edge runs the other way, so N always meets S: any two tiles attract at any rotation. One magnet the
  wrong way round makes that edge repel, which is what the alignment tool (below) prevents.
- **Slot** (*draft sizes*): 6.2 along the edge, 3.2 deep, behind a **0.6 wall** at the edge face, **open at the tile's
  underside** (the top is for scenery) and closed 0.1 above the magnet's top edge (2.9 below the top of a 12 tile). The
  magnet is pushed up into it after printing, standing on edge, until it stops at the roof, which centres it at
  mid-height. Two vertical **crush ribs** on the
  slot's inner wall stand 0.3 into it, a 0.1 press fit, so the magnet stays in, also on a raised tile standing on posts.
  The neighbour's pull goes through the wall, pressing the magnet against plastic, never out of the slot. To take one
  out, pull it down with pliers or a stronger magnet.
- **Checked:** in all six relative rotations every magnet faces one of the other pole on the neighbour,
  lined up, 1.4 apart (two walls and the fit). The slots stay 2.7 clear of the post sockets and 11.9 of the wire
  notches.
- **Limits:** magnets hold well against pulling apart, much less against sliding along the edge (the tiles' fit and the
  unijoiners help there). They sit 22 from the nearest track centreline at the edge, worth keeping in mind with
  couplers that uncouple magnetically. The 1.4 gap costs pull; for more, 8 × 3 discs with a thinner wall, or 10 × 5
  blocks.

## Magnet alignment tool

A printed bar as thick as a tile that stands in for a correctly built neighbour, so tile magnets go in the right way
round every time: two **reference magnets** at the tile magnets' spacing, facing the tile with the poles a neighbour
would have.

- **Markings:** one face engraved **TILE TOP**, the other **UNDERSIDE**, each with arrows pointing at the tile. The tool
  is always laid the same way up as the tile. Three ribs on its tile side drop into the edge's wire notches and centre
  it.
- **Making it, once:** a magnet into each slot, with the pole marked beside the slot (**N** in one, **S** in the other)
  facing the tile side; check with a compass or a magnet marked N. Every tool and tile must follow the same rule, so
  the letters matter, not just making the two opposite.
- **Fitting tile magnets:** the tile upside down (its slots open upwards), the tool against an edge with UNDERSIDE up.
  A magnet dropped into each slot of that edge is turned the right way round by the tool's magnet and pulled against the
  wall; push it home and move to the next edge.
- **Checking a tile:** against an edge, the same way up as the tile, the tool sticks at both ends if both magnets are
  right; an end that pushes away has a magnet the wrong way round. Laid the wrong way up, it pushes away at both ends.

## Test pieces

For tuning a printer's clearances before printing whole tiles (a solid tile is about 520 cm³, a coupon about 21):

- **Test coupon:** one corner of the real tile, 48 along each edge and 22 deep, with exactly the tile's features there:
  a post socket top and underside, a magnet slot in each edge (N facing out on one, S on the other) and a wire notch on
  each edge. Two coupons mate edge to edge as two tiles do, so a pair tests the magnets' pull and polarity through the
  walls, the slot press fit and the notch halves meeting.
- **Test post:** a post 14 long (both socket depths and 6 between), to try in the sockets.
- **What to tune:** the socket clearance, the magnet ribs and fit, the wall in front of the magnet, and the wire notch.
  These are parameters of the models.

## Ramp tiles

As in [`multi-level.md`](multi-level.md) §2.6, a ramp tile is a plain base tile (the scenery tile) with a **spacer** under
each track: a track-wide strip shaped like the track (straight 248, curve R216 or R249 60°, S-track 2 × R481 15°, wide S
4 × R249 15°; curves left or right), flat across the track and climbing evenly from its base height to its top height.
The planner lists every spacer with its heights.

- **Made to measure:** every spacer of a layout comes from its exported layout file, for any number of ramps, each
  with its own grade. The planner works out each spacer's shape, radius, hand (which way a curve turns, or an S-track
  shifts, going uphill), lane and its heights at both ends; the model builds one STL per spacer, named by its part
  number in the planner's ramp parts list, its shape and heights (`A2-1_Curve_R216_R_10p1-20p1`: ramp A, tile 2, first
  track, a right-hand R216 curve from 10.1 to 20.1 above the base tile). Ramps the planner reports as broken are skipped.
- *Draft:* spacers **25 wide** (the assumed Unitrack roadbed width) and **never thinner than 1.0**: the low end of a
  ramp's first spacer is 1.0, a 1 mm step at the joint, as a spacer can't be zero thick.
  A spacer's end lands within about 1.2 of its port (KATO's curve geometry isn't exact; the planner allows 3).

## Printing the tile

The tile is 286 corner to corner, so it needs a print bed of 300 or more. Solid, it would be about 640 cm³ of plastic;
printed with **no bottom shells and sparse infill**, it takes a fraction of that. The underside is then open infill;
the magnet slots and post sockets keep their walls. The design assumes Unitrack is about 6 tall, deck to rail top,
which sets the clearance under level 1 (about 42).

## Z Hex Track 220 tiles

The same design as Hex TRAK's on the 220 mm hex of [`z-hex-track.md`](z-hex-track.md) §4, with the level and ramp figures of
[`background/clearances-z.md`](background/clearances-z.md).

- **Shape:** a pointy-top hexagon, **220 across the flats** (one Rokuhan S220 straight), so the edges are **127.0** long
  and the corners 127.0 from the centre.
- **Thickness:** **10**. Train Trax UK make no Z scale modules to match.
- **Ports:** track crosses an edge at right angles, at the edge midpoint or **25** either side of it (Rokuhan's
  double-track spacing): three lanes, offsets −1, 0 and +1. The rail joint is at the tile edge. A track end may miss its
  port by at most 1 (Rokuhan joiners have little play); the catalog's worst is 0.47.
- **Every tile has the same base,** scenery tiles included.

### Joints and wiring

- **Joints:** every port is bare and loose joiners join the tiles: 2 metal rail joiners and 1 plastic roadbed joiner per
  joint ([`z-hex-track.md`](z-hex-track.md) §7). The planner counts them in the parts list.
- **Wire notches:** as Hex TRAK, a notch at every port position on every edge (18 per tile), half on each side of the
  shared edge, for wires from both rails (6.5 apart, either side of the lane's centreline). Rokuhan has no counterpart to
  KATO's terminal unijoiner that we know of, so the wires would be soldered to the rail joiners.
- **Power feed:** Rokuhan's S220 (R009) has a feed point of its own. A straight tile needs a hole or a channel under it
  for the feeder's cable.

### Joining tiles

Magnets in the edges as Hex TRAK, with the same polarity rule, but not at ±55: on the 127.0 edge that puts a magnet
within 5.4 of the corner, where the post socket takes 8. The spacing keeps the same 2.7 clearance to the sockets and
notches; its value isn't set yet ([#35](https://github.com/mahe-fi/hex-track-designer/issues/35)).

### Corner sockets for level support posts

As Hex TRAK: six hexagonal posts per raised tile, one in each corner, in sockets in the tiles above and below.

- **Post:** a regular hexagon with **8** sides, **40** visible height (levels are **50** apart, tile top to tile top,
  less the 10 tile).
- **Clearance:** track keeps more than **20** from a post's centre (post 8 + half NMRA Modern's 24 wide Z clearance
  outline); the planner's catalog test checks every tile.
- **Under a level:** with Rokuhan track at most 6 tall (assumed), at least **34** is left above the lower
  rail, more than NEM with overhead wire (27) and NMRA Modern (32).

### Ramp tiles

As Hex TRAK: a scenery tile with a spacer under each track, shaped like it and climbing evenly. The Rokuhan spacers:
straight 220; curves R165.5, R190.5 and R215.5 60°; the lane-change curve, 43.3 straight + R165.5 60°, left or right;
and the S-track, 2 × R490 13°. At the 4% default grade limit, one level (50) takes 1250 of track, about 6 straight tiles.
Curves count 3.2 ÷ radius extra (R165.5: +1.9%).

### Printed curve guides

The flex-track curves (R016 bent on a printed guide, [`z-hex-track.md`](z-hex-track.md) §6) are bent on guides made from one parametric OpenSCAD model,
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
  values in its Customizer) and export STL; the test-fit kit (`test-fit/z-hex-track-220/`) has them as STL.
- **Licence:** the models in `models/` are CC BY-NC-SA 4.0 ([`../models/LICENSE`](../models/LICENSE)).

## Z Hex Track 275 tiles

The 275 mm hex of [`z-hex-track.md`](z-hex-track.md) §3, from stock Rokuhan track only. The same scale and
track as Z Hex Track 220, so the same levels, clearances and joints ([`background/clearances-z.md`](background/clearances-z.md));
only the hex is larger. There are **no printed track parts**: every curve is Rokuhan's R195 or R220 30°.

- **Shape:** a pointy-top hexagon, **275 across the flats** (an S220 and an S55 end to end), so the edges are **158.8**
  long and the corners 158.8 from the centre.
- **Thickness:** **10**.
- **Ports:** as Z Hex Track 220: the edge midpoint or **25** either side of it, three lanes, offsets −1, 0 and +1. The rail
  joint is at the tile edge. A track end may miss its port by at most 1; the catalog's worst is 0.47 (the S-track and
  the turnout's diverging route), the curves 0.14.
- **Every tile has the same base,** scenery tiles included.

### Joints and wiring

- **Joints:** as Z Hex Track 220: every port bare, with loose joiners at each joint (2 metal rail joiners and 1 plastic
  roadbed joiner). The planner counts them in the parts list.
- **Wire notches:** as Z Hex Track 220, a notch at every port position on every edge (18 per tile), for wires from both rails
  (6.5 apart), soldered to the rail joiners.
- **Power feed:** every straight tile has an S220 (R009) with its feed point, so a straight tile needs a hole or channel
  under it for the feeder's cable. A straight built from 2 × S110 + S55
  or 5 × S55 (the parts list's other build options) has no feed point.

### Joining tiles

Magnets in the edges as Hex TRAK, with the same polarity rule, and at the same **±55** from the edge midpoint: on the
158.8 edge the magnet's outer side is 21.3 from the corner, 7.8 more than on Hex TRAK's 143.2 edge, so it stays clear
of the post socket; and 19.9 from the outer wire notch (14 wide, at 25), against Hex TRAK's 11.9.

### Corner sockets for level support posts

As Z Hex Track 220: six hexagonal posts per raised tile, **8** sides, **40** visible height (levels **50** apart, less the 10
tile). Track keeps more than **20** from a post's centre; the planner's catalog test checks every tile.

### Ramp tiles

As Hex TRAK: a scenery tile with a spacer under each track, shaped like it and climbing evenly. The Z Hex Track 275
spacers follow the stock track, straight lead-ins included:

| Spacer | Track | Length along the track |
|---|---|---|
| Straight | S220 + S55 | 275 |
| Curve R195, left or right | S25 + R195 60° + S25 (lane 0) | 254.2 |
| Curve R220, left or right | S25 + R220 60° + S25 (outer lane) | 280.4 |
| Lane-change curve R195, left or right | 2 × S25, then R195 30° and R220 30° | 267.3 |
| S-track, left or right | 2 × R490 13° + S55 | 277.4 |

The planner names a curve spacer by its radius and a lane-change curve by its tightest one, R195. At the 4% default
grade limit, one level (50) takes 1250 of track: 5 straight tiles, at 50 ÷ 1375 = 3.6%. Curves count 3.2 ÷ radius
extra (R195: +1.6%).

### Printing the tile

A solid tile is about 640 cm³ and 317.5 corner to corner, so it needs a print bed of about 320 or more: larger than
most printers', so splitting it matters more than for Hex TRAK's 286.
