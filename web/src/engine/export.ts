// Images of the board, drawn from its objects (board-export spec, ADR-6HK9Y5RS): a PNG through
// the board's own drawing code, and an SVG written from the same geometry, with each Mermaid
// diagram as the SVG Mermaid drew.
import { curveSegments, isDot } from "./curve";
import { connectorDash, connectorHeads, connectorPathData } from "./connectorPath";
import { noteLayout } from "./note";
import { fitInto, withRootAttributes } from "./mermaid";
import { dataUrl, type Picture } from "./picture";
import { dashPattern, shapePaths, shapeTextLayout, svgPath } from "./shapes";
import { DIAGRAM_ERROR, DIAGRAM_PLACEHOLDER, drawObject, HALF_LEADING, NOTE_TEXT_COLOR, noteTextTop, type DiagramLook, type PictureLook } from "./render";
import { FONT_FAMILY, LINE_HEIGHT, splitLines, type Measure } from "./text";
import { boundsOf, type Box } from "./transform";
import type { BoardObject, ImageObject, MermaidObject, ShapeObject } from "./types";

/** The room around the objects, in board units: it holds half the thickest line, the ends of
 * an arrow head's lines and a note's shadow, which lie outside the box along the centres. */
export const EXPORT_MARGIN = 24;
/** Pixels per board unit in a PNG. */
export const PNG_SCALE = 2;
/** The longest side of a PNG, in pixels; larger images are scaled down to it. */
export const PNG_MAX_SIDE = 8192;

export type Background = "white" | "transparent";

/** How far the alphabetic baseline lies below the top of a line at a font size. */
export type Ascent = (size: number) => number;

/** The part of the board an image of `objects` shows, or null for none. */
export function exportArea(objects: BoardObject[], measure: Measure): Box | null {
  const box = boundsOf(objects, measure);
  if (!box) return null;
  return { x: box.x - EXPORT_MARGIN, y: box.y - EXPORT_MARGIN, w: box.w + 2 * EXPORT_MARGIN, h: box.h + 2 * EXPORT_MARGIN };
}

/** Pixels per board unit for an image of `area`: PNG_SCALE, or less for a very large area. */
export function pngScale(area: Box): number {
  return Math.min(PNG_SCALE, PNG_MAX_SIDE / Math.max(area.w, area.h));
}

/** A canvas with `objects` drawn as the board draws them, or null for none. */
export function drawPng(
  objects: BoardObject[],
  measure: Measure,
  background: Background,
  look?: DiagramLook,
  picture?: PictureLook,
): HTMLCanvasElement | null {
  const area = exportArea(objects, measure);
  if (!area) return null;
  const scale = pngScale(area);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.min(PNG_MAX_SIDE, Math.round(area.w * scale)));
  canvas.height = Math.max(1, Math.min(PNG_MAX_SIDE, Math.round(area.h * scale)));
  const ctx = canvas.getContext("2d")!;
  if (background === "white") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.setTransform(scale, 0, 0, scale, -area.x * scale, -area.y * scale);
  for (const o of objects) drawObject(ctx, o, measure, false, look, picture);
  return canvas;
}

/** An SVG document of `objects` in board units, or null for none. `look` gives the drawings of
 * diagrams and `pictureOf` the pictures of images; without them, a diagram or an image is a
 * grey box. */
export function toSvg(
  objects: BoardObject[],
  measure: Measure,
  ascent: Ascent,
  background: Background,
  look?: DiagramLook,
  pictureOf?: (name: string) => Picture | undefined,
): string | null {
  const area = exportArea(objects, measure);
  if (!area) return null;
  const defs: string[] = [];
  const body: string[] = [];
  if (background === "white") body.push(`<rect x="${n(area.x)}" y="${n(area.y)}" width="${n(area.w)}" height="${n(area.h)}" fill="#ffffff"/>`);
  let notes = 0;
  for (const o of objects) {
    if (o.type === "note") {
      if (notes === 0) {
        defs.push(
          '<filter id="note-shadow" x="-20%" y="-20%" width="140%" height="140%">' +
            '<feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#000000" flood-opacity="0.18"/></filter>',
        );
      }
      notes++;
      body.push(...noteSvg(o, notes, measure, ascent, defs));
    } else if (o.type === "mermaid") {
      body.push(...diagramSvg(o, look));
    } else if (o.type === "image") {
      body.push(imageSvg(o, pictureOf?.(o.picture)));
    } else if (o.type === "shape") {
      body.push(...shapeSvg(o, measure, ascent));
    } else {
      body.push(...objectSvg(o, ascent));
    }
  }
  return [
    `<svg xmlns="http://www.w3.org/2000/svg"${objects.some((o) => o.type === "image") ? ' xmlns:xlink="http://www.w3.org/1999/xlink"' : ""} width="${n(area.w)}" height="${n(area.h)}" viewBox="${n(area.x)} ${n(area.y)} ${n(area.w)} ${n(area.h)}">`,
    ...(defs.length ? ["<defs>", ...defs, "</defs>"] : []),
    ...body,
    "</svg>",
    "",
  ].join("\n");
}

