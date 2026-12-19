import * as THREE from "three";

/** Sparks off the pen while a title is written in hot metal. They fall, bounce on the water and go out. */
export function createSparks(most: number) {
  const at = new Float32Array(most * 3), going = new Float32Array(most * 3), left = new Float32Array(most), whole = new Float32Array(most);
  // each spark is a short line along its way, which is how a camera sees it
  const ends = new Float32Array(most * 6), colours = new Float32Array(most * 6);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(ends, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute("color", new THREE.BufferAttribute(colours, 3).setUsage(THREE.DynamicDrawUsage));
  const material = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const lines = new THREE.LineSegments(geometry, material);
  lines.frustumCulled = false;
  lines.visible = false;
  let next = 0, alive = 0;

  return {
    lines,
    throw(x: number, y: number, z: number, n: number) {
      for (let k = 0; k < n; k++) {
        const i = next++ % most, j = i * 3;
        const a = Math.random() * Math.PI * 2, v = 0.6 + Math.random() ** 2 * 4.2;
        at[j] = x; at[j + 1] = y; at[j + 2] = z;
        going[j] = Math.cos(a) * v;
        going[j + 1] = Math.sin(a) * v * 0.8 + 1.2;
        going[j + 2] = (Math.random() - 0.25) * 3.2;
        left[i] = whole[i] = 0.35 + Math.random() ** 2 * 1.3;
      }
      alive = 2;
    },
    /** `landed` hears where a spark touches the water. */
    step(dt: number, landed: (x: number, z: number) => void) {
      lines.visible = alive > 0;
      if (!lines.visible) return;
      alive -= dt;
      const drag = Math.exp(-dt * 0.9);
      for (let i = 0; i < most; i++) {
        const j = i * 3, e = i * 6;
        if (left[i] <= 0) { colours.fill(0, e, e + 6); continue; }
        left[i] -= dt;
        going[j + 1] -= 8.5 * dt;
        for (let c = 0; c < 3; c++) { going[j + c] *= drag; at[j + c] += going[j + c] * dt; }
        if (at[j + 1] < 0.02 && going[j + 1] < 0) {
          at[j + 1] = 0.02;
          going[j + 1] *= -0.34;
          left[i] *= 0.6;
          landed(at[j], at[j + 2]);
        }
        const heat = Math.max(0, left[i] / whole[i]);
        for (let c = 0; c < 3; c++) {
          ends[e + c] = at[j + c];
          ends[e + 3 + c] = at[j + c] - going[j + c] * 0.028;
          // white-hot, then orange, then a dull red
          colours[e + c] = [7, 3.4 * heat + 0.4, 1.5 * heat * heat][c] * heat;
          colours[e + 3 + c] = 0;
        }
      }
      geometry.attributes.position.needsUpdate = geometry.attributes.color.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

/** Where the pen is at each moment of writing a title, read back from its `birth` attribute. */
export function penTrack(g: THREE.BufferGeometry, steps = 160) {
  const p = g.getAttribute("position").array, b = g.getAttribute("birth").array;
  const sum = new Float32Array(steps * 3);
  for (let i = 0; i < b.length; i++) {
    const k = Math.min(steps - 1, (b[i] * steps) | 0) * 3;
    sum[k] += p[i * 3]; sum[k + 1] += p[i * 3 + 1]; sum[k + 2]++;
  }
  return (t: number): [number, number] | null => {
    const k = Math.min(steps - 1, Math.max(0, (t * steps) | 0)) * 3;
    return sum[k + 2] ? [sum[k] / sum[k + 2], sum[k + 1] / sum[k + 2]] : null; // null: the pen is lifted
  };
}
