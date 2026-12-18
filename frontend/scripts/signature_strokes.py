"""Generate components/signature-strokes.ts: pen strokes that write each signature.

A font stores letter outlines, not the path a pen takes. This lays out each
text with HarfBuzz (as a browser would), traces the centre line of every
glyph (rasterise, skeletonise, turn the skeleton into a graph), orders the
strokes the way a hand would move (glyph by glyph, left to right, keeping
direction through junctions) and times them at a steady pen speed. The page
fills the glyph outlines and reveals them through these strokes as they draw.

Usage (Python 3.10+, with fonttools uharfbuzz scikit-image opencv-python numpy):
    python scripts/signature_strokes.py path/to/HerrVonMuellerhoff-Regular.ttf [preview_dir]

The font is Herr Von Muellerhoff (SIL Open Font License), from
https://github.com/google/fonts/tree/main/ofl/herrvonmuellerhoff
Add a text to LINES when a new signature is used on the site.
"""

import json
import math
import sys
from pathlib import Path

import cv2
import numpy as np
import uharfbuzz as hb
from fontTools.pens.basePen import BasePen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from skimage.morphology import skeletonize

# every line of text a <Signature> shows ("\n" in its text starts a new line)
LINES = [
    "K. Manna",
    "Web Development",
    "Others",
    "Artificial Intelligence /",
    "Machine Learning",
]

PAD = 40  # font units of room around the ink in the viewBox
LIFT = 0.05  # seconds the pen is lifted to move to a new spot
MAX_LIFTING = 0.25  # at most this share of a line's time is spent with the pen lifted
NEAR = 60  # font units: a stroke starting this close to where the last ended carries on without a lift


# lines written faster than the default
SECONDS = {
    "Web Development": 2.0,
    "Artificial Intelligence /": 1.7,
    "Machine Learning": 1.3,
}


def line_seconds(text: str) -> float:
    """How long writing one line takes: longer text takes longer, within limits."""
    return SECONDS.get(text, min(0.8 + 0.09 * len(text), 2.4))


class FlattenPen(BasePen):
    """Collects each contour as a polyline in glyph units."""

    def __init__(self, glyphset):
        super().__init__(glyphset)
        self.contours, self.cur = [], []

    def _moveTo(self, p):
        self.cur = [p]

    def _lineTo(self, p):
        self.cur.append(p)

    def _curveToOne(self, p1, p2, p3):
        p0 = self.cur[-1]
        for i in range(1, 13):
            t = i / 12
            u = 1 - t
            self.cur.append(tuple(u**3 * a + 3 * u * u * t * b + 3 * u * t * t * c + t**3 * d for a, b, c, d in zip(p0, p1, p2, p3)))

    def _qCurveToOne(self, p1, p2):
        p0 = self.cur[-1]
        for i in range(1, 9):
            t = i / 8
            u = 1 - t
            self.cur.append(tuple(u * u * a + 2 * u * t * b + t * t * c for a, b, c in zip(p0, p1, p2)))

    def _closePath(self):
        if len(self.cur) > 2:
            self.contours.append(self.cur)
        self.cur = []

    _endPath = _closePath


def rasterise(contours):
    """Nonzero-winding fill of the contours: (mask, x0, y0), one pixel per font unit, y down."""
    pts = np.concatenate([np.array(c) for c in contours])
    x0, y0 = math.floor(pts[:, 0].min()) - 4, math.floor(-pts[:, 1].max()) - 4
    w, h = math.ceil(pts[:, 0].max()) - x0 + 5, math.ceil(-pts[:, 1].min()) - y0 + 5
    acc = np.zeros((h, w), np.int16)
    for c in contours:
        poly = np.array([(x - x0, -y - y0) for x, y in c], np.float64)
        area = 0.5 * np.sum(poly[:, 0] * np.roll(poly[:, 1], -1) - np.roll(poly[:, 0], -1) * poly[:, 1])
        one = np.zeros_like(acc, np.uint8)
        cv2.fillPoly(one, [np.round(poly * 16).astype(np.int32)], 1, lineType=cv2.LINE_8, shift=4)
        acc += one.astype(np.int16) * (1 if area > 0 else -1)
    return (acc != 0).astype(np.uint8), x0, y0


NB = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]


