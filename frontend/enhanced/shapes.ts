import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { PEN_LINES } from "@/components/signature-strokes";
import { FLOURISH } from "@/components/Signature";

/**
 * Everything the enhanced site shows, made in code: the signature as a solid,
 * and the shapes the metal dust forms. A shape is four numbers per grain:
 * x, y, z and a tone. Tones 0 to 1 run dark to bright in the page's metal;
 * 2, 3, 4 and 5 are purple, blue, gold and red.
 */
export type Shape = Float32Array;

/**
 * A shape that moves. Some grains ride along lanes, each lane a path of LANE
 * points. A riding grain is stored as: its lane, where along it it starts,
 * laps per second, and OPEN or LOOP plus how far it strays from the path.
 */
export type Moving = { grains: Shape; lanes: Shape; rows: number };
export const LANE = 256;
const OPEN = 10, LOOP = 20;

type Point = readonly [number, number, number, number];
const lay = (paths: ((t: number) => Point)[], closed: (i: number) => boolean): Shape => {
  const out = new Float32Array(paths.length * LANE * 4);
  paths.forEach((path, row) => {
    for (let i = 0; i < LANE; i++) out.set(path(closed(row) ? i / LANE : i / (LANE - 1)), (row * LANE + i) * 4);
  });
  return out;
};
/** Grains bunched behind a moving head, like a comet. `n` of them to a lane. */
const comet = (n: number, offset: number, length: number) => (offset + ((R() * n) | 0) / n - R() ** 2 * length + 2) % 1;

const TAU = Math.PI * 2;
const R = Math.random;
const gauss = () => (R() + R() + R() - 1.5) / 1.5;

function fill(n: number, grain: (i: number, u: number) => [number, number, number, number]): Shape {
  const out = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) out.set(grain(i, i / n), i * 4);
  return out;
}

/** A grain somewhere in a small ball. */
const ball = (x: number, y: number, z: number, r: number, tone: number): [number, number, number, number] => {
  const a = R() * TAU, c = R() * 2 - 1, s = Math.sqrt(1 - c * c), q = r * Math.cbrt(R());
  return [x + q * s * Math.cos(a), y + q * c, z + q * s * Math.sin(a), tone];
};

/* ── lettering ───────────────────────────────────────────── */

