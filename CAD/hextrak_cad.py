"""HEX TRAK parts for 3D printing, built in FreeCAD from the numbers in docs/tile-design.md and docs/multi-level.md.

All sizes in mm. Frame: x east, y north, z up, origin at the tile centre on the tile's underside.
Edge e of a tile faces outward at -e * 60° (clockwise from east seen from above, the planner's edge numbering:
0 E, 1 SE, 2 SW, 3 W, 4 NW, 5 NE). Port offsets count 33 mm steps along the edge, positive clockwise.

Run inside FreeCAD with Macro > Execute macro, or from the Python console:
    import sys; sys.path.insert(0, r"<repo>/CAD"); import hextrak_cad; hextrak_cad.build_document(r"<repo>/CAD/hex-trak.FCStd")
It rebuilds CAD/hex-trak.FCStd. The script is the parametric model: change a number below and run it again.
make_spacer() makes any made-to-measure ramp spacer from the planner's parts list.
"""

import math
import os

import FreeCAD as App
import Part

# --- Numbers from the design docs -------------------------------------------------------------------------------

ACROSS_FLATS = 248.0                      # one KATO S248 straight
APOTHEM = ACROSS_FLATS / 2
HEX_SIZE = ACROSS_FLATS / math.sqrt(3)    # corner radius = edge length, about 143.2
TILE_THICKNESS = 10.0
LEVEL_SPACING = 60.0                      # tile top to tile top
TRACK_SPACING = 33.0                      # KATO double-track spacing, lanes at -1, 0, +1
LANES = (-1, 0, 1)
GAUGE = 9.0

POST_SIDE = 8.0                           # regular hexagon post: 16 corner to corner, 13.9 across the flats
POST_VISIBLE = LEVEL_SPACING - TILE_THICKNESS

# --- Choices made here, for the CAD model (see CAD/README.md) ---------------------------------------------------

SOCKET_DEPTH = 4.0           # post socket depth, top and underside; leaves a 2 mm web in the 10 mm tile
SOCKET_CLEARANCE = 0.15      # socket larger than the post on each side, for a printed fit
POST_LENGTH = POST_VISIBLE + 2 * SOCKET_DEPTH   # the tiles rest on the post ends, so this sets the level spacing

WIRE_NOTCH_WIDTH = 14.0      # along the edge: both rails (9 apart) plus room for the wires. Placeholder until the
WIRE_NOTCH_DEPTH = 2.5       #   24-818 terminal unijoiner is measured. Depth into each tile; 5 across both tiles.

SPACER_WIDTH = 25.0          # Unitrack roadbed width (assumed, to be measured)
SPACER_MIN_THICKNESS = 1.0   # thinnest printable end; a spacer is never thinner than this
SPACER_STEP = 4.0            # loft section spacing along the track (chord error under 0.01 mm on R216)

# Joints between neighbouring tiles: disc magnets just inside the tile edges. They need no movement in any direction,
# so a tile goes into its place however it fits round the track's protruding unijoiners. Every edge has a magnet at
# +MAGNET_POSITION (clockwise from the edge midpoint) with its N pole facing out and one at -MAGNET_POSITION with S
# facing out. The neighbour's edge runs the other way, so N always meets S: any two tiles attract at any rotation.
# The magnets are pushed up into slots open at the tile's underside after printing (the top is for scenery), and
# held there by two crush ribs. The positions keep clear of the wire notches (26..40) and the post sockets (from
# 63.6), as far from the track as they can.
MAGNET_POSITION = 55.0       # magnet centre, along the edge from its midpoint
MAGNET_DIAMETER = 6.0        # a common 6 x 3 neodymium disc
MAGNET_THICKNESS = 3.0
MAGNET_WALL = 0.6            # plastic between the magnet and the edge face: flush edges, the pull goes through it
MAGNET_FIT = 0.2             # slot larger than the magnet, in width and depth
MAGNET_HEIGHT = TILE_THICKNESS / 2   # magnet centre above the tile's underside, when pushed up to the slot's roof
MAGNET_RIB = 0.3             # how far each crush rib stands into the slot: 0.1 interference, a press fit
MAGNET_RIB_SPACING = 3.6     # between the two ribs, along the edge


# --- Small helpers ----------------------------------------------------------------------------------------------

def _v(x, y, z=0.0):
    return App.Vector(x, y, z)


def _polygon_face(points):
    """A flat face through the given (x, y) points at z = 0."""
    vs = [_v(x, y) for x, y in points]
    return Part.Face(Part.makePolygon(vs + [vs[0]]))


def edge_normal_angle(e):
    """Outward normal of edge e in radians (edge 0 east, numbered clockwise seen from above)."""
    return math.radians(-60.0 * e)


def corner_angle(c):
    """Direction of corner c in radians: corner c lies between edge c and edge c + 1 (pointy-top hexagon)."""
    return math.radians(-60.0 * c - 30.0)


def port_point(e, offset):
    """Where the centreline of lane `offset` crosses edge e."""
    n = edge_normal_angle(e)
    t = n - math.pi / 2          # clockwise along the edge
    d = offset * TRACK_SPACING
    return (APOTHEM * math.cos(n) + d * math.cos(t), APOTHEM * math.sin(n) + d * math.sin(t))


# --- Level support post and its sockets -------------------------------------------------------------------------

