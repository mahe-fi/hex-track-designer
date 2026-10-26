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

# Joints between neighbouring tiles: vertical sliding dovetails moulded into the edges, no loose parts. Every edge
# has a tongue at +JOINT_POSITION and a groove at -JOINT_POSITION (along the edge, clockwise from its midpoint). The
# neighbour's edge runs the other way, so a tongue always meets a groove, whichever way either tile is turned. A tile
# drops straight down into place, even into a gap with neighbours on several sides, and lifts straight up again;
# sideways it's locked. Nothing is inserted from the top (scenery) or from below (the layout stays put). The
# positions keep clear of the wire notches (26..40) and the post sockets (from 63.6).
JOINT_POSITION = 52.0        # tongue and groove centre, along the edge from its midpoint
JOINT_NECK = 7.0             # dovetail width at the tile edge
JOINT_END = 13.0             # dovetail width at its far end
JOINT_LENGTH = 7.0           # how far the tongue stands out of the edge
JOINT_CLEARANCE = 0.15       # per side, in the groove: a sliding fit for printed parts
JOINT_LEAD_IN = 0.8          # chamfer on the tongue's bottom edges, so a dropped tile finds its grooves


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


def _dovetail_outline(grow=0.0):
    """The dovetail in edge-local coordinates (x out of the tile, y along the edge), enlarged by `grow` per side."""
    neck, end = JOINT_NECK / 2 + grow, JOINT_END / 2 + grow
    length = JOINT_LENGTH + grow
    return [(0.0, -neck), (length, -end), (length, end), (0.0, neck)]


def _edge_placement(e, along):
    """
    Placement putting edge-local coordinates (x out of the tile through edge e) at `along` on that edge. The dovetail
    is symmetric along the edge, so which way local y runs doesn't matter.
    """
    x, y = _edge_point(e, along, 0.0)
    return App.Placement(_v(x, y, 0), App.Rotation(_v(0, 0, 1), math.degrees(edge_normal_angle(e))))


def joint_tongue(e):
    """The dovetail tongue standing out of edge e at +JOINT_POSITION, full tile height, lead-in at the bottom."""
    tongue = _polygon_face(_dovetail_outline()).extrude(_v(0, 0, TILE_THICKNESS))
    outer = [ed for ed in tongue.Edges if abs(ed.BoundBox.ZMax) < 1e-6 and ed.BoundBox.XMax > 1e-6]
    tongue = tongue.makeChamfer(JOINT_LEAD_IN, outer)
    tongue.Placement = _edge_placement(e, JOINT_POSITION)
    return tongue


def joint_groove(e):
    """The dovetail groove cut into edge e at -JOINT_POSITION, through the full tile height."""
    pts = [(-x, y) for x, y in _dovetail_outline(JOINT_CLEARANCE)]   # pointing into the tile
    pts = [(1.0, pts[0][1]), *pts, (1.0, pts[-1][1])]                  # run past the edge for a clean cut
    face = _polygon_face(pts)
    face.translate(_v(0, 0, -1))
    groove = face.extrude(_v(0, 0, TILE_THICKNESS + 2))
    groove.Placement = _edge_placement(e, -JOINT_POSITION)
    return groove


def make_tile():
    """
    The base tile every HEX TRAK tile shares: hexagon 248 across the flats, 10 thick, a post socket in each corner
    top and underside, a wire notch at each of the 18 ports, and on each edge a dovetail tongue and groove to join its neighbour.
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
        cuts.append(joint_groove(e))
    tile = tile.fuse([joint_tongue(e) for e in range(6)])
    return tile.cut(Part.makeCompound(cuts)).removeSplitter()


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
        ("JOINT_POSITION", JOINT_POSITION), ("JOINT_NECK", JOINT_NECK), ("JOINT_END", JOINT_END),
        ("JOINT_LENGTH", JOINT_LENGTH), ("JOINT_CLEARANCE", JOINT_CLEARANCE),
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
        args = {k: v for k, v in spec.items() if k != "offset"}
        shape = make_spacer(**spec)
        where = App.Placement(_v(320 * i, -350, 0), App.Rotation())
        _add(doc, spacers, spacer_label(**args), shape, where, SPACER_COLOR)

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
        shape = make_spacer("straight", 20.0, 32.0, offset=lane)
        _add(doc, ramp, f"Demo_RampSpacer{lane}", shape,
             App.Placement(origin + _v(0, 0, TILE_THICKNESS), App.Rotation()), SPACER_COLOR)

    # Demo: three tiles joined by their dovetails, neighbours across edge 0 (east) and edge 5 (north-east), the
    # north-east one turned by two steps to show that any rotation fits.
    joint = doc.addObject("App::DocumentObjectGroup", "Demo_Joint")
    origin = _v(-700, 0, 0)
    _add(doc, joint, "Demo_JointTile0", tile_shape, App.Placement(origin, App.Rotation()), TILE_COLOR)
    for e, turn in ((0, 0), (5, 2)):
        n = edge_normal_angle(e)
        centre = origin + _v(ACROSS_FLATS * math.cos(n), ACROSS_FLATS * math.sin(n), 0)
        _add(doc, joint, f"Demo_JointTileEdge{e}", tile_shape,
             App.Placement(centre, App.Rotation(_v(0, 0, 1), -60.0 * turn)), TILE_COLOR)

    doc.recompute()
    doc.saveAs(path)
    return doc


def export_stl(obj, folder):
    """Write a part as STL to `folder` (CAD/export by default, not kept in git)."""
    import Mesh
    os.makedirs(folder, exist_ok=True)
    out = os.path.join(folder, f"{obj.Label}.stl")
    mesh = Mesh.Mesh(obj.Shape.tessellate(0.05))
    mesh.write(out)
    return out


if __name__ == "__main__" and "__file__" in globals():
    build_document(os.path.join(os.path.dirname(os.path.abspath(__file__)), "hex-trak.FCStd"))