/** Mermaid's own SVG, nested and fitted into the diagram's box, so its labels stay text. */
function diagramSvg(o: MermaidObject, look: DiagramLook | undefined): string[] {
  const state = look ? look(o) : ({ kind: "pending" } as const);
  if (state.kind === "drawn") {
    const fit = fitInto(o, state.drawing.width, state.drawing.height);
    return [withRootAttributes(state.drawing.svg, { x: n(fit.x), y: n(fit.y), width: n(fit.w), height: n(fit.h) })];
  }
  const out = [`<rect x="${n(o.x)}" y="${n(o.y)}" width="${n(o.w)}" height="${n(o.h)}" fill="${DIAGRAM_PLACEHOLDER}"/>`];
  if (state.kind === "failed") {
    out.push(
      `<text x="${n(o.x + o.w / 2)}" y="${n(o.y + o.h / 2)}" font-family="${attr(FONT_FAMILY)}" font-size="${n(Math.min(16, o.h / 3))}" text-anchor="middle" dominant-baseline="middle" fill="#868e96">${DIAGRAM_ERROR}</text>`,
    );
  }
  return out;
}

/** An image's picture, held in the file as a data URL (board-export spec, "Images in an SVG").
 * `xlink:href` rather than SVG 2's `href`, because viewers that know only SVG 1.1 read it too. */
function imageSvg(o: ImageObject, picture: Picture | undefined): string {
  const box = `x="${n(o.x)}" y="${n(o.y)}" width="${n(o.w)}" height="${n(o.h)}"`;
  if (!picture) return `<rect ${box} fill="${DIAGRAM_PLACEHOLDER}"/>`;
  return `<image ${box} preserveAspectRatio="none" xlink:href="${dataUrl(picture)}"/>`;
}

/** A shape as paths with the same curves as on the board, and its text as SVG text. */
function shapeSvg(o: ShapeObject, measure: Measure, ascent: Ascent): string[] {
  const paths = shapePaths(o);
  const dash = dashPattern(o);
  const line = `stroke="${attr(o.color)}" stroke-width="${n(o.width)}" stroke-linecap="round" stroke-linejoin="round"${dash.length ? ` stroke-dasharray="${dash.map(n).join(" ")}"` : ""}`;
  const fill = `fill="${o.fill ? attr(o.fill) : "none"}"`;
  // Rectangles and ellipses stay SVG rectangles and ellipses, which other programs edit as such.
  const outline =
    o.shape === "rect"
      ? `<rect x="${n(o.x)}" y="${n(o.y)}" width="${n(o.w)}" height="${n(o.h)}" ${fill} ${line}/>`
      : o.shape === "ellipse"
        ? `<ellipse cx="${n(o.x + o.w / 2)}" cy="${n(o.y + o.h / 2)}" rx="${n(o.w / 2)}" ry="${n(o.h / 2)}" ${fill} ${line}/>`
        : `<path d="${svgPath(paths.outline, n)}" ${fill} ${line}/>`;
  const out = [outline];
  if (paths.detail.length) out.push(`<path d="${svgPath(paths.detail, n)}" fill="none" ${line}/>`);
  if (!o.text) return out;
  const { size, lines, top, area } = shapeTextLayout(o, measure);
  const placed = lines.map((t, i) => ({ text: t, x: area.x + area.w / 2, y: top + (i * LINE_HEIGHT + HALF_LEADING) * size + ascent(size) }));
  return [...out, ...textGroup(`fill="${attr(o.color)}" text-anchor="middle"`, size, placed)];
}