def post_outline(corner, grow=0.0):
    """
    The hexagon a post occupies at tile corner `corner`: one of its corners in the tile's corner and two sides along
    the tile's edges. `grow` enlarges it on every side (for the socket clearance).
    """
    a = corner_angle(corner)
    r = POST_SIDE + grow * 2 / math.sqrt(3)
    cx = (HEX_SIZE - POST_SIDE) * math.cos(a)   # post centre, one post radius in from the tile corner
    cy = (HEX_SIZE - POST_SIDE) * math.sin(a)
    return [(cx + r * math.cos(a + math.radians(60 * k)), cy + r * math.sin(a + math.radians(60 * k)))
            for k in range(6)]


def make_post():
    """One level support post: a hexagonal prism of side 8, standing on the origin."""
    pts = [(POST_SIDE * math.cos(math.radians(60 * k)), POST_SIDE * math.sin(math.radians(60 * k)))
           for k in range(6)]
    return _polygon_face(pts).extrude(_v(0, 0, POST_LENGTH))


# --- Tile -------------------------------------------------------------------------------------------------------

def tile_outline():
    return [(HEX_SIZE * math.cos(corner_angle(c)), HEX_SIZE * math.sin(corner_angle(c))) for c in range(6)]


def wire_notch(e, offset):
    """A slot through the tile at a port, half of the notch the two neighbouring tiles share."""
    n = edge_normal_angle(e)
    t = n - math.pi / 2
    px, py = port_point(e, offset)
    w, d, out = WIRE_NOTCH_WIDTH / 2, WIRE_NOTCH_DEPTH, 1.0   # `out` runs past the edge for a clean cut
    pts = []
    for along, inward in ((-w, -out), (w, -out), (w, d), (-w, d)):
        pts.append((px + along * math.cos(t) - inward * math.cos(n), py + along * math.sin(t) - inward * math.sin(n)))
    face = _polygon_face(pts)
    face.translate(_v(0, 0, -1))
    return face.extrude(_v(0, 0, TILE_THICKNESS + 2))


def _edge_point(e, along, inward):
    """A point given in edge e's own frame: `along` the edge from its midpoint (clockwise), `inward` from the edge."""
    n = edge_normal_angle(e)
    t = n - math.pi / 2
    r = APOTHEM - inward
    return (r * math.cos(n) + along * math.cos(t), r * math.sin(n) + along * math.sin(t))


def magnet_pole(along):
    """Which pole of the magnet at `along` (mm clockwise from the edge midpoint) faces out of the edge: "N" or "S"."""
    return "N" if along > 0 else "S"


def magnet_pocket(e, along):
    """
    The slot for a disc magnet in edge e at `along`, behind a thin wall at the edge face. It's open at the tile's
    underside: the magnet is pushed up, standing on edge, until it stops at the roof, and two vertical crush ribs on
    the slot's inner wall pinch it so it can't drop out. A flat roof prints as a bridge.
    """
    width = MAGNET_DIAMETER + MAGNET_FIT
    depth = MAGNET_THICKNESS + MAGNET_FIT
    roof = MAGNET_HEIGHT + width / 2
    outline = [(-width / 2, MAGNET_WALL), (width / 2, MAGNET_WALL), (width / 2, MAGNET_WALL + depth),
               (-width / 2, MAGNET_WALL + depth)]
    face = _polygon_face([_edge_point(e, along + a, d) for a, d in outline])
    face.translate(_v(0, 0, -1))
    slot = face.extrude(_v(0, 0, roof + 1))
    rib_radius = 0.5
    ribs = []
    for a in (-MAGNET_RIB_SPACING / 2, MAGNET_RIB_SPACING / 2):
        x, y = _edge_point(e, along + a, MAGNET_WALL + depth + rib_radius - MAGNET_RIB)
        ribs.append(Part.makeCylinder(rib_radius, roof + 2, _v(x, y, -1)))
    return slot.cut(Part.makeCompound(ribs))


def magnet_placement(e, along):
    """Where a magnet sits in its pocket: disc centre, axis along edge e's outward normal (the pole facing out)."""
    n = edge_normal_angle(e)
    x, y = _edge_point(e, along, MAGNET_WALL + MAGNET_FIT / 2 + MAGNET_THICKNESS / 2)
    return App.Placement(_v(x, y, MAGNET_HEIGHT), App.Rotation(_v(0, 0, 1), _v(math.cos(n), math.sin(n), 0)))


def make_magnet():
    """A disc magnet, for the demos: centred on the origin, axis along z."""
    return Part.makeCylinder(MAGNET_DIAMETER / 2, MAGNET_THICKNESS, _v(0, 0, -MAGNET_THICKNESS / 2))


def make_tile():
    """
    The base tile every HEX TRAK tile shares: hexagon 248 across the flats, 10 thick, a post socket in each corner
    top and underside, a wire notch at each of the 18 ports, and two magnet pockets in each edge to hold its neighbours.
    """
    tile = _polygon_face(tile_outline()).extrude(_v(0, 0, TILE_THICKNESS))
    cuts = []
    for c in range(6):
        socket = _polygon_face(post_outline(c, SOCKET_CLEARANCE))
        bottom = socket.copy()
        bottom.translate(_v(0, 0, -1))
        cuts.append(bottom.extrude(_v(0, 0, SOCKET_DEPTH + 1)))
        top = socket.copy()
        top.translate(_v(0, 0, TILE_THICKNESS - SOCKET_DEPTH))
        cuts.append(top.extrude(_v(0, 0, SOCKET_DEPTH + 1)))
    for e in range(6):
        for lane in LANES:
            cuts.append(wire_notch(e, lane))
        for along in (-MAGNET_POSITION, MAGNET_POSITION):
            cuts.append(magnet_pocket(e, along))
    return tile.cut(Part.makeCompound(cuts)).removeSplitter()


