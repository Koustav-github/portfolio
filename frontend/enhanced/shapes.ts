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

/**
 * Fine wires wound round a ring's tube, so a ring looks spun and not fuzzy.
 * Returns the angle round the tube for a grain at angle `a` along the ring;
 * `twist` is whole, so every wire closes on itself.
 */
const wound = (a: number, wires: number, twist: number) => (((R() * wires) | 0) / wires) * TAU + a * twist;

/* ── the rest ────────────────────────────────────────────── */

/** Protocol X: calls stream into a gate; the poisoned ones are thrown back. */
export const gate = (n: number) => {
  const lanes = Array.from({ length: 26 }, (_, i) => ({ a: R() * TAU, r: 0.4 + R() * 3.4, bad: i % 4 === 0, w: R() * TAU }));
  return fill(n, (i, u) => {
    if (u < 0.34) {
      const a = R() * TAU, wire = u < 0.3, b = wire ? wound(a, 14, 9) : R() * TAU;
      const t = wire ? 0.27 + gauss() * 0.012 : 0.06 * Math.sqrt(R());
      const r = 2.5 + Math.cos(b) * t;
      return [Math.sin(b) * t * 1.4, Math.sin(a) * r, Math.cos(a) * r, wire ? 0.45 + R() * 0.45 : 1];
    }
    if (u < 0.4) { // the membrane
      const a = R() * TAU, r = 2.4 * Math.sqrt(R());
      return [gauss() * 0.04, Math.sin(a) * r, Math.cos(a) * r, 0.12];
    }
    const l = lanes[i % lanes.length];
    const s = R();
    const j = () => gauss() * 0.035;
    if (l.bad && s > 0.55) { // thrown back off the gate
      const q = (s - 0.55) / 0.45;
      const r = 1.6 + q * 3;
      return [-0.25 - q * q * 4.5 + j(), Math.sin(l.a) * r + j(), Math.cos(l.a) * r + j(), 5];
    }
    const x = l.bad ? -8.5 + (s / 0.55) * 8.25 : -8.5 + s * 17;
    const near = Math.exp(-(x * x) / 9);
    const r = x < 0 ? THREE.MathUtils.lerp(l.r, Math.min(l.r, 1.5), near) : Math.min(l.r, 1.5) * (1 - 0.12 * near);
    const wob = x < 0 ? Math.sin(x * 0.9 + l.w) * 0.22 * (1 - near) : 0;
    return [x + j(), Math.sin(l.a) * r + wob + j(), Math.cos(l.a) * r + j(), l.bad ? 5 : x < 0 ? 0.3 : 0.85];
  });
};

/** Open source: branches leave the trunk, and merge. */
export const branches = (n: number) => {
  const arms = Array.from({ length: 15 }, (_, i) => {
    const from = -7.5 + (i / 15) * 12 + R();
    return { from, to: from + 2.2 + R() * 3, a: i * 2.4, h: 0.9 + R() * 1.9 };
  });
  return fill(n, (i, u) => {
    const j = () => gauss() * 0.035;
    if (u < 0.26) return [-8.5 + R() * 17, j() * 1.9, j() * 1.9, 0.6 + R() * 0.4];
    const b = arms[i % arms.length];
    const at = (t: number) => {
      const up = Math.min(1, Math.min(t, 1 - t) * 3.4);
      const e = up * up * (3 - 2 * up) * b.h;
      return [b.from + t * (b.to - b.from), Math.cos(b.a) * e, Math.sin(b.a) * e] as const;
    };
    if (u < 0.46) { // commits
      const p = at([0, 0.3, 0.5, 0.7, 1][(i / arms.length | 0) % 5]);
      return ball(p[0], p[1], p[2], 0.14, 0.95);
    }
    const p = at(R());
    return [p[0] + j(), p[1] + j(), p[2] + j(), 0.28 + R() * 0.35];
  });
};

