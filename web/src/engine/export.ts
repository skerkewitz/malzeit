// Images of the board, drawn from its objects (board-export spec, ADR-6J5CE0DS): a PNG through
// the board's own drawing code, and an SVG written from the same geometry, with each Mermaid
// diagram as the SVG Mermaid drew.
import { deadLinks, targetOf } from "./boardLinks";
import { untitledFrames } from "./frames";
import { around, type Box } from "./box";
import { opacityOf, opaque } from "./color";
import { drawnBox } from "./drawnBox";
import { drawObjects } from "./fades";
import { fitInto, withRootAttributes } from "./mermaid";
import { definitionOf } from "./objects";
import { pictureBox } from "./objects/image";
import { DIAGRAM_ERROR, DIAGRAM_ERROR_TEXT, glyphTop, HALF_LEADING, LEFT_OF_X, PLACEHOLDER, SHADOW, type DiagramLook, type GradientFill, type Paint, type Painter, type TextBlock, type TextRun } from "./painter";
import { svgPath, type Seg } from "./path";
import { dataUrl, type Picture } from "./picture";
import { CanvasPainter, type PictureLook } from "./render";
import { HOLDS, shadowFilter, THROWS, type Caster } from "./shadow";
import { embeddedFonts, UsedCharacters } from "./fonts";
import { familyOf, FONT_FAMILY, weightOf, type FontStyle, type Measure } from "./text";
import type { BoardObject, ImageObject, MermaidObject, Shadow, TextAlign } from "./types";

/** The room around what is drawn of the objects, in board units. */
export const EXPORT_MARGIN = 24;
/** Pixels per board unit in a PNG. */
export const PNG_SCALE = 2;
/** The longest side of a PNG, in pixels; larger images are scaled down to it. */
export const PNG_MAX_SIDE = 8192;

export type Background = "white" | "transparent";

/** How far the alphabetic baseline lies below the top of a line at a font size, in a font. */
export type Ascent = (size: number, style: FontStyle) => number;

/** The part of the board an image of `objects` shows, or null for none: all that is drawn of them,
 * without the titles of the frames in `untitled`, and the margin around it (board-export spec, "Crop"). */
export function exportArea(objects: BoardObject[], measure: Measure, untitled: ReadonlySet<string> = untitledFrames(objects)): Box | null {
  const box = drawnBox(objects, measure, untitled);
  return box && around(box, EXPORT_MARGIN);
}

/** Pixels per board unit for an image of `area`: PNG_SCALE, or less for a very large area. */
export function pngScale(area: Box): number {
  return Math.min(PNG_SCALE, PNG_MAX_SIDE / Math.max(area.w, area.h));
}

/** The longest side of a picture of the board for an agent, in pixels (room-agent spec, "What a
 * picture shows"); the server takes no larger one. */
export const PICTURE_SIDE = 1568;

/** What a picture of the board shows: a frame, by its id, or a part of the board; null for all of it. */
export type Shown = { frame: string } | { area: Box } | null;

/** The part of the board a picture of `shown` holds, or null for an empty board or a frame that is not
 * there. */
export function pictureArea(objects: BoardObject[], shown: Shown, measure: Measure): Box | null {
  if (shown && "area" in shown) return shown.area;
  const box = drawnBox(shown ? objects.filter((o) => o.type === "frame" && o.id === shown.frame) : objects, measure, untitledFrames(objects));
  if (!box) return null;
  // The title above a frame keeps its size in pixels, so on a picture made smaller it takes more units.
  const longest = Math.max(box.w, box.h);
  const margin = Math.max(EXPORT_MARGIN, (EXPORT_MARGIN * longest) / (PICTURE_SIDE - 2 * EXPORT_MARGIN));
  return around(box, margin);
}

/** Pixels per board unit for a picture of `area`. */
export function pictureScale(area: Box): number {
  return Math.min(PNG_SCALE, PICTURE_SIDE / Math.max(area.w, area.h));
}

/** A canvas that shows `area` with `objects` drawn as the board draws them, at `scale` pixels per board
 * unit. At `zoom`, the titles of frames are as large as on a board zoomed to it; those of `untitled`, else
 * those the board does not draw, are left out. `isDead` says which links lead nowhere on the board, of which `objects` can be a part. */