# --- Test pieces for print tuning -------------------------------------------------------------------------------

TEST_EDGE_LENGTH = 48.0      # along each edge from the corner: takes in the magnet slot and the outer wire notch
TEST_DEPTH = 22.0            # into the tile from each edge: takes in the post sockets


def make_test_coupon(tile_shape=None):
    """
    Corner 0 of the real tile, cut out to print quickly: a post socket top and underside, the N magnet slot of edge 0,
    the S magnet slot of edge 1 and a wire notch on each. Two printed coupons mate edge 0 to edge 1, as two tiles do,
    so they test the magnet pull and polarity, the joint, and the notch halves meeting.
    """
    tile_shape = tile_shape or make_tile()
    c = corner_angle(0)
    corner = (HEX_SIZE * math.cos(c), HEX_SIZE * math.sin(c))
    # Edge 0 runs from corner 5 to corner 0, edge 1 from corner 0 to corner 1.
    along0 = (math.cos(corner_angle(5)) * HEX_SIZE - corner[0], math.sin(corner_angle(5)) * HEX_SIZE - corner[1])
    along1 = (math.cos(corner_angle(1)) * HEX_SIZE - corner[0], math.sin(corner_angle(1)) * HEX_SIZE - corner[1])
    in0 = (-math.cos(edge_normal_angle(0)), -math.sin(edge_normal_angle(0)))
    in1 = (-math.cos(edge_normal_angle(1)), -math.sin(edge_normal_angle(1)))
    k = TEST_EDGE_LENGTH / HEX_SIZE
    p0 = (corner[0] + k * along0[0], corner[1] + k * along0[1])
    p1 = (corner[0] + k * along1[0], corner[1] + k * along1[1])
    outline = [corner, p0, (p0[0] + TEST_DEPTH * in0[0], p0[1] + TEST_DEPTH * in0[1]),
               (p1[0] + TEST_DEPTH * in1[0], p1[1] + TEST_DEPTH * in1[1]), p1]
    face = _polygon_face(outline)
    face.translate(_v(0, 0, -1))
    return tile_shape.common(face.extrude(_v(0, 0, TILE_THICKNESS + 2))).removeSplitter()


def make_test_post():
    """A short level support post, to try in the coupon's sockets: both socket depths and 6 between them."""
    length = 2 * SOCKET_DEPTH + 6.0
    return make_post().common(Part.makeBox(40, 40, length, _v(-20, -20, 0)))


# --- Magnet alignment tool --------------------------------------------------------------------------------------

# A bar that stands in for a correctly built neighbour tile: two reference magnets at the tile magnets' spacing, facing
# the tile with the poles a neighbour would. Held against a tile edge, it pulls each magnet dropped into a slot round
# the right way, and afterwards it sticks at both ends only if both magnets are right. It's as thick as a tile, so it
# lies on the table beside one either way up, and it must lie the same way up as the tile: its faces say TILE TOP and
# UNDERSIDE, with arrows pointing at the tile. Ribs on its tile face drop into the edge's three wire notches and centre
# it. Tool frame: x along the edge (clockwise round the tile, seen from the tile's top), y away from the tile (its
# tile face at y = 0), z up from the table with the tool's TILE TOP face up.
TOOL_LENGTH = 140.0          # along the edge: both magnets and a margin
TOOL_DEPTH = 22.0            # away from the tile
TOOL_RIB_FIT = 0.2           # ribs smaller than the wire notches, per side
TOOL_MARK_DEPTH = 0.6        # engraved markings
TOOL_TEXT_SIZE = 5.0
FONT_FILES = (               # the first one found is used for the engraved markings
    "C:/Windows/Fonts/DejaVuSans-Bold.ttf",
    "C:/Windows/Fonts/arialbd.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/TTF/DejaVuSans-Bold.ttf",
    "/Library/Fonts/Arial Bold.ttf",
    "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
)


def tool_pole(x):
    """
    The pole the tool's magnet at `x` (mm along the tool) turns towards the tile: the opposite of the tile magnet it
    faces, which has N facing out on the clockwise side (see magnet_pole).
    """
    return "S" if magnet_pole(x) == "N" else "N"


def _font_file():
    for path in FONT_FILES:
        if os.path.exists(path):
            return path
    raise RuntimeError("No font for the tool markings; install DejaVu Sans Bold or Arial Bold (see FONT_FILES)")


def _text_face(text, size, centre):
    """
    Text as a flat face at z = 0, centred on `centre` (x, y), read from above by someone holding the tool against a
    tile from outside: upright when looking towards the tile (-y).
    """
    chars = Part.makeWireString(text, _font_file(), size, 0)
    faces = [Part.makeFace(wires, "Part::FaceMakerBullseye") for wires in chars if wires]
    shape = Part.makeCompound(faces)
    bb = shape.BoundBox
    shape.translate(_v(-(bb.XMin + bb.XMax) / 2, -(bb.YMin + bb.YMax) / 2, 0))
    shape.rotate(_v(0, 0, 0), _v(0, 0, 1), 180)
    shape.translate(_v(centre[0], centre[1], 0))
    return shape


