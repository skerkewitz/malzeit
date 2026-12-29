// What the tests of old versions' boards share: the versions with fixtures and how objects
// changed since (README.md in this folder).
import { readFileSync } from "node:fs";

/** Every version with fixtures, the oldest first. */
export const VERSIONS = ["0.1.0", "0.2.0", "develop-09d7d29", "develop", "develop-77", "0.3.1", "develop-119", "develop-70", "develop-79", "develop-80", "develop-161", "0.6.0", "0.7.0", "develop-152", "develop-210", "develop-218", "develop-264", "develop-185", "develop-196", "develop-301", "develop-327", "develop-338", "develop-329", "develop-324", "develop-277", "develop-162", "develop-348", "develop-413", "develop-279", "develop-417", "develop-421", "develop-416", "develop-419", "develop-418", "develop-532", "develop-527", "develop-340", "develop-523"];

/** The grid of a version's board (layout spec), as its entry in the board's list; none before
 * format 9. */
export function expectedGrid(version: string): Record<string, unknown>[] {
  return ["develop-79", "develop-80", "develop-161", "0.6.0", "0.7.0", "develop-152", "develop-210", "develop-218", "develop-264", "develop-185", "develop-196", "develop-301", "develop-327", "develop-338", "develop-329", "develop-324", "develop-277", "develop-162", "develop-348", "develop-413", "develop-279", "develop-417", "develop-421", "develop-416", "develop-419", "develop-418", "develop-532", "develop-527", "develop-340", "develop-523"].includes(version) ? [{ id: "grid", type: "grid", on: true, step: 40 }] : [];
}

/** The description and the tags of a version's board (board-description spec), as their entry; none before format 21. */
export function expectedAbout(version: string): Record<string, unknown>[] {
  return ["develop-527", "develop-340", "develop-523"].includes(version) ? [{ id: "about", type: "about", description: "One of each kind of object", "tag:api": "API", "tag:test": "Test" }] : [];
}

/** The text of fixture `name`. */
export function fixture(name: string): string {
  return readFileSync(new URL(name, import.meta.url), "utf8");
}

/** What `<version>.storage.json` holds: the browser's localStorage entries of malzeit and the
 * pictures' IndexedDB records, with the bytes as base64. */
export interface Kept {
  localStorage: Record<string, string>;
  pictures: Record<string, { type: string; width: number; height: number; data: string }>;
}

/** The objects as today's malzeit holds what `version` held: the objects that version's app
 * had on the board (`<version>.objects.json`), through every change of the objects since. A
 * change of the format adds its step here. */
export function expectedObjects(version: string): Record<string, unknown>[] {
  const held: Record<string, unknown>[] = JSON.parse(fixture(`${version}.objects.json`));
  return held.map((o) => {
    // Up to 0.2.0 rectangles and ellipses were objects of their own (ADR-6J5CE0X0).
    if (o.type === "rect" || o.type === "ellipse") return { ...o, type: "shape", shape: o.type };
    // Before format 4 the points of strokes had every digit; now they are on the tenth
    // (ADR-6HRH9JCS).
    if (o.type === "stroke") return { ...o, points: (o.points as number[]).map((v) => Math.round(v * 10) / 10 || 0) };
    // Before format 5 lines and arrows were objects of their own; now both are connectors, an
    // arrow with an open arrow at its end (ADR-6J5CE00R).
    if (o.type === "line") return { ...o, type: "connector" };
    if (o.type === "arrow") return { ...o, type: "connector", endHead: "arrow" };
    // Before format 11 a frame had one grid of squares; now it has a list of layout grids, and
    // that grid is the first, black at 10% (frames spec).
    if (o.type === "frame" && typeof o.grid === "number") {
      const { grid, ...rest } = o;
      return { ...rest, grids: [{ kind: "squares", step: grid, color: "#1e1e1e", opacity: 0.1 }] };
    }
    // Before format 13 a rounded box was a kind of its own, its radius a sixth of its shorter
    // side and 24 at most; now it is a rectangle with that radius (ADR-6HVT8MTV).
    if (o.type === "shape" && o.shape === "roundrect") return { ...o, shape: "rect", radius: Math.min(Math.min(o.w as number, o.h as number) / 6, 24) };
    return o;
  });
}