def skeleton_graph(sk):
    """Nodes (clusters of end/junction pixels) and edges (pixel paths between them)."""
    pix = set(zip(*np.nonzero(sk)))
    nbrs = {p: [(p[0] + dy, p[1] + dx) for dy, dx in NB if (p[0] + dy, p[1] + dx) in pix] for p in pix}
    special = {p for p in pix if len(nbrs[p]) != 2}
    node_of, nodes = {}, []
    for p in special:  # touching junction pixels form one node
        if p in node_of:
            continue
        stack, members = [p], []
        node_of[p] = len(nodes)
        while stack:
            q = stack.pop()
            members.append(q)
            for r in nbrs[q]:
                if r in special and r not in node_of:
                    node_of[r] = len(nodes)
                    stack.append(r)
        nodes.append(members)
    edges, used = [], set()
    for p in special:
        for q in nbrs[p]:
            if q in special or q in used:
                continue
            path, prev, cur = [p, q], p, q
            used.add(q)
            while cur not in special:
                nxt = [r for r in nbrs[cur] if r != prev and r not in used or r in special and r != prev]
                if not nxt:
                    break
                prev, cur = cur, nxt[0]
                path.append(cur)
                if cur not in special:
                    used.add(cur)
            if cur in special:
                edges.append([node_of[p], node_of[cur], path])
    for p in pix - special - used:  # closed loops with no end or junction
        if p in used:
            continue
        loop, prev, cur = [p], None, p
        used.add(p)
        while True:
            nxt = [r for r in nbrs[cur] if r != prev and r not in used]
            if not nxt:
                break
            prev, cur = cur, nxt[0]
            used.add(cur)
            loop.append(cur)
        start = min(loop, key=lambda r: r[1])  # begin a loop at its leftmost pixel
        i = loop.index(start)
        loop = loop[i:] + loop[:i] + [start]
        nodes.append([start])
        edges.append([len(nodes) - 1, len(nodes) - 1, loop])
    return nodes, edges


def prune(nodes, edges, dt):
    """Drop the short spurs skeletonising leaves at stroke ends and corners."""
    for _ in range(3):
        deg = [0] * len(nodes)
        for a, b, _p in edges:
            deg[a] += 1
            deg[b] += 1
        keep = []
        for a, b, p in edges:
            end = a if deg[a] == 1 else b if deg[b] == 1 else None
            other = b if end == a else a
            if end is not None and a != b and deg[other] >= 3:
                if len(p) < 1.6 * max(dt[q] for q in p) + 4:
                    continue
            keep.append([a, b, p])
        if len(keep) == len(edges):
            break
        edges = keep
    return edges


def heading(path, at_end):
    seg = path[-8:] if at_end else path[:8]
    (y0, x0), (y1, x1) = seg[0], seg[-1]
    return math.atan2(y1 - y0, x1 - x0)


def order_strokes(nodes, edges):
    """Walk the skeleton like a pen: start at the leftmost free end, keep the
    straightest way through junctions, lift and restart when stuck."""
    left = set(range(len(edges)))
    centre = [np.mean(n, axis=0) for n in nodes]
    strokes = []
    while left:
        deg = {}
        for i in left:
            a, b, _ = edges[i]
            deg[a] = deg.get(a, 0) + 1
            deg[b] = deg.get(b, 0) + 1
        odd = [n for n, d in deg.items() if d % 2]
        start = min(odd or deg, key=lambda n: (centre[n][1], centre[n][0]))
        cur, poly, head = start, [], None
        while True:
            opts = []
            for i in left:
                a, b, p = edges[i]
                if a == cur:
                    opts.append((i, p))
                elif b == cur:
                    opts.append((i, p[::-1]))
            if not opts:
                break
            if head is None:  # first move: prefer heading right
                i, p = min(opts, key=lambda o: -math.cos(heading(o[1], False)))
            else:
                i, p = min(opts, key=lambda o: abs(math.remainder(heading(o[1], False) - head, math.tau)))
            left.discard(i)
            poly.extend(p if not poly else p[1:])
            head = heading(p, True)
            a, b, _ = edges[i]
            cur = b if a == cur else a
        if poly:
            strokes.append(poly)
    return strokes


