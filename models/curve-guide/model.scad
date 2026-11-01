// Flex track curve guide by Mahe — CC BY-NC-SA 4.0 — https://creativecommons.org/licenses/by-nc-sa/4.0/
//
// A printed guide that holds flex track (Rokuhan R016) in shape on a hex tile: a base plate with a wall either side of
// the track's roadbed, along a curve with an optional straight before and after it (docs/rokuhan-z-scale.md §6,
// docs/tile-design.md). All sizes in mm, angles in degrees. Print flat side down, without supports.
//
// The track's centreline starts at the origin's +x side, at (radius, 0), heading +y, and turns towards `hand` after
// `straight_before`. Plain curves serve both hands (the other way round, a left curve turns right); a guide with a
// straight on one side only is left- or right-handed, as its walls are on top and it can't be turned over.

/* [Track] */

// Radius of the track's centreline (Rokuhan option B: 190.5 on lane 0, 165.5 one lane in, 215.5 one lane out)
radius = 190.5; // [145:0.1:500]

// Angle the curve turns
angle = 60; // [5:1:90]

// Straight before the curve (43.3 for the lane-change curve)
straight_before = 0; // [0:0.1:150]

// Straight after the curve
straight_after = 0; // [0:0.1:150]

// Which way the track turns after the straight before it
hand = "left"; // [left, right]

/* [Channel] */

// Width of the flex track's roadbed (Rokuhan: 16)
roadbed = 16; // [5:0.1:40]

// Play between the roadbed and the walls, both sides together
play = 0.4; // [0:0.1:2]

// Thickness of each wall
wall = 2; // [0.8:0.1:5]

// Thickness of the base plate under the track
base = 1.6; // [0.6:0.1:5]

// Height of the walls above the base plate
wall_height = 2.5; // [0.5:0.1:10]

/* [Hidden] */

$fa = 0.5;
$fs = 0.5;

inner = roadbed + play;
outer = inner + 2 * wall;
top = base + wall_height;

// The channel's cross-section, centred on the track: x across the track, y up.
module profile() {
  polygon([
    [-outer / 2, 0], [outer / 2, 0], [outer / 2, top], [inner / 2, top],
    [inner / 2, base], [-inner / 2, base], [-inner / 2, top], [-outer / 2, top],
  ]);
}

// The channel along a straight `length` long, from the origin along +y.
module straight(length) {
  if (length > 0) translate([0, length, 0]) rotate([90, 0, 0]) linear_extrude(length) profile();
}

module guide() {
  // Before the curve: ends at the curve's start, (radius, 0).
  translate([radius, -straight_before, 0]) straight(straight_before);
  // The curve, anticlockwise (to the left) about the origin.
  rotate_extrude(angle = angle) translate([radius, 0]) profile();
  // After the curve: from its end, along the track.
  rotate([0, 0, angle]) translate([radius, 0, 0]) straight(straight_after);
}

if (hand == "right") mirror([1, 0, 0]) guide();
else guide();