export function drawArea(
  objects: BoardObject[],
  area: Box,
  scale: number,
  measure: Measure,
  background: Background,
  look?: DiagramLook,
  picture?: PictureLook,
  zoom = 1,
  untitled: ReadonlySet<string> = untitledFrames(objects),
  isDead: (href: string) => boolean = deadLinks(objects),
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.min(PNG_MAX_SIDE, Math.round(area.w * scale)));
  canvas.height = Math.max(1, Math.min(PNG_MAX_SIDE, Math.round(area.h * scale)));
  const ctx = canvas.getContext("2d")!;
  if (background === "white") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.setTransform(scale, 0, 0, scale, -area.x * scale, -area.y * scale);
  drawObjects(new CanvasPainter(ctx, 1 / zoom, look, picture, undefined, isDead), objects, measure, (p, o) => definitionOf(o).draw(p, o, measure, untitled.has(o.id)));
  return canvas;
}

/** A canvas with `objects` drawn as the board draws them, or null for none. */
export function drawPng(
  objects: BoardObject[],
  measure: Measure,
  background: Background,
  look?: DiagramLook,
  picture?: PictureLook,
  untitled?: ReadonlySet<string>,
  isDead?: (href: string) => boolean,
): HTMLCanvasElement | null {
  const area = exportArea(objects, measure, untitled);
  return area && drawArea(objects, area, pngScale(area), measure, background, look, picture, 1, untitled, isDead);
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
  untitled: ReadonlySet<string> = untitledFrames(objects),
  isDead: (href: string) => boolean = deadLinks(objects),
): string | null {
  const area = exportArea(objects, measure, untitled);
  if (!area) return null;
  const painter = new SvgPainter(ascent, look, pictureOf, isDead, (href) => targetOf(objects, href)?.id ?? null);
  const places: { id: string; from: number; to: number }[] = [];
  drawObjects(painter, objects, measure, (p, o) => {
    const from = painter.body.length;
    definitionOf(o).draw(p, o, measure, untitled.has(o.id));
    places.push({ id: o.id, from, to: painter.body.length });
  });
  // What a link leads to is one element with an id; the places are in drawing order and do not overlap.
  for (const { id, from, to } of places.reverse()) {
    if (painter.linked.has(id)) painter.body.splice(from, to - from, `<g id="${attr(svgId(id))}">`, ...painter.body.slice(from, to), "</g>");
  }
  const fonts = embeddedFonts(painter.used.files());
  const defs = [...(fonts ? [`<style>\n${fonts}\n</style>`] : []), ...painter.defs];
  const body = [...(background === "white" ? [`<rect ${boxAttributes(area)} fill="#ffffff"/>`] : []), ...painter.body];
  return [
    `<svg xmlns="http://www.w3.org/2000/svg"${objects.some((o) => o.type === "image") ? ' xmlns:xlink="http://www.w3.org/1999/xlink"' : ""} width="${n(area.w)}" height="${n(area.h)}" viewBox="${n(area.x)} ${n(area.y)} ${n(area.w)} ${n(area.h)}">`,
    ...(defs.length ? ["<defs>", ...defs, "</defs>"] : []),
    ...body,
    "</svg>",
    "",
  ].join("\n");
}

/** The id of the object `id` in an SVG: a name there cannot start with a digit. */
const svgId = (id: string): string => `object-${id}`;

/** The attributes of `line` without its colour. */
function strokeOf({ width, flat, dash }: Omit<NonNullable<Paint["line"]>, "color">): string {
  return ` stroke-width="${n(width)}" stroke-linecap="${flat ? "butt" : "round"}" stroke-linejoin="round"${dash?.length ? ` stroke-dasharray="${dash.map(n).join(" ")}"` : ""}`;
}

/** Writes what the board draws as SVG elements. */
class SvgPainter implements Painter {
  readonly pixel = 1;
  readonly defs: string[] = [];
  readonly body: string[] = [];
  readonly used = new UsedCharacters();
  /** The objects that links in it lead to. */
  readonly linked = new Set<string>();
  private papers = 0;
  /** The ids of the clip paths so far. */
  private readonly clips = new Set<string>();
  private throughs = 0;
  private shadowed = 0;
  /** The angle of what is being drawn. */
  private angle = 0;
  /** The gradients so far, each with its id. */
  private readonly gradients = new Map<string, string>();