const svgPaths = (d: string) =>
  new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`).paths;

/**
 * Handwritten lines and their underline as one rounded solid, `width` across
 * and centred. `birth` says when the pen reaches each point (0 to 1), so a
 * shader can write it stroke by stroke; `seconds` is how long that takes.
 */
export function lettering(lines: string[], width: number) {
  const pens = lines.map((l) => PEN_LINES[l]);
  const wide = Math.max(...pens.map((p) => p.box[2]));
  const seconds = pens.reduce((t, p) => t + p.seconds, 0) + 0.55;
  const LEADING = 1010; // font units between two baselines

  const solid = (d: string, depth: number, bevel: number) => {
    const shapes = svgPaths(d).flatMap((p) => SVGLoader.createShapes(p));
    const g = new THREE.ExtrudeGeometry(shapes, {
      depth, curveSegments: 6, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.6, bevelOffset: -bevel * 0.15, bevelSegments: 4,
    });
    return g.translate(0, 0, -depth / 2);
  };

  const parts: THREE.BufferGeometry[] = [];
  const finish = (g: THREE.BufferGeometry, bornAt: (x: number, y: number) => number, dx: number, dy: number) => {
    g.deleteAttribute("uv");
    g.deleteAttribute("normal");
    const p = g.getAttribute("position") as THREE.BufferAttribute;
    const birth = new Float32Array(p.count);
    const seen = new Map<string, number>();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), key = `${Math.round(x)},${Math.round(y)}`;
      let t = seen.get(key);
      if (t === undefined) seen.set(key, (t = bornAt(x, y) / seconds));
      birth[i] = t;
    }
    g.setAttribute("birth", new THREE.BufferAttribute(birth, 1));
    // y points down in the font: flip it, and the triangles with it
    const a = p.array as Float32Array;
    for (let i = 0; i < p.count; i++) { a[i * 3] += dx; a[i * 3 + 1] = -(a[i * 3 + 1] + dy); }
    for (let i = 0; i < p.count; i += 3) {
      for (let c = 0; c < 3; c++) [a[(i + 1) * 3 + c], a[(i + 2) * 3 + c]] = [a[(i + 2) * 3 + c], a[(i + 1) * 3 + c]];
      [birth[i + 1], birth[i + 2]] = [birth[i + 2], birth[i + 1]];
    }
    const m = mergeVertices(g, 0.05);
    m.computeVertexNormals();
    parts.push(m.toNonIndexed());
  };

  let began = 0;
  pens.forEach((pen, row) => {
    const track: number[] = []; // where the pen is at each moment
    for (const s of pen.strokes)
      for (const path of svgPaths(s.d))
        for (const sub of path.subPaths) {
          const points = sub.getSpacedPoints(40);
          points.forEach((p, i) => track.push(p.x, p.y, began + s.t + (s.s * i) / points.length));
        }
    const nearest = (x: number, y: number) => {
      let best = Infinity, t = 0;
      for (let i = 0; i < track.length; i += 3) {
        const d = (track[i] - x) ** 2 + (track[i + 1] - y) ** 2;
        if (d < best) { best = d; t = track[i + 2]; }
      }
      return t;
    };
    finish(solid(pen.ink, 30, 24), nearest, -pen.box[0] - pen.box[2] / 2, row * LEADING);
    began += pen.seconds;
  });

  const last = pens[pens.length - 1];
  const k = (last.box[2] * 0.95) / 600;
  const line = solid(FLOURISH, 5, 3.6).scale(k, k, k);
  finish(line, (x) => began - 0.1 + (0.6 * x) / last.box[2], -last.box[2] * 0.47, (lines.length - 1) * LEADING + 40);

  const geometry = new THREE.BufferGeometry();
  for (const [key, size] of [["position", 3], ["normal", 3], ["birth", 1]] as const) {
    const arrays = parts.map((p) => p.getAttribute(key).array as Float32Array);
    const all = new Float32Array(arrays.reduce((t, a) => t + a.length, 0));
    let o = 0;
    for (const a of arrays) { all.set(a, o); o += a.length; }
    geometry.setAttribute(key, new THREE.BufferAttribute(all, size));
  }
  const unit = width / wide;
  geometry.scale(unit, unit, unit);
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  geometry.translate(0, -(min.y + max.y) / 2, 0); // the middle of the lettering is its origin
  geometry.computeBoundingBox();
  return { geometry, seconds };
}

/** Grains spread evenly over a solid's surface. */
export function onSurface(n: number, g: THREE.BufferGeometry): Shape {
  const p = g.getAttribute("position").array as Float32Array;
  const tri = p.length / 9;
  const sum = new Float32Array(tri);
  let area = 0;
  for (let i = 0, j = 0; i < tri; i++, j += 9) {
    const ax = p[j + 3] - p[j], ay = p[j + 4] - p[j + 1], az = p[j + 5] - p[j + 2];
    const bx = p[j + 6] - p[j], by = p[j + 7] - p[j + 1], bz = p[j + 8] - p[j + 2];
    area += Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx);
    sum[i] = area;
  }
  return fill(n, () => {
    const at = R() * area;
    let lo = 0, hi = tri - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (sum[m] < at) lo = m + 1; else hi = m; }
    const j = lo * 9;
    let u = R(), v = R();
    if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const c = (o: number) => p[j + o] + u * (p[j + 3 + o] - p[j + o]) + v * (p[j + 6 + o] - p[j + o]);
    return [c(0), c(1), c(2), 0.35 + R() * 0.6];
  });
}

/* ── the portrait on the About section, drawn in dust ────── */

// the figure's outline in public/avatar.webp, in thousandths of its width
const FIGURE = [0, 695, 208, 645, 298, 620, 357, 560, 382, 545, 347, 461, 342, 347, 357, 327, 347, 238, 377, 164, 436, 109, 516, 84, 570, 80, 645, 99, 695, 134, 730, 198, 740, 278, 720, 347, 714, 422, 695, 496, 665, 516, 610, 585, 620, 645, 695, 685, 804, 734, 864, 903, 0, 903];

export async function portrait(n: number): Promise<Shape> {
  const img = new Image();
  img.src = "/_next/image?url=%2Favatar.webp&w=384&q=75";
  await img.decode();
  const w = 320, h = Math.round((w * img.naturalHeight) / img.naturalWidth);
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.beginPath();
  for (let i = 0; i < FIGURE.length; i += 2) ctx.lineTo((FIGURE[i] * w) / 1000, (FIGURE[i + 1] * w) / 1000);
  ctx.clip();
  ctx.drawImage(img, 0, 0, w, h);
  const px = ctx.getImageData(0, 0, w, h).data;
  const lum = (x: number, y: number) => {
    const i = (Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))) * 4;
    return px[i + 3] ? (px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11) / 255 : 0;
  };
  // most dust goes where the drawing is bright or has an edge
  const sum = new Float32Array(w * h);
  let all = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (px[i * 4 + 3]) {
      const edge = Math.abs(lum(x + 1, y) - lum(x - 1, y)) + Math.abs(lum(x, y + 1) - lum(x, y - 1));
      all += 0.02 + lum(x, y) ** 1.7 + Math.min(0.5, edge) * 0.9;
    }
    sum[i] = all;
  }
  const size = 7.6;
  return fill(n, () => {
    const at = R() * all;
    let lo = 0, hi = w * h - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (sum[m] < at) lo = m + 1; else hi = m; }
    const x = lo % w, y = (lo / w) | 0;
    const u = (x + R()) / w, v = (y + R()) / w;
    const r = Math.hypot((u - 0.54) / 0.24, (v - 0.33) / 0.3);
    const deep = r < 1 ? Math.sqrt(1 - r * r) * 1.3 : 0;
    const l = lum(x, y);
    return [(u - 0.5) * size, (0.45 - v) * size, deep + l * 0.25 + gauss() * 0.03, Math.min(1, l * 1.25)];
  });
}

/* ── the rest ────────────────────────────────────────────── */

/** Protocol X: calls stream into a gate; the poisoned ones are thrown back. */
export const gate = (n: number): Moving => {
  const WIRES = 14, CALLS = 28;
  const wires = Array.from({ length: WIRES }, (_, i) => (t: number): Point => {
    const a = t * TAU, b = (i / WIRES) * TAU + a * 9, r = 2.5 + Math.cos(b) * 0.27;
    return [Math.sin(b) * 0.38, Math.sin(a) * r, Math.cos(a) * r, 0.75];
  });
  const calls = Array.from({ length: CALLS }, (_, i) => {
    const a = (i / CALLS) * TAU * 5 + R(), far = 0.4 + R() * 3.4, bad = i % 4 === 0, w = R() * TAU, inner = Math.min(far, 1.5);
    return (t: number): Point => {
      if (bad && t > 0.6) { // thrown back off the gate
        const q = (t - 0.6) / 0.4, r = inner + q * 3.4;
        return [-0.25 - q * q * 5, Math.sin(a) * r, Math.cos(a) * r, 5];
      }
      const x = bad ? -9.5 + (t / 0.6) * 9.25 : -9.5 + t * 24;
      const near = Math.exp(-(x * x) / 9);
      const r = x < 0 ? THREE.MathUtils.lerp(far, inner, near) : inner * (1 - 0.12 * near) + x * 0.05;
      const wob = x < 0 ? Math.sin(x * 0.9 + w) * 0.22 * (1 - near) : 0;
      return [x, Math.sin(a) * r + wob, Math.cos(a) * r, bad ? 5 : x < 0 ? 0.35 : 0.9];
    };
  });
  const paths = [...wires, ...calls], row = (i: number) => (i + 0.5) / paths.length;
  const grains = fill(n, (i, u) => {
    if (u < 0.28) return [row(i % WIRES), R(), 0.035, LOOP + 0.025];
    if (u < 0.31) { const a = R() * TAU, q = 2.5 + gauss() * 0.03; return [gauss() * 0.03, Math.sin(a) * q, Math.cos(a) * q, 1]; }
    if (u < 0.35) { const a = R() * TAU, r = 2.4 * Math.sqrt(R()); return [gauss() * 0.04, Math.sin(a) * r, Math.cos(a) * r, 0.14]; } // the membrane
    const lane = i % CALLS, pace = lane % 4 ? 0.07 : 0.1;
    return u < 0.55 ? [row(WIRES + lane), R(), pace, OPEN + 0.03] : [row(WIRES + lane), comet(4, lane * 0.37, 0.08), pace, OPEN + 0.09];
  });
  return { grains, lanes: lay(paths, (i) => i < WIRES), rows: paths.length };
};

/** Open source: branches leave the trunk, carry their commits, and merge. */
export const branches = (n: number): Moving => {
  const ARMS = 15;
  const arms = Array.from({ length: ARMS }, (_, i) => {
    const from = -7.5 + (i / ARMS) * 12 + R();
    const long = 2.2 + R() * 3, a = i * 2.4, h = 0.9 + R() * 1.9;
    return (t: number): Point => {
      const up = Math.min(1, Math.min(t, 1 - t) * 3.4), e = up * up * (3 - 2 * up) * h;
      return [from + t * long, Math.cos(a) * e, Math.sin(a) * e, 0.55];
    };
  });
  const paths = [...arms, (t: number): Point => [-10 + t * 20, 0, 0, 0.85]], row = (i: number) => (i + 0.5) / paths.length;
  const grains = fill(n, (i, u) => {
    const arm = i % ARMS;
    if (u < 0.1) return [row(ARMS), R(), 0.05, OPEN + 0.09];
    if (u < 0.26) return [row(ARMS), comet(7, 0, 0.05), 0.05, OPEN + 0.16];
    if (u < 0.44) { const p = arms[arm]([0, 0.3, 0.5, 0.7, 1][((i / ARMS) | 0) % 5]); return ball(p[0], p[1], p[2], 0.14, 0.95); } // commits
    return u < 0.72 ? [row(arm), R(), 0.1, OPEN + 0.05] : [row(arm), comet(2, arm * 0.31, 0.14), 0.16, OPEN + 0.08];
  });
  return { grains, lanes: lay(paths, () => false), rows: paths.length };
};

/** Disciplines: three rings that hold each other, one per field, their wires running round. */
export const rings = (n: number): Moving => {
  const WIRES = 10, tilt = new THREE.Euler(1.05, 0, 0), front = new THREE.Vector3(0, 0, 1);
  const paths = Array.from({ length: 3 * WIRES }, (_, i) => {
    const k = (i / WIRES) | 0, o = (k * TAU) / 3 + Math.PI / 2;
    return (t: number): Point => {
      const a = t * TAU, b = ((i % WIRES) / WIRES) * TAU + a * 7, r = 1.75 + Math.cos(b) * 0.21;
      const p = new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, Math.sin(b) * 0.21).applyEuler(tilt).applyAxisAngle(front, (k * TAU) / 3);
      return [p.x + Math.cos(o) * 1.12, p.y + Math.sin(o) * 1.12, p.z, 2 + k];
    };
  });
  const grains = fill(n, (i, u) => {
    const lane = i % paths.length, at = (lane + 0.5) / paths.length;
    return u < 0.8 ? [at, R(), 0.045, LOOP + 0.018] : [at, comet(1, lane * 0.23, 0.2), 0.045, LOOP + 0.03];
  });
  return { grains, lanes: lay(paths, () => true), rows: paths.length };
};

/** Model Surgery: two networks joined where their neurons overlap. */
export const merge = (n: number): Moving => {
  const WIRES = 22, r = 2.35, half = 1.35; // half the distance between the two
  const paths = Array.from({ length: 2 * WIRES }, (_, i) => {
    const side = i % 2 ? 1 : -1, turn = (((i / 2) | 0) / WIRES) * TAU;
    return (t: number): Point => { // each is one wire ball, wound from pole to pole
      const y = 1 - 2 * t, s = Math.sqrt(Math.max(0, 1 - y * y)), a = turn + side * Math.asin(y) * 2.2;
      const x = Math.cos(a) * s * r + side * half, z = Math.sin(a) * s * r;
      return [x, y * r, z, Math.hypot(x + side * half, y * r, z) < r ? 1 : side > 0 ? 3 : 2];
    };
  });
  const grains = fill(n, (i, u) => {
    if (u < 0.14) { // what they share
      const cap = Math.sqrt(r * r - half * half) * Math.sqrt(R()), a = R() * TAU;
      const deep = Math.sqrt(r * r - cap * cap) - half;
      return [(R() * 2 - 1) * deep, Math.sin(a) * cap, Math.cos(a) * cap, 0.5 + R() * 0.4];
    }
    const lane = i % paths.length, at = (lane + 0.5) / paths.length;
    return u < 0.75 ? [at, R(), 0.03, OPEN + 0.022] : [at, comet(2, lane * 0.61, 0.16), 0.06, OPEN + 0.035];
  });
  return { grains, lanes: lay(paths, () => false), rows: paths.length };
};

/** A loop with one bright stop per stage, and a model on its way round. */
export const loop = (stops: number) => (n: number): Moving => {
  const WIRES = 7;
  const middle = (t: number) => {
    const d = 1 + Math.sin(t) ** 2;
    return [(4.6 * Math.cos(t)) / d, (4.2 * Math.sin(t) * Math.cos(t)) / d, Math.sin(t) * 1.2] as const;
  };
  const paths = [
    ...Array.from({ length: WIRES }, (_, i) => (t: number): Point => {
      const p = middle(t * TAU), a = (i / WIRES) * TAU + t * TAU * 11;
      return [p[0] + Math.cos(a) * 0.12, p[1] + Math.sin(a) * 0.24, p[2] + Math.cos(a) * 0.24, 0.55];
    }),
    (t: number): Point => [...middle(t * TAU), 1] as const,
  ];
  const row = (i: number) => (i + 0.5) / paths.length;
  const grains = fill(n, (i, u) => {
    if (u < 0.22) { const p = middle(((i % stops) / stops) * TAU + (stops === 5 ? 0.5 : 0)); return ball(p[0], p[1], p[2], 0.25, 0.6 + R() * 0.4); }
    return u < 0.82 ? [row(i % WIRES), R(), 0.03, LOOP + 0.02] : [row(WIRES), comet(3, 0, 0.1), 0.1, LOOP + 0.13];
  });
  return { grains, lanes: lay(paths, () => true), rows: paths.length };
};

/** Penny: reads bend round a dead exchange-rate service; writes stop at it. */
export const bend = (n: number): Moving => {
  const ROWS = 16, DEEP = 3;
  const reach = (y0: number) => -Math.sqrt(Math.max(0, 1.5 - y0 * y0)) - 0.05;
  const writes = (y0: number) => Math.abs(y0) < 0.95;
  const level = (i: number) => ((i % ROWS) - 7.5) * 0.36;
  const paths = Array.from({ length: ROWS * DEEP }, (_, i) => {
    const y0 = level(i), z = (((i / ROWS) | 0) - 1) * 0.42;
    return (t: number): Point => {
      if (writes(y0)) return [-9 + t * (9 + reach(y0)), y0, z * 0.5, 0.5];
      const x = -9 + t * 18, push = (1.5 * Math.exp(-(x * x) / 3.2)) / (0.6 + Math.abs(y0));
      return [x, y0 + Math.sign(y0) * push, z, 0.62];
    };
  });
  const grains = fill(n, (i, u) => {
    if (u < 0.14) return ball(0, 0, 0, 1.05, 0.12 + R() * 0.2);
    const lane = i % paths.length, at = (lane + 0.5) / paths.length, y0 = level(lane);
    if (writes(y0) && u < 0.3) return [reach(y0) + gauss() * 0.05, y0 + gauss() * 0.06, gauss() * 0.3, 5]; // stopped
    return u < 0.6 ? [at, R(), 0.07, OPEN + 0.05] : [at, comet(5, lane * 0.37, 0.07), 0.07, OPEN + 0.08];
  });
  return { grains, lanes: lay(paths, () => false), rows: paths.length };
};

/** Loose dust, all around. */
export const drift = (n: number) =>
  fill(n, () => [(R() - 0.5) * 24, 0.2 + R() * 8, (R() - 0.7) * 16, 0.2 + R() * 0.5]);
