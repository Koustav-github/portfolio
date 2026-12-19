import { bend, branches, drift, gate, loop, merge, rings, type Moving, type Shape } from "./shapes";

/**
 * What the world does at each part of a page. A page marks its sections with
 * data-scene="name"; the camera, the light and the dust follow the scroll from
 * one to the next. `off` places the shape beside the text on a wide screen; on
 * a narrow one it is centred behind it.
 */
export type Scene = {
  shape: string;
  off: [number, number, number];
  cam: [number, number, number];
  look: [number, number, number];
  /** how wide a view the scene needs, so it fits a phone too */
  wide: number;
  scale?: number;
  spin?: number; // turns per minute; it sways instead when negative
  /** where the camera flies as the section is scrolled, past `via`, before its words arrive */
  fly?: { via: [number, number, number]; cam: [number, number, number]; look: [number, number, number] };
  solid?: "title" | "screens";
  dust?: number;
  light?: number;
};

export const SCENES: Record<string, Scene> = {
  title: { shape: "title", off: [0, 2.35, 0], cam: [0, 1.9, 13.5], look: [0, 2, 0], wide: 12.4, solid: "title", dust: 0, light: 1 },
  portrait: { shape: "portrait", off: [-3.6, 3.6, 0], cam: [0.8, 3.2, 13], look: [0, 3.3, 0], wide: 6.4, spin: -1, light: 0.35 },
  gate: { shape: "gate", off: [0, 3.5, 0], cam: [-5.5, 4.3, 11.5], look: [0, 3.3, 0], wide: 13, light: 0.3, fly: { via: [-12.5, 3.6, 1.5], cam: [6, 3.6, 0.1], look: [16, 3.5, 0] } },
  branches: { shape: "branches", off: [0, 3.2, 0], cam: [3, 4.4, 12], look: [0, 3, 0], wide: 13, light: 0.35, fly: { via: [9, 3.2, 5], cam: [-7.6, 3.75, 1.7], look: [4, 3.1, -0.2] } },
  rings: { shape: "rings", off: [0, 3.5, 0], cam: [0, 3, 12.5], look: [0, 3.3, 0], wide: 8, spin: -2, light: 0.45, fly: { via: [6, 2, 9], cam: [4.6, 5.4, 4.2], look: [0, 3.5, 0] } },
  merge: { shape: "merge", off: [0, 3.5, 0], cam: [0, 3.6, 13], look: [0, 3.3, 0], wide: 9.5, spin: -2.2, light: 0.35, fly: { via: [-5, 3.6, 9], cam: [-0.2, 3.7, 4.4], look: [0.1, 3.5, 0] } },
  loop5: { shape: "loop5", off: [0, 3.5, 0], cam: [0, 3.8, 12.5], look: [0, 3.2, 0], wide: 11, spin: -1.4, light: 0.35, fly: { via: [-8, 4.5, 8], cam: [-6.6, 4.3, 1.5], look: [1.5, 3.3, 0] } },
  loop6: { shape: "loop6", off: [0, 3.5, 0], cam: [0, 3.8, 12.5], look: [0, 3.2, 0], wide: 11, spin: -1.4, light: 0.35, fly: { via: [-8, 4.5, 8], cam: [-6.6, 4.3, 1.5], look: [1.5, 3.3, 0] } },
  bend: { shape: "bend", off: [0, 3.4, 0], cam: [0.5, 3.5, 12], look: [0, 3.2, 0], wide: 12, light: 0.35, fly: { via: [-6, 3.4, 9], cam: [-6.2, 3.5, 2.6], look: [0.6, 3.4, 0] } },
  screens: { shape: "drift", off: [0, 0, 0], cam: [0, 3.1, 11], look: [0, 3, 0], wide: 7, solid: "screens", dust: 0.2, light: 0.6 },
  calm: { shape: "drift", off: [0, 0, 0], cam: [0, 2.6, 14], look: [0, 2.9, 0], wide: 10, dust: 0.45, light: 0.35 },
};

export const SHAPES: Record<string, (n: number) => Shape | Moving> = {
  gate, branches, rings, merge, bend, drift, loop5: loop(5), loop6: loop(6),
};

/** Each page's lettering and metal. The colours follow .metal-* in globals.css. */
export const PAGES: Record<string, { lines: string[]; metal: [string, string, string]; width: number }> = {
  "/": { lines: ["K. Manna"], metal: ["#ffffff", "#d5dae1", "#868e99"], width: 10 },
  "/ai-ml": { lines: ["Artificial Intelligence /", "Machine Learning"], metal: ["#efe9ff", "#bba9f5", "#7158d6"], width: 11 },
  "/webdev": { lines: ["Web Development"], metal: ["#e3f4ff", "#8fcaf0", "#3d86bd"], width: 11 },
  "/others": { lines: ["Others"], metal: ["#fff3c4", "#f2cc60", "#c8901f"], width: 8 },
};