  constructor(
    private readonly ascent: Ascent,
    private readonly look: DiagramLook | undefined,
    private readonly pictureOf: ((name: string) => Picture | undefined) | undefined,
    readonly isDead: (href: string) => boolean,
    /** The ID of the object in the SVG that a link on the board leads to, or null. */
    private readonly targetIn: (href: string) => string | null,
  ) {}

  /** Rectangles and ellipses stay SVG rectangles and ellipses, which other programs edit as
   * such. */
  path(segs: readonly Seg[], { fill, line, as, evenOdd }: Paint): void {
    const stroke = line ? ` ${colored("stroke", line.color)}${strokeOf(line)}` : "";
    const paint = `${fill ? (typeof fill === "string" ? colored("fill", fill) : `fill="url(#${this.gradient(fill)})"`) + (evenOdd ? ' fill-rule="evenodd"' : "") : 'fill="none"'}${stroke}`;
    if (as?.kind === "rect") this.body.push(`<rect ${boxAttributes(as.box)} ${paint}/>`);
    else if (as?.kind === "ellipse") {
      const { x, y, w, h } = as.box;
      this.body.push(`<ellipse cx="${n(x + w / 2)}" cy="${n(y + h / 2)}" rx="${n(w / 2)}" ry="${n(h / 2)}" ${paint}/>`);
    } else this.body.push(`<path d="${svgPath(segs, n)}" ${paint}/>`);
  }

  /** The id of `fill` among the definitions; shapes that are filled alike in one place share it. */
  private gradient(fill: GradientFill): string {
    const stops = fill.stops.map(([at, color]) => `<stop offset="${n(at)}" ${colored("stop", color)}/>`).join("");
    const [tag, place] =
      fill.kind === "linear"
        ? ["linearGradient", `x1="${n(fill.from.x)}" y1="${n(fill.from.y)}" x2="${n(fill.to.x)}" y2="${n(fill.to.y)}"`]
        : ["radialGradient", `cx="0" cy="0" r="1" gradientTransform="translate(${n(fill.centre.x)} ${n(fill.centre.y)}) scale(${n(fill.radii.x)} ${n(fill.radii.y)})"`];
    const rest = `gradientUnits="userSpaceOnUse" ${place}>${stops}</${tag}>`;
    let id = this.gradients.get(tag + rest);
    if (!id) {
      id = `fill-gradient-${this.gradients.size + 1}`;
      this.gradients.set(tag + rest, id);
      this.defs.push(`<${tag} id="${id}" ${rest}`);
    }
    return id;
  }