def _arrow_face(centre, length=10.0, width=7.0):
    """An arrow pointing at the tile (towards -y), as a flat face at z = 0."""
    x, y = centre
    half, head = width / 2, length * 0.45
    return _polygon_face([(x, y - length / 2), (x + half, y - length / 2 + head), (x + half / 2.5, y - length / 2 + head),
                          (x + half / 2.5, y + length / 2), (x - half / 2.5, y + length / 2),
                          (x - half / 2.5, y - length / 2 + head), (x - half, y - length / 2 + head)])


def _engrave(faces, underside=False):
    """Cutting tools for markings engraved into the tool's top face, or (mirrored, to read from below) its underside."""
    shape = Part.makeCompound(faces)
    if underside:
        shape = shape.mirror(_v(0, 0, 0), _v(1, 0, 0))
        shape.translate(_v(0, 0, -1))
    else:
        shape.translate(_v(0, 0, TILE_THICKNESS - TOOL_MARK_DEPTH))
    return shape.extrude(_v(0, 0, TOOL_MARK_DEPTH + 1))


def make_magnet_tool():
    """
    The magnet alignment tool (see the notes above): a bar as thick as a tile with two reference magnet slots, open at
    the top and marked with the pole to turn towards the tile, centring ribs for the wire notches, and engraved
    TILE TOP and UNDERSIDE faces with arrows pointing at the tile.
    """
    half = TOOL_LENGTH / 2
    tool = Part.makeBox(TOOL_LENGTH, TOOL_DEPTH, TILE_THICKNESS, _v(-half, 0, 0))
    for lane in LANES:
        width = WIRE_NOTCH_WIDTH - 2 * TOOL_RIB_FIT
        depth = WIRE_NOTCH_DEPTH - TOOL_RIB_FIT
        tool = tool.fuse(Part.makeBox(width, depth + 0.01, TILE_THICKNESS,
                                      _v(lane * TRACK_SPACING - width / 2, -depth, 0)))
    cuts = []
    width = MAGNET_DIAMETER + MAGNET_FIT
    depth = MAGNET_THICKNESS + MAGNET_FIT
    floor = MAGNET_HEIGHT - width / 2
    for x in (-MAGNET_POSITION, MAGNET_POSITION):
        slot = Part.makeBox(width, depth, TILE_THICKNESS - floor + 1, _v(x - width / 2, MAGNET_WALL, floor))
        rib_radius = 0.5
        for a in (-MAGNET_RIB_SPACING / 2, MAGNET_RIB_SPACING / 2):
            rib = Part.makeCylinder(rib_radius, TILE_THICKNESS + 2,
                                    _v(x + a, MAGNET_WALL + depth + rib_radius - MAGNET_RIB, -1))
            slot = slot.cut(rib)
        cuts.append(slot)
    mid = TOOL_DEPTH / 2 + 2
    top = [_text_face("TILE TOP", TOOL_TEXT_SIZE, (0, mid)),
           _arrow_face((-29, mid)), _arrow_face((29, mid))]
    top += [_text_face(tool_pole(x), TOOL_TEXT_SIZE + 1, (x, mid + 2)) for x in (-MAGNET_POSITION, MAGNET_POSITION)]
    bottom = [_text_face("UNDERSIDE", TOOL_TEXT_SIZE, (0, mid)), _arrow_face((-31, mid)), _arrow_face((31, mid))]
    cuts += [_engrave(top), _engrave(bottom, underside=True)]
    return tool.cut(Part.makeCompound(cuts)).removeSplitter()


def tool_placement(e):
    """Where the tool sits against edge e of a tile, the same way up: its x clockwise along the edge, y outwards."""
    n = edge_normal_angle(e)
    return App.Placement(_v(APOTHEM * math.cos(n), APOTHEM * math.sin(n), 0),
                         App.Rotation(_v(0, 0, 1), math.degrees(n) - 90))


def tool_magnet_placement(x):
    """A reference magnet in the tool's slot at `x`, in the tool frame: axis along -y, towards the tile."""
    y = MAGNET_WALL + MAGNET_FIT / 2 + MAGNET_THICKNESS / 2
    return App.Placement(_v(x, y, MAGNET_HEIGHT), App.Rotation(_v(0, 0, 1), _v(0, -1, 0)))


# --- Ramp spacers -----------------------------------------------------------------------------------------------

# Track centrelines as segments, starting at the west edge heading east. ("arc", radius, degrees, "L"/"R"):
# L turns north (anticlockwise seen from above).
def spacer_path(shape, radius=None, hand=None):
    """The centreline of a spacer shape as segments: straight 248, curve R216/R249 60°, S-track, wide S."""
    back = {"L": "R", "R": "L"}
    if shape == "straight":
        return [("line", 248.0)]
    if shape == "curve":
        return [("arc", float(radius), 60.0, hand)]
    if shape == "s-track":       # 2 x R481 15°, shifts one track spacing
        return [("arc", 481.0, 15.0, hand), ("arc", 481.0, 15.0, back[hand])]
    if shape == "wide-s":        # 4 x R249 15°, shifts two track spacings
        return [("arc", 249.0, 30.0, hand), ("arc", 249.0, 30.0, back[hand])]
    raise ValueError(f"Unknown spacer shape {shape}")


def segment_length(seg):
    return seg[1] if seg[0] == "line" else seg[1] * math.radians(seg[2])