function objectSvg(o: Exclude<BoardObject, { type: "note" | "mermaid" | "image" | "shape" }>, ascent: Ascent): string[] {
  if (o.type === "text") {
    const lines = splitLines(o.text).map((t, i) => ({ text: t, x: o.x, y: o.y + (i * LINE_HEIGHT + HALF_LEADING) * o.size + ascent(o.size) }));
    return textGroup(`fill="${attr(o.color)}"`, o.size, lines);
  }
  const line = `fill="none" stroke="${attr(o.color)}" stroke-width="${n(o.width)}" stroke-linecap="round" stroke-linejoin="round"`;
  switch (o.type) {
    case "stroke": {
      if (o.points.length < 2) return [];
      if (isDot(o.points)) return [`<circle cx="${n(o.points[0])}" cy="${n(o.points[1])}" r="${n(o.width / 2)}" fill="${attr(o.color)}"/>`];
      const d = curveSegments(o.points)
        .map((s) => (s.kind === "move" ? `M${n(s.x)} ${n(s.y)}` : s.kind === "line" ? `L${n(s.x)} ${n(s.y)}` : `Q${n(s.cx)} ${n(s.cy)} ${n(s.x)} ${n(s.y)}`))
        .join(" ");
      return [`<path d="${d}" ${line}/>`];
    }
    case "line":
    case "arrow": {
      const dash = connectorDash(o);
      const dashed = dash.length ? ` stroke-dasharray="${dash.map(n).join(" ")}"` : "";
      const out = [`<path d="${connectorPathData(o, n)}" ${line}${dashed}/>`];
      for (const h of connectorHeads(o)) {
        let d = "";
        for (let i = 0; i + 1 < h.points.length; i += 2) d += `${i ? "L" : "M"}${n(h.points[i])} ${n(h.points[i + 1])}`;
        if (h.closed) d += "Z";
        out.push(`<path d="${d}" ${h.filled ? line.replace('fill="none"', `fill="${attr(o.color)}"`) : line}/>`);
      }
      return out;
    }
  }
}

function noteSvg(note: Extract<BoardObject, { type: "note" }>, index: number, measure: Measure, ascent: Ascent, defs: string[]): string[] {
  const box = `x="${n(note.x)}" y="${n(note.y)}" width="${n(note.w)}" height="${n(note.h)}"`;
  const out = [`<rect ${box} fill="${attr(note.color)}" filter="url(#note-shadow)"/>`];
  if (note.text === "") return out;
  const { size, lines } = noteLayout(note, measure);
  const top = noteTextTop(note, size, lines.length);
  const id = `note-clip-${index}`;
  defs.push(`<clipPath id="${id}"><rect ${box}/></clipPath>`);
  const placed = lines.map((t, i) => ({ text: t, x: note.x + note.w / 2, y: top + (i * LINE_HEIGHT + HALF_LEADING) * size + ascent(size) }));
  return [...out, ...textGroup(`fill="${NOTE_TEXT_COLOR}" text-anchor="middle" clip-path="url(#${id})"`, size, placed)];
}

/** One `text` element per line in a group that carries the font. Each line keeps its spaces as
 * typed: Chromium reads `xml:space` only on the text element itself, not from the group. */
function textGroup(attributes: string, size: number, lines: { text: string; x: number; y: number }[]): string[] {
  const shown = lines.filter((l) => l.text !== "");
  if (shown.length === 0) return [];
  return [
    `<g ${attributes} font-family="${attr(FONT_FAMILY)}" font-size="${n(size)}">`,
    ...shown.map((l) => `<text x="${n(l.x)}" y="${n(l.y)}" xml:space="preserve" style="white-space: pre">${text(l.text)}</text>`),
    "</g>",
  ];
}

/** A number with at most two decimals, without "-0". */
function n(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return String(rounded === 0 ? 0 : rounded);
}

// Characters XML 1.0 does not allow, even escaped.
const NOT_XML = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g;

function text(s: string): string {
  return s.replace(NOT_XML, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function attr(s: string): string {
  return text(s).replace(/"/g, "&quot;");
}