  dot(x: number, y: number, radius: number, color: string): void {
    this.body.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(radius)}" ${colored("fill", color)}/>`);
  }

  faded(opacity: number, _box: Box, draw: (painter: Painter) => void): void {
    if (opacity < 1) this.body.push(`<g opacity="${n(opacity)}">`);
    draw(this);
    if (opacity < 1) this.body.push("</g>");
  }

  /** As a style, because `mix-blend-mode` is no attribute of SVG; a viewer that does not know it draws the
   * colour over what is below. */
  multiplied(draw: (painter: Painter) => void): void {
    this.body.push('<g style="mix-blend-mode: multiply">');
    draw(this);
    this.body.push("</g>");
  }

  turned(angle: number, { x, y }: { x: number; y: number }, draw: (painter: Painter) => void): void {
    this.body.push(`<g transform="rotate(${n(angle)} ${n(x)} ${n(y)})">`);
    this.angle = angle;
    draw(this);
    this.angle = 0;
    this.body.push("</g>");
  }

  paper(box: Box, color: string): void {
    if (this.papers++ === 0) {
      this.defs.push(
        '<filter id="note-shadow" x="-20%" y="-20%" width="140%" height="140%">' +
          `<feDropShadow dx="0" dy="${SHADOW.down}" stdDeviation="${SHADOW.blur}" flood-color="#000000" flood-opacity="0.18"/></filter>`,
      );
    }
    if (opacityOf(color) === 1) {
      this.body.push(`<rect ${boxAttributes(box)} ${colored("fill", color)} filter="url(#note-shadow)"/>`);
      return;
    }
    // The shadow alone, cut out where the paper is, and then the paper.
    if (this.throughs++ === 0) {
      this.defs.push(
        '<filter id="note-shadow-around" x="-20%" y="-20%" width="140%" height="140%">' +
          `<feDropShadow dx="0" dy="${SHADOW.down}" stdDeviation="${SHADOW.blur}" flood-color="#000000" flood-opacity="0.18"/><feComposite in2="SourceAlpha" operator="out"/></filter>`,
      );
    }
    this.body.push(`<rect ${boxAttributes(box)} fill="${opaque(color)}" filter="url(#note-shadow-around)"/>`, `<rect ${boxAttributes(box)} ${colored("fill", color)}/>`);
  }

  shadows(of: Caster, shadows: readonly Shadow[]): void {
    const id = `shadow-${++this.shadowed}`;
    this.defs.push(shadowFilter(id, of, shadows, this.angle, n));
    const { line } = of;
    const paint = line ? ` fill="${THROWS}" stroke="${shadows[0].inside ? HOLDS : THROWS}"${strokeOf(line)}` : "";
    const rule = (of.within && of.evenOdd && ' clip-rule="evenodd"') || "";
    if (of.within) this.defs.push(`<clipPath id="${id}-within"><path d="${svgPath(of.within, n)}"${rule}/></clipPath>`);
    const [start, end] = of.within ? [`<g clip-path="url(#${id}-within)">`, "</g>"] : ["", ""];
    this.body.push(`${start}<path d="${svgPath(of.segs, n)}"${of.evenOdd ? ' fill-rule="evenodd"' : ""}${paint} filter="url(#${id})"/>${end}`);
  }

  text(block: TextBlock): void {
    const { lines, size, family, color, align = "left", within } = block;
    const style: FontStyle = { family };
    const x = anchorOf(block.x, align, size, block);
    for (const line of lines) this.used.add(line, style);
    const clip = within ? this.clip(within) : "";
    const placed = lines.map((t, i) => ({ text: t, x, y: glyphTop(block, i) + this.ascent(size, style) }));
    this.body.push(...textGroup(`${colored("fill", color)}${ANCHORS[align]}${clip}${letters(block)}`, familyOf(style), size, placed));
  }

  /** One `text` element per run, each with its own font, in a group that carries the colour. */
  runs(runs: readonly TextRun[], color: string, within?: Box): void {
    const shown = runs.filter((r) => r.text !== "");
    if (shown.length === 0) return;
    // What is no code is all in one font.
    const common = familyOf({ family: shown[0].font.family });
    this.body.push(
      `<g ${colored("fill", color)}${within ? this.clip(within) : ""} font-family="${attr(common)}">`,
      ...shown.map((r) => {
        this.used.add(r.text, r.font);
        const family = familyOf(r.font);
        const font = `${letters(r.font)}${r.font.italic ? ' font-style="italic"' : ""}${family === common ? "" : ` font-family="${attr(family)}"`}`;
        const element = `<text x="${n(r.anchor ? anchorOf(r.anchor.x, r.anchor.align, r.size, r.font) : r.x)}" y="${n(r.top + HALF_LEADING * r.size + this.ascent(r.size, r.font))}" font-size="${n(r.size)}"${r.color ? ` ${colored("fill", r.color)}` : ""}${ANCHORS[r.anchor?.align ?? "left"]}${font} xml:space="preserve" style="white-space: pre">${text(r.text)}</text>`;
        return r.link ? this.linkAround(r.link, element) : element;
      }),
      "</g>",
    );
  }

  /** `element` as a link to `href`; a link to an object that is not in the SVG stays text. */
  private linkAround(href: string, element: string): string {
    if (!href.startsWith("#")) return `<a href="${attr(href)}" target="_blank" rel="noopener noreferrer">${element}</a>`;
    const id = this.targetIn(href);
    if (id === null) return element;
    this.linked.add(id);
    return `<a href="#${attr(svgId(id))}">${element}</a>`;
  }

  /** The attribute that cuts what is drawn to `within`, the clip path made for the last note. */
  private clip(within: Box): string {
    const base = `note-clip-${this.papers}`;
    let id = base;
    for (let n = 2; this.clips.has(id); n++) id = `${base}-${n}`;
    this.clips.add(id);
    this.defs.push(`<clipPath id="${id}"><rect ${boxAttributes(within)}/></clipPath>`);
    return ` clip-path="url(#${id})"`;
  }

  /** Mermaid's own SVG, nested and fitted into the diagram's box, so its labels stay text. */
  diagram(o: MermaidObject): void {
    const state = this.look?.(o);
    if (state?.kind === "drawn") {
      const fit = fitInto(o, state.drawing.width, state.drawing.height);
      this.body.push(withRootAttributes(state.drawing.svg, { x: n(fit.x), y: n(fit.y), width: n(fit.w), height: n(fit.h) }));
      return;
    }
    this.body.push(`<rect ${boxAttributes(o)} fill="${PLACEHOLDER}"/>`);
    if (state?.kind === "failed") {
      this.body.push(
        `<text x="${n(o.x + o.w / 2)}" y="${n(o.y + o.h / 2)}" font-family="${attr(FONT_FAMILY)}" font-size="${n(Math.min(16, o.h / 3))}" text-anchor="middle" dominant-baseline="middle" fill="${DIAGRAM_ERROR_TEXT}">${DIAGRAM_ERROR}</text>`,
      );
    }
  }

  /** An image's picture, held in the file as a data URL (board-export spec, "Images in an
   * SVG"). `xlink:href` rather than SVG 2's `href`, because viewers that know only SVG 1.1 read
   * it too. */
  image(o: ImageObject): void {
    const picture = this.pictureOf?.(o.picture);
    if (!picture) {
      this.body.push(`<rect ${boxAttributes(o)} fill="${PLACEHOLDER}"/>`);
      return;
    }
    // An inner svg is a window onto the picture: what lies outside the box is cut off, without a
    // clip path that needs an id.
    const at = pictureBox(o, picture.width, picture.height);
    const inner = boxAttributes({ x: at.x - o.x, y: at.y - o.y, w: at.w, h: at.h });
    this.body.push(`<svg ${boxAttributes(o)} overflow="hidden"><image ${inner} preserveAspectRatio="none" xlink:href="${dataUrl(picture)}"/></svg>`);
  }
}