def sample_path(segments, start, step):
    """Points (x, y, heading, distance along) every `step` mm or less along the path, including both ends."""
    x, y, h = start
    s0 = 0.0
    points = [(x, y, h, 0.0)]
    for seg in segments:
        length = segment_length(seg)
        n = max(1, math.ceil(length / step))
        for i in range(1, n + 1):
            d = length * i / n
            if seg[0] == "line":
                px, py, ph = x + d * math.cos(h), y + d * math.sin(h), h
            else:
                r, sign = seg[1], (1 if seg[3] == "L" else -1)
                turn = sign * d / r
                cx, cy = x - sign * r * math.sin(h), y + sign * r * math.cos(h)   # centre of the arc
                ph = h + turn
                px, py = cx + sign * r * math.sin(ph), cy - sign * r * math.cos(ph)
            points.append((px, py, ph, s0 + d))
        x, y, h = points[-1][:3]
        s0 += length
    return points


def make_spacer(shape, base_height, top_height, radius=None, hand=None, offset=0):
    """
    A made-to-measure ramp spacer (docs/multi-level.md §2.6): a track-wide strip shaped like the track, flat across it,
    its top climbing evenly along the track from `base_height` to `top_height` (mm above the base tile's top).
    `hand` is which way a curve turns, or an S-track shifts, going uphill. Placed in the tile frame on lane `offset`
    of the west edge, standing on the base tile's top (z = 0 here).
    """
    segments = spacer_path(shape, radius, hand)
    start = (-APOTHEM, offset * TRACK_SPACING, 0.0)
    points = sample_path(segments, start, SPACER_STEP)
    total = points[-1][3]
    w = SPACER_WIDTH / 2
    sections = []
    for x, y, h, s in points:
        height = max(SPACER_MIN_THICKNESS, base_height + (top_height - base_height) * s / total)
        nx, ny = -math.sin(h), math.cos(h)          # across the track, to the left
        a, b = _v(x - w * nx, y - w * ny), _v(x + w * nx, y + w * ny)
        sections.append(Part.makePolygon([a, b, b + _v(0, 0, height), a + _v(0, 0, height), a]))
    return Part.makeLoft(sections, True, True)


def spacer_label(shape, base_height, top_height, radius=None, hand=None):
    """A spacer's name like the planner's parts list, with its heights: "Curve_R249_L_10.0-20.3"."""
    name = {"straight": "Straight248", "curve": f"Curve_R{radius}", "s-track": "STrack_R481",
            "wide-s": "WideS_R249"}[shape]
    if hand:
        name += f"_{hand}"
    return f"{name}_{base_height:.1f}-{top_height:.1f}".replace(".", "p")


# Spacer shapes as offered in FreeCAD's property editor, and the keys make_spacer uses for them.
SPACER_SHAPES = {"Straight": "straight", "Curve": "curve", "S-track": "s-track", "Wide S": "wide-s"}


class RampSpacer:
    """
    A ramp spacer as an adjustable FreeCAD object: select it and change BaseHeight, TopHeight (the track heights at its
    low and high end, mm above the base tile), the shape, radius, hand or lane in the property editor, and it rebuilds
    on recompute. Rise, track length and grade are shown read-only. The FreeCAD document stores this class by name,
    so this module must be importable (CAD/ on FreeCAD's Python path) to edit spacers in a saved document.
    """

    def __init__(self, obj, shape="straight", base_height=0.0, top_height=10.0, radius=None, hand=None, offset=0,
                 label_prefix=""):
        obj.Proxy = self
        obj.addProperty("App::PropertyEnumeration", "SpacerShape", "Spacer", "Track shape under the spacer")
        obj.SpacerShape = list(SPACER_SHAPES)
        obj.SpacerShape = next(k for k, v in SPACER_SHAPES.items() if v == shape)
        obj.addProperty("App::PropertyEnumeration", "Radius", "Spacer", "Curve radius (curves only)")
        obj.Radius = ["216", "249"]
        obj.Radius = str(radius or 249)
        obj.addProperty("App::PropertyEnumeration", "Hand", "Spacer",
                        "Which way a curve turns, or an S-track shifts, going uphill (not for straights)")
        obj.Hand = ["L", "R"]
        obj.Hand = hand or "L"
        obj.addProperty("App::PropertyLength", "BaseHeight", "Spacer", "Track height at the low end, above the base tile")
        obj.addProperty("App::PropertyLength", "TopHeight", "Spacer", "Track height at the high end, above the base tile")
        obj.BaseHeight = base_height
        obj.TopHeight = top_height
        obj.addProperty("App::PropertyIntegerConstraint", "Lane", "Spacer", "Lane at the west edge: -1, 0 or +1")
        obj.Lane = (offset, -1, 1, 1)
        obj.addProperty("App::PropertyString", "LabelPrefix", "Spacer", "Put in front of the automatic label")
        obj.LabelPrefix = label_prefix
        for name, tip in (("Rise", "Top height less base height"), ("TrackLength", "Along the track centreline")):
            obj.addProperty("App::PropertyLength", name, "Result", tip)
            obj.setEditorMode(name, 1)
        obj.addProperty("App::PropertyFloat", "GradePercent", "Result", "Rise over track length, in percent")
        obj.setEditorMode("GradePercent", 1)

    def spec(self, obj):
        """The spacer's make_spacer arguments, from its properties."""
        shape = SPACER_SHAPES[obj.SpacerShape]
        return dict(shape=shape, base_height=obj.BaseHeight.Value, top_height=obj.TopHeight.Value,
                    radius=int(obj.Radius) if shape == "curve" else None,
                    hand=obj.Hand if shape != "straight" else None, offset=obj.Lane)

    def execute(self, obj):
        spec = self.spec(obj)
        obj.Shape = make_spacer(**spec)
        length = sum(segment_length(s) for s in spacer_path(spec["shape"], spec["radius"], spec["hand"]))
        rise = spec["top_height"] - spec["base_height"]
        obj.Rise, obj.TrackLength, obj.GradePercent = rise, length, round(100 * rise / length, 2)
        args = {k: v for k, v in spec.items() if k != "offset"}
        obj.Label = obj.LabelPrefix + spacer_label(**args)

    def dumps(self):
        return None

    def loads(self, state):
        return None


