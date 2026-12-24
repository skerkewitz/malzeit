// Boards of generated screens, for the benchmark (benchmark.spec.ts) and the test that the
// board malzeit is built for fits the browser and a room (ADR-6HPH4XF4).
import { FORMAT_VERSION } from "../src/engine/format";
import { encodePoints } from "../src/engine/strokes";
import type { BoardObject } from "../src/engine/types";

const SCREEN = { w: 3840, h: 2160 };

/** What one screen holds (ADR-6HPH4XF4): a typical one has 15 shapes, 15 arrows, 20 texts, 5
 * notes and 60 pen strokes of about 200 points; a dense one is mostly handwriting, 300 strokes
 * of about 250 points and 150 other objects. */
const DENSITY = {
  typical: { shapes: 15, arrows: 15, texts: 20, notes: 5, strokes: 60, points: [100, 300] },
  dense: { shapes: 40, arrows: 40, texts: 50, notes: 20, strokes: 300, points: [150, 350] },
} as const;

export type Density = keyof typeof DENSITY;

/** A repeatable random number in [0, 1). */
function random(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const INK = ["#1e1e1e", "#e03131", "#1971c2", "#2f9e44"];

/** A pen stroke as the pen leaves it: points a few units apart, smoothed, so its coordinates
 * have as many digits as a drawn one's. */
function stroke(r: () => number, id: string, x: number, y: number, count: number): BoardObject {
  let angle = r() * Math.PI * 2;
  let [px, py] = [x, y];
  const points = [x, y];
  for (let k = 1; k < count; k++) {
    angle += (r() - 0.5) * 0.8;
    const step = 1 + r() * 3;
    x += Math.cos(angle) * step;
    y += Math.sin(angle) * step;
    px += (x - px) * 0.5;
    py += (y - py) * 0.5;
    points.push(px, py);
  }
  return { id, type: "stroke", points, color: INK[Math.floor(r() * INK.length)]!, width: 3 };
}

/** A board of `screens` 4K screens in a square, each filled as `density` says. */
export function board(screens: number, density: Density): BoardObject[] {
  const r = random(screens * 31 + (density === "dense" ? 7 : 3));
  const d = DENSITY[density];
  const side = Math.max(1, Math.round(Math.sqrt(screens)));
  const objects: BoardObject[] = [];
  let n = 0;
  const id = () => `b${(n++).toString(36).padStart(6, "0")}${Math.floor(r() * 2 ** 32).toString(36)}`;
  for (let s = 0; s < screens; s++) {
    const ox = (s % side) * SCREEN.w;
    const oy = Math.floor(s / side) * SCREEN.h;
    const at = (margin = 200): [number, number] => [ox + margin + r() * (SCREEN.w - 2 * margin), oy + margin + r() * (SCREEN.h - 2 * margin)];
    for (let i = 0; i < d.shapes; i++) {
      const [x, y] = at();
      objects.push({ id: id(), type: "shape", shape: i % 2 ? "rect" : "ellipse", x, y, w: 80 + r() * 200, h: 60 + r() * 120, color: INK[i % INK.length]!, width: 3 });
    }
    for (let i = 0; i < d.arrows; i++) {
      const [x1, y1] = at();
      objects.push({ id: id(), type: "connector", x1, y1, x2: x1 + (r() - 0.5) * 400, y2: y1 + (r() - 0.5) * 400, color: "#1e1e1e", width: 3, endHead: "arrow" });
    }
    for (let i = 0; i < d.texts; i++) {
      const [x, y] = at();
      objects.push({ id: id(), type: "text", x, y, text: `Text ${i} on screen ${s}`, size: 24, color: "#1e1e1e" });
    }
    for (let i = 0; i < d.notes; i++) {
      const [x, y] = at();
      objects.push({ id: id(), type: "note", x, y, w: 200, h: 200, text: `Note ${i}\nwith two lines`, color: "#ffec99" });
    }
    for (let i = 0; i < d.strokes; i++) {
      const [x, y] = at();
      const [low, high] = d.points;
      objects.push(stroke(r, id(), x, y, low + Math.floor(r() * (high - low))));
    }
  }
  return objects;
}


/** The text of a board file of a little more than `megabytes`, of 100 long pen strokes. */
export function largeBoard(megabytes: number): string {
  const count = Math.ceil((megabytes * 1024 * 1024) / 100 / 4);
  const objects = Array.from({ length: 100 }, (_, i) => {
    const r = random(i + 1);
    const points: number[] = [];
    // Steps of up to 60 units, which take two characters each way or more.
    for (let k = 0, x = (i % 10) * 380, y = Math.floor(i / 10) * 210; k < count; k++) points.push((x += (r() - 0.5) * 120), (y += (r() - 0.5) * 120));
    return { id: `large${i}`, type: "stroke", points: encodePoints(points), color: INK[i % INK.length], width: 3 };
  });
  return JSON.stringify({ malzeit: FORMAT_VERSION, objects });
}