/** Disciplines: three rings that hold each other, one per field. */
export const rings = (n: number) =>
  fill(n, (i) => {
    const k = i % 3, a = R() * TAU, b = wound(a, 10, 7), t = 0.21 + gauss() * 0.01;
    const r = 1.75 + Math.cos(b) * t;
    const p = new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, Math.sin(b) * t);
    p.applyEuler(new THREE.Euler(1.05, 0, 0)).applyAxisAngle(new THREE.Vector3(0, 0, 1), (k * TAU) / 3);
    const o = (k * TAU) / 3 + Math.PI / 2;
    return [p.x + Math.cos(o) * 1.12, p.y + Math.sin(o) * 1.12, p.z, 2 + k];
  });

/** Model Surgery: two networks joined where their neurons overlap. */
export const merge = (n: number) =>
  fill(n, (i, u) => {
    const side = i % 2 ? 1 : -1, r = 2.35, half = 1.35; // half the distance between the two
    if (u < 0.16) { // what they share
      const cap = Math.sqrt(r * r - half * half) * Math.sqrt(R()), a = R() * TAU;
      const deep = Math.sqrt(r * r - cap * cap) - half;
      return [(R() * 2 - 1) * deep, Math.sin(a) * cap, Math.cos(a) * cap, 0.5 + R() * 0.4];
    }
    // each is one wire ball, wound from pole to pole
    const y = 1 - 2 * R(), s = Math.sqrt(1 - y * y), a = (((R() * 22) | 0) / 22) * TAU + side * Math.asin(y) * 2.2;
    const x = Math.cos(a) * s * r + side * half + gauss() * 0.012;
    const shared = Math.hypot(x + side * half, y * r, Math.sin(a) * s * r) < r;
    return [x, y * r + gauss() * 0.012, Math.sin(a) * s * r, shared ? 1 : side > 0 ? 3 : 2];
  });

/** A loop with one bright stop per stage. */
export const loop = (stops: number) => (n: number) =>
  fill(n, (i, u) => {
    const at = (t: number) => {
      const d = 1 + Math.sin(t) ** 2;
      return [(4.6 * Math.cos(t)) / d, (4.2 * Math.sin(t) * Math.cos(t)) / d, Math.sin(t) * 1.2] as const;
    };
    if (u < 0.3) { const p = at(((i % stops) / stops) * TAU + (stops === 5 ? 0.5 : 0)); return ball(p[0], p[1], p[2], 0.27, 0.6 + R() * 0.4); }
    const t = R() * TAU, p = at(t), q = 0.24 + gauss() * 0.01, a = wound(t, 7, 11);
    return [p[0] + Math.cos(a) * q * 0.5, p[1] + Math.sin(a) * q, p[2] + Math.cos(a) * q, 0.25 + R() * 0.4];
  });

/** Penny: reads bend round a dead exchange-rate service; writes stop at it. */
export const bend = (n: number) =>
  fill(n, (i, u) => {
    const j = () => gauss() * 0.03;
    if (u < 0.16) return ball(0, 0, 0, 1.05, 0.12 + R() * 0.2);
    const row = i % 16, y0 = (row - 7.5) * 0.36, write = Math.abs(y0) < 0.95;
    const z = gauss() * 0.5;
    if (write) {
      const stop = -Math.sqrt(Math.max(0, 1.5 - y0 * y0)) - 0.05;
      const s = R();
      if (s > 0.82) return [stop + gauss() * 0.05, y0 + j(), z * 0.5, 5];
      return [-8 + (s / 0.82) * (8 + stop), y0 + j(), z * 0.5, 0.4];
    }
    const x = -8 + R() * 16;
    const push = (1.5 * Math.exp(-(x * x) / 3.2)) / (0.6 + Math.abs(y0));
    return [x, y0 + Math.sign(y0) * push + j(), z + j(), 0.35 + R() * 0.45];
  });

/** Loose dust, all around. */
export const drift = (n: number) =>
  fill(n, () => [(R() - 0.5) * 24, 0.2 + R() * 8, (R() - 0.7) * 16, 0.2 + R() * 0.5]);