def add_spacer(doc, group=None, placement=None, **spec):
    """
    Add an adjustable ramp spacer to `doc` (arguments as for make_spacer, plus `label_prefix`), e.g. for a line of the
    planner's ramp parts: add_spacer(doc, shape="curve", radius=249, hand="L", base_height=10, top_height=20.3).
    """
    obj = doc.addObject("Part::FeaturePython", "Spacer")
    RampSpacer(obj, **spec)
    if placement is not None:
        obj.Placement = placement
    if group is not None:
        group.addObject(obj)
    if App.GuiUp:
        obj.ViewObject.Proxy = 0
        obj.ViewObject.ShapeColor = SPACER_COLOR
    obj.recompute()
    return obj


# --- The document -----------------------------------------------------------------------------------------------

def _add(doc, group, name, shape, placement=None, color=None):
    obj = doc.addObject("Part::Feature", name)
    obj.Shape = shape
    if placement is not None:
        obj.Placement = placement
    group.addObject(obj)
    if color and App.GuiUp:
        obj.ViewObject.ShapeColor = color
    return obj


def _params_sheet(doc):
    sheet = doc.addObject("Spreadsheet::Sheet", "Params")
    rows = [
        ("ACROSS_FLATS", ACROSS_FLATS), ("HEX_SIZE", HEX_SIZE), ("TILE_THICKNESS", TILE_THICKNESS),
        ("LEVEL_SPACING", LEVEL_SPACING), ("TRACK_SPACING", TRACK_SPACING), ("POST_SIDE", POST_SIDE),
        ("POST_LENGTH", POST_LENGTH), ("SOCKET_DEPTH", SOCKET_DEPTH), ("SOCKET_CLEARANCE", SOCKET_CLEARANCE),
        ("WIRE_NOTCH_WIDTH", WIRE_NOTCH_WIDTH), ("WIRE_NOTCH_DEPTH", WIRE_NOTCH_DEPTH),
        ("SPACER_WIDTH", SPACER_WIDTH), ("SPACER_MIN_THICKNESS", SPACER_MIN_THICKNESS),
        ("MAGNET_POSITION", MAGNET_POSITION), ("MAGNET_DIAMETER", MAGNET_DIAMETER),
        ("MAGNET_THICKNESS", MAGNET_THICKNESS), ("MAGNET_WALL", MAGNET_WALL), ("MAGNET_FIT", MAGNET_FIT),
    ]
    sheet.set("A1", "Generated by hextrak_cad.py; edit the script, not this sheet (mm)")
    for i, (name, value) in enumerate(rows, start=2):
        sheet.set(f"A{i}", name)
        sheet.set(f"B{i}", f"{value:.3f}")
    return sheet


# Example spacers: one of each shape, as on a ramp's tiles.
EXAMPLE_SPACERS = [
    dict(shape="straight", base_height=0.0, top_height=10.0),
    dict(shape="curve", radius=249, hand="L", base_height=10.0, top_height=20.5, offset=-1),
    dict(shape="curve", radius=216, hand="R", base_height=20.0, top_height=29.1),
    dict(shape="s-track", hand="L", base_height=30.0, top_height=40.0),
    dict(shape="wide-s", hand="L", base_height=40.0, top_height=50.0, offset=-1),
]

TILE_COLOR = (0.82, 0.72, 0.55)
POST_COLOR = (0.45, 0.55, 0.65)
SPACER_COLOR = (0.75, 0.35, 0.25)
TOOL_COLOR = (0.95, 0.75, 0.15)
POLE_COLORS = {"N": (0.80, 0.20, 0.20), "S": (0.20, 0.35, 0.80)}