/** The attributes for the weight and the letter spacing of text in `style`, each left out at its default. */
function letters(style: FontStyle): string {
  const weight = weightOf(style);
  return `${weight === "normal" ? "" : ` font-weight="${weight}"`}${style.spacing ? ` letter-spacing="${style.spacing}em"` : ""}`;
}

/** The attribute that places a line by its middle or its right end. */
const ANCHORS: Record<TextAlign, string> = { left: "", center: ' text-anchor="middle"', right: ' text-anchor="end"' };

/** Where a line placed by `x` is anchored: a viewer counts the room after its last letter to it. */
const anchorOf = (x: number, align: TextAlign, size: number, { spacing = 0 }: FontStyle): number => x + LEFT_OF_X[align] * spacing * size;

/** The attributes that paint with `color`, its opacity apart: programs that know only SVG 1.1 read no
 * "#rrggbbaa". */
function colored(what: "fill" | "stroke" | "stop", color: string): string {
  const opacity = opacityOf(color);
  return `${what === "stop" ? "stop-color" : what}="${attr(opaque(color))}"${opacity < 1 ? ` ${what}-opacity="${n(opacity)}"` : ""}`;
}

function boxAttributes({ x, y, w, h }: Box): string {
  return `x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"`;
}

/** One `text` element per line in a group that carries the font. Each line keeps its spaces as
 * typed: Chromium reads `xml:space` only on the text element itself, not from the group. */
function textGroup(attributes: string, family: string, size: number, lines: { text: string; x: number; y: number }[]): string[] {
  const shown = lines.filter((l) => l.text !== "");
  if (shown.length === 0) return [];
  return [
    `<g ${attributes} font-family="${attr(family)}" font-size="${n(size)}">`,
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