def smooth(poly):
    pts = np.array([(x, y) for y, x in poly], np.float64)
    if len(pts) > 5:
        k = 5
        padded = np.concatenate([np.repeat(pts[:1], k // 2, 0), pts, np.repeat(pts[-1:], k // 2, 0)])
        sm = np.stack([np.convolve(padded[:, i], np.ones(k) / k, "valid") for i in (0, 1)], 1)
        sm[0], sm[-1] = pts[0], pts[-1]
        pts = sm
    approx = cv2.approxPolyDP(pts.astype(np.float32).reshape(-1, 1, 2), 1.2, False).reshape(-1, 2)
    return approx if len(approx) >= 2 else pts[[0, -1]]


def build(font_path, preview_dir=None):
    font = TTFont(font_path)
    glyphset = font.getGlyphSet()
    order = font.getGlyphOrder()
    blob = hb.Blob.from_file_path(font_path)
    hbfont = hb.Font(hb.Face(blob))
    out = {}
    for text in LINES:
        buf = hb.Buffer()
        buf.add_str(text)
        buf.guess_segment_properties()
        hb.shape(hbfont, buf)
        x = 0
        outline, glyph_strokes, ink = [], [], []
        for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
            name = order[info.codepoint]
            gx, gy = x + pos.x_offset, pos.y_offset
            x += pos.x_advance
            pen = FlattenPen(glyphset)
            glyphset[name].draw(TransformPen(pen, (1, 0, 0, 1, gx, gy)))
            if not pen.contours:
                continue  # a space
            svg = SVGPathPen(glyphset, ntos=lambda v: str(round(v)))
            glyphset[name].draw(TransformPen(svg, (1, 0, 0, -1, gx, -gy)))  # y down, baseline at 0
            outline.append(svg.getCommands())
            mask, x0, y0 = rasterise(pen.contours)
            ink.append((x0, y0, x0 + mask.shape[1], y0 + mask.shape[0]))
            dt = cv2.distanceTransform(mask, cv2.DIST_L2, 5)
            sk = skeletonize(mask.astype(bool))
            nodes, edges = skeleton_graph(sk)
            edges = prune(nodes, edges, dt)
            strokes = []
            for poly in order_strokes(nodes, edges):
                width = 2 * max(dt[p] for p in poly) + 8
                pts = smooth(poly) + (x0, y0)
                strokes.append((pts, width))
            if not strokes:  # a dot: one short dab
                ys, xs = np.nonzero(mask)
                cx, cy = xs.mean() + x0, ys.mean() + y0
                strokes.append((np.array([(cx - 1, cy), (cx + 1, cy)]), 2 * dt.max() + 8))
            glyph_strokes.append(strokes)

        # time the strokes at one steady pen speed
        flat = [s for g in glyph_strokes for s in g]
        lengths = [float(np.sum(np.linalg.norm(np.diff(p, axis=0), axis=1))) + 1 for p, _ in flat]
        lifts = [0.0] + [
            0.0 if np.linalg.norm(flat[i][0][0] - flat[i - 1][0][-1]) < NEAR else LIFT for i in range(1, len(flat))
        ]
        budget = MAX_LIFTING * line_seconds(text)
        if sum(lifts) > budget:
            lifts = [v * budget / sum(lifts) for v in lifts]
        speed = sum(lengths) / (line_seconds(text) - sum(lifts))
        t, strokes = 0.0, []
        for (pts, width), length, lift in zip(flat, lengths, lifts):
            t += lift
            dur = max(length / speed, 0.015)
            d = "M" + "L".join(f"{round(px)} {round(py)}" for px, py in pts)
            strokes.append({"d": d, "w": round(float(width)), "t": round(t, 3), "s": round(dur, 3)})
            t += dur
        x0 = min(b[0] for b in ink) - PAD
        y0 = min(b[1] for b in ink) - PAD
        x1 = max(b[2] for b in ink) + PAD
        y1 = max(b[3] for b in ink) + PAD
        out[text] = {
            "box": [x0, y0, x1 - x0, y1 - y0],
            "ink": "".join(outline),
            "strokes": strokes,
            "seconds": round(t, 3),
        }
        if preview_dir:
            preview(text, out[text], Path(preview_dir))
    return out


def preview(text, data, folder):
    """An image of the strokes in writing order (blue first, red last) over the glyphs."""
    folder.mkdir(parents=True, exist_ok=True)
    x0, y0, w, h = data["box"]
    s = 0.5
    img = np.full((int(h * s), int(w * s), 3), 255, np.uint8)
    n = len(data["strokes"])
    for i, st in enumerate(data["strokes"]):
        pts = np.array([[float(v) for v in seg.split()] for seg in st["d"][1:].split("L")])
        pts = ((pts - (x0, y0)) * s).astype(np.int32)
        col = (int(255 * (1 - i / max(n - 1, 1))), 60, int(255 * i / max(n - 1, 1)))
        cv2.polylines(img, [pts], False, col, max(1, int(st["w"] * s * 0.35)), cv2.LINE_AA)
        cv2.putText(img, str(i), tuple(int(v) for v in pts[0]), cv2.FONT_HERSHEY_SIMPLEX, 0.4, (0, 0, 0), 1)
    cv2.imwrite(str(folder / (text.replace(" ", "_").replace("/", "-").replace(".", "") + ".png")), img)


def main():
    data = build(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None)
    target = Path(__file__).resolve().parent.parent / "components" / "signature-strokes.ts"
    target.write_text(
        "// Generated by scripts/signature_strokes.py from Herr Von Muellerhoff\n"
        "// (SIL Open Font License). Do not edit by hand.\n"
        "//\n"
        "// Per line of text, in font units (1000 per em, y down, baseline at 0):\n"
        "// box = viewBox [x, y, width, height], ink = the glyph outlines,\n"
        "// strokes = pen strokes in writing order: d = path, w = width,\n"
        "// t = start and s = duration in seconds; seconds = when the last ends.\n\n"
        "export type PenStroke = { d: string; w: number; t: number; s: number };\n"
        "export type PenLine = { box: [number, number, number, number]; ink: string; strokes: PenStroke[]; seconds: number };\n\n"
        f"export const PEN_LINES: Record<string, PenLine> = {json.dumps(data, separators=(',', ':'))};\n",
        encoding="utf-8",
    )
    for text, d in data.items():
        print(f"{text!r}: {len(d['strokes'])} strokes, {d['seconds']}s")
    print("wrote", target)


if __name__ == "__main__":
    main()