def build_document(path):
    """Build the parts and two demo assemblies (a raised tile on posts, a ramp tile) and save to `path`."""
    name = "HexTrak"
    if name in App.listDocuments():
        App.closeDocument(name)
    doc = App.newDocument(name)
    _params_sheet(doc)

    parts = doc.addObject("App::DocumentObjectGroup", "Parts")
    tile_shape = make_tile()
    post_shape = make_post()
    _add(doc, parts, "Tile", tile_shape, color=TILE_COLOR)
    _add(doc, parts, "Post", post_shape, App.Placement(_v(200, 0, 0), App.Rotation()), POST_COLOR)

    spacers = doc.addObject("App::DocumentObjectGroup", "Spacers")
    for i, spec in enumerate(EXAMPLE_SPACERS):
        add_spacer(doc, spacers, App.Placement(_v(320 * i, -350, 0), App.Rotation()), **spec)

    # Demo: a level 1 tile on six posts over a level 0 tile.
    demo = doc.addObject("App::DocumentObjectGroup", "Demo_RaisedTile")
    origin = _v(0, 400, 0)
    _add(doc, demo, "Demo_LowerTile", tile_shape, App.Placement(origin, App.Rotation()), TILE_COLOR)
    _add(doc, demo, "Demo_UpperTile", tile_shape,
         App.Placement(origin + _v(0, 0, LEVEL_SPACING), App.Rotation()), TILE_COLOR)
    seat = TILE_THICKNESS - SOCKET_DEPTH   # post bottom, on the lower tile's socket floor
    for c in range(6):
        a = corner_angle(c)
        centre = _v((HEX_SIZE - POST_SIDE) * math.cos(a), (HEX_SIZE - POST_SIDE) * math.sin(a), seat)
        # The post's corner at 0° must point along `a`, into the tile corner.
        rot = App.Rotation(_v(0, 0, 1), math.degrees(a))
        _add(doc, demo, f"Demo_Post{c}", post_shape, App.Placement(origin + centre, rot), POST_COLOR)

    # Demo: a ramp tile, a base tile with a straight spacer on each of two lanes.
    ramp = doc.addObject("App::DocumentObjectGroup", "Demo_RampTile")
    origin = _v(350, 400, 0)
    _add(doc, ramp, "Demo_RampBase", tile_shape, App.Placement(origin, App.Rotation()), TILE_COLOR)
    for lane in (0, 1):
        add_spacer(doc, ramp, App.Placement(origin + _v(0, 0, TILE_THICKNESS), App.Rotation()), shape="straight",
                   base_height=20.0, top_height=32.0, offset=lane, label_prefix=f"Demo_RampSpacer{lane}_")

    # Demo: three tiles held by magnets, neighbours across edge 0 (east) and edge 5 (north-east), the north-east one
    # turned by two steps to show that N meets S at any rotation. Magnets are shown on the shared edges only, red
    # where N faces out of the tile, blue where S does.
    joint = doc.addObject("App::DocumentObjectGroup", "Demo_Joint")
    origin = App.Placement(_v(-700, 0, 0), App.Rotation())
    magnet_shape = make_magnet()

    def show_magnets(tile_placement, e, label):
        for along in (-MAGNET_POSITION, MAGNET_POSITION):
            pole = magnet_pole(along)
            _add(doc, joint, f"Demo_Magnet_{label}_{pole}", magnet_shape,
                 tile_placement.multiply(magnet_placement(e, along)), POLE_COLORS[pole])

    _add(doc, joint, "Demo_JointTile0", tile_shape, origin, TILE_COLOR)
    for e, turn in ((0, 0), (5, 2)):
        n = edge_normal_angle(e)
        placement = App.Placement(origin.Base + _v(ACROSS_FLATS * math.cos(n), ACROSS_FLATS * math.sin(n), 0),
                                  App.Rotation(_v(0, 0, 1), -60.0 * turn))
        _add(doc, joint, f"Demo_JointTileEdge{e}", tile_shape, placement, TILE_COLOR)
        show_magnets(origin, e, f"Tile0Edge{e}")
        # The neighbour's edge facing back: edge e + 3 in the world, turned back into the neighbour's own numbering.
        show_magnets(placement, (e + 3 - turn) % 6, f"NeighbourEdge{e}")

    # Test pieces, and two coupons mated as they'd be on two tiles: the second is corner 0 of a neighbour across
    # edge 0, turned two steps so its edge 1 faces back.
    tests = doc.addObject("App::DocumentObjectGroup", "TestPieces")
    coupon_shape = make_test_coupon(tile_shape)
    _add(doc, tests, "TestCoupon", coupon_shape, App.Placement(_v(-700, -400, 0), App.Rotation()), TILE_COLOR)
    _add(doc, tests, "TestPost", make_test_post(), App.Placement(_v(-560, -400, 0), App.Rotation()), POST_COLOR)
    mated = doc.addObject("App::DocumentObjectGroup", "Demo_TestPair")
    origin = App.Placement(_v(-1000, -400, 0), App.Rotation())
    n = edge_normal_angle(0)
    neighbour = origin.multiply(App.Placement(_v(ACROSS_FLATS * math.cos(n), ACROSS_FLATS * math.sin(n), 0),
                                              App.Rotation(_v(0, 0, 1), -120.0)))
    _add(doc, mated, "Demo_TestCouponA", coupon_shape, origin, TILE_COLOR)
    _add(doc, mated, "Demo_TestCouponB", coupon_shape, neighbour, TILE_COLOR)
    for label, placement, e, along in (("A", origin, 0, MAGNET_POSITION), ("B", neighbour, 1, -MAGNET_POSITION)):
        pole = magnet_pole(along)
        _add(doc, mated, f"Demo_TestMagnet{label}_{pole}", magnet_shape,
             placement.multiply(magnet_placement(e, along)), POLE_COLORS[pole])

    # The magnet alignment tool, and the tool against edge 0 of a tile with all four magnets, coloured by the pole
    # each turns towards the other part (red N, blue S).
    tools = doc.addObject("App::DocumentObjectGroup", "Tools")
    tool_shape = make_magnet_tool()
    _add(doc, tools, "MagnetTool", tool_shape, App.Placement(_v(-400, -400, 0), App.Rotation()), TOOL_COLOR)
    demo_tool = doc.addObject("App::DocumentObjectGroup", "Demo_MagnetTool")
    origin = App.Placement(_v(-700, -800, 0), App.Rotation())
    _add(doc, demo_tool, "Demo_ToolTile", tile_shape, origin, TILE_COLOR)
    at_edge = origin.multiply(tool_placement(0))
    _add(doc, demo_tool, "Demo_Tool", tool_shape, at_edge, TOOL_COLOR)
    for along in (-MAGNET_POSITION, MAGNET_POSITION):
        pole = magnet_pole(along)
        _add(doc, demo_tool, f"Demo_ToolTileMagnet_{pole}", magnet_shape,
             origin.multiply(magnet_placement(0, along)), POLE_COLORS[pole])
        pole = tool_pole(along)
        _add(doc, demo_tool, f"Demo_ToolMagnet_{pole}", magnet_shape,
             at_edge.multiply(tool_magnet_placement(along)), POLE_COLORS[pole])

    doc.recompute()
    doc.saveAs(path)
    return doc


