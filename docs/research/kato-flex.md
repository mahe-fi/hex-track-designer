# Flex track on Hex TRAK tiles

Can N-scale flex track, joined to Unitrack through KATO's conversion piece, build Hex TRAK tiles the stock lineup can't?
**No.** No tile with a 60° flex curve fits the 248 mm hex, worked out by hand below; no search was written. So Hex TRAK
has no flex tiles. Flex track on printed guides is used for Z Hex Track 220 ([`rokuhan/README.md`](rokuhan/README.md)).

## The conversion piece

KATO **20-045, S62J**: a 62 mm Unitrack straight with a Unijoiner at one end and a conventional rail joiner at the other,
so it joins Unitrack to conventional N-scale track and flex track ([`../background/kato-unitrack-lineup.md`](../background/kato-unitrack-lineup.md)).
Each flex track needs one at both ends: the next tile's track and any stock piece on the same tile are Unitrack.

## Why no flex curve fits

A plain track joins a port on one edge to a port on another edge, so it turns 60° (120° turns are tighter still). One flex
curve per track means one arc between two straights. The arc has to touch both port lines, the lines through the two ports
along the track direction. An arc of radius *R* turning 60° touches each line *R* · tan 30° = 0.577 *R* before the point
where the lines meet. The distance from each port to that point therefore limits the radius. The conversion piece takes
62 mm of that distance.

Distances below are from the app's port positions (lanes 33 mm apart, ports on the hex edge, 124 mm from the centre on the
middle lane). The figures are for the shorter of the two distances.

| 60° turn, lanes | Port to meeting point | Widest curve | With two 62 mm conversion pieces | Stock curve already |
|---|---|---|---|---|
| middle → middle | 124 mm (the hex centre) | 124 / 0.577 = R215 | 62 / 0.577 = R107 | R216 (the deck's 60° curve) |
| outer → outer, outside of the turn | 143.1 mm | R248 | 81.1 / 0.577 = R140 | R249 |
| lane change, or inner → inner | 104.9 mm | R182 | 42.9 / 0.577 = R74 | R183 (left out: needs cut track) |

So:

- **With the conversion pieces**, no 60° curve fits at any radius Hex TRAK would take (R216 or wider),
  nor at any radius above R140.
- **Without them** (flex track joining Unitrack some other way), a curve of R216 or wider reaches only the ports that the
  stock R216 and R249 curves already reach. The hex was sized for R216 as its tightest curve, so there is no room for
  anything wider.

Only the track after a turnout or wye turns by other angles (15° or 45° to reach a port). Two conversion pieces there add
124 mm of straight track to a continuation that is already short of room, and the stock R481 and R718 curves cover the 15°
turns. That case was not searched.

## When to look again

If KATO or another maker sells a flex track that takes Unijoiners directly, or a shorter conversion piece, the middle and
outer rows above say what it could reach: still nothing wider than the stock curves. Flex track would only help KATO with a
larger hex, or with curves tighter than R216.