# --- Spacers for a layout ---------------------------------------------------------------------------------------

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def load_ramp_parts(path):
    """
    The ramp parts of a layout, as written by `pnpm ramp-parts`: from a ramp parts file, or from a layout file exported
    by the planner, which this converts by running `pnpm ramp-parts` in the repository (Node.js and pnpm must be on
    the PATH, with `pnpm install` done), so the heights come from the planner's own ramp code.
    """
    import json
    import shutil
    import subprocess
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    if data.get("format") == "hex-trak-ramp-parts":
        return data
    if data.get("format") != "hex-trak-layout":
        raise ValueError(f"{path} is neither a HEX TRAK layout nor a ramp parts file")
    pnpm = shutil.which("pnpm")   # finds pnpm.cmd on Windows too
    if not pnpm:
        raise RuntimeError("pnpm is not on the PATH; see CAD/README.md, Requirements")
    run = subprocess.run([pnpm, "--silent", "ramp-parts", os.path.abspath(path)], cwd=REPO_ROOT,
                         capture_output=True, text=True, encoding="utf-8")
    if run.stderr.strip():
        print(run.stderr.strip())
    if run.returncode != 0:
        raise RuntimeError(f"pnpm ramp-parts failed: {run.stderr.strip()}")
    return json.loads(run.stdout)


def build_layout_spacers(path, out_dir=None):
    """
    Build every ramp spacer of a layout (a planner export or a ramp parts file) as adjustable objects, one group per
    ramp, labelled with their part numbers ("A2_Curve_R249_L_10p0-20p3"), and write each as STL. Everything goes to
    `out_dir`, by default CAD/export/<layout file name>/, with the FreeCAD document as spacers.FCStd. Ramps that don't
    work are reported and skipped. Returns the document.
    """
    parts = load_ramp_parts(path)
    stem = os.path.splitext(os.path.basename(path))[0]
    out_dir = out_dir or os.path.join(REPO_ROOT, "CAD", "export", stem)
    os.makedirs(out_dir, exist_ok=True)
    doc = App.newDocument("RampSpacers")
    for row, ramp in enumerate(parts["ramps"]):
        if ramp["problem"]:
            print(f"Ramp {ramp['letter']} skipped, it doesn't work: {ramp['problem']}")
            continue
        group = doc.addObject("App::DocumentObjectGroup", f"Ramp_{ramp['letter']}")
        group.Label = f"Ramp {ramp['letter']} ({100 * ramp['grade']:.1f}%)"
        for col, s in enumerate(ramp["spacers"]):
            where = App.Placement(_v(320 * col, -350 * row, 0), App.Rotation())
            obj = add_spacer(doc, group, where, shape=s["shape"], base_height=s["baseHeight"],
                             top_height=s["topHeight"], radius=s["radius"], hand=s["hand"],
                             label_prefix=f"{s['part']}_")
            export_stl(obj, out_dir)
    doc.recompute()
    doc.saveAs(os.path.join(out_dir, "spacers.FCStd"))
    count = sum(len(r["spacers"]) for r in parts["ramps"] if not r["problem"])
    print(f"{count} spacers written to {out_dir}")
    return doc


STL_GROUPS = ("Parts", "Spacers", "TestPieces", "Tools")


def export_stl(obj, folder):
    """Write a part as STL to `folder`, named after its label, in its own frame (the document's layout offset removed)."""
    import MeshPart
    os.makedirs(folder, exist_ok=True)
    out = os.path.join(folder, f"{obj.Label}.stl")
    shape = obj.Shape.copy()
    shape.Placement = App.Placement()
    MeshPart.meshFromShape(Shape=shape, LinearDeflection=0.02, AngularDeflection=math.radians(5)).write(out)
    return out


def export_all_stl(doc, folder):
    """Write every printable part (the Parts, Spacers, TestPieces and Tools groups) as STL to `folder`."""
    return [export_stl(obj, folder) for group in STL_GROUPS for obj in doc.getObject(group).Group]


if __name__ == "__main__" and "__file__" in globals():
    # Run as a macro: build through the imported module, so the document stores the spacers' class as
    # hextrak_cad.RampSpacer (importable when the document is opened again), not __main__.RampSpacer.
    import importlib
    import sys
    here = os.path.dirname(os.path.abspath(__file__))
    if here not in sys.path:
        sys.path.insert(0, here)
    import hextrak_cad
    importlib.reload(hextrak_cad)
    hextrak_cad.export_all_stl(hextrak_cad.build_document(os.path.join(here, "hex-trak.FCStd")),
                               os.path.join(here, "stl"))
