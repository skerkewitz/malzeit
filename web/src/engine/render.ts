// Draws board objects on a 2D context whose transform maps canvas units (ADR-6HKC2RSF).
import { boxOf, corners, type Box } from "./box";
import { opacityOf, opaque } from "./color";
import type { Writing } from "./connectorText";
import { drawObjects } from "./fades";
import { fitInto } from "./mermaid";
import { definitionOf } from "./objects";
import { pictureBox } from "./objects/image";
import { DIAGRAM_ERROR, DIAGRAM_ERROR_TEXT, glyphTop, HALF_LEADING, LEFT_OF_X, PLACEHOLDER, SHADOW, type DiagramLook, type GradientFill, type Paint, type Painter, type TextBlock, type TextRun } from "./painter";
import { tracePath, type Seg } from "./path";
import type { Caster } from "./shadow";
import { drawShadows, type ShadowPictures } from "./shadowPictures";
import { fontFor, type FontStyle, type Measure } from "./text";
import type { BoardObject, ImageObject, MermaidObject, Shadow } from "./types";

/** What an image shows: its decoded picture, or null while there is none (images spec, "Images
 * in a room": a grey box marks its place). */
export type PictureLook = (o: ImageObject) => CanvasImageSource | null;

const PLACEHOLDER_LINE = "#ced4da";

/** The size of a decoded picture, in its pixels. */
export function sizeOf(image: CanvasImageSource): [number, number] {
  if (typeof HTMLImageElement !== "undefined" && image instanceof HTMLImageElement) return [image.naturalWidth, image.naturalHeight];
  const { width, height } = image as { width: number | SVGAnimatedLength; height: number | SVGAnimatedLength };
  return [typeof width === "number" ? width : width.baseVal.value, typeof height === "number" ? height : height.baseVal.value];
}
const SOLID: number[] = [];

/** How many pixels of the canvas a unit has, also when it is turned. */
function scaleOf(ctx: CanvasRenderingContext2D): number {
  const { a, b } = ctx.getTransform();
  return Math.hypot(a, b);
}

/** The canvases for `faded`, one for each depth: what is faded can hold more that is. */
const sheets: CanvasRenderingContext2D[] = [];
/** How many of them are being drawn on. */
let inUse = 0;

/** An empty canvas of at least `w` by `h` pixels, the same one every time at the same depth. */
function sheetOf(w: number, h: number): CanvasRenderingContext2D {
  const sheet = (sheets[inUse] ??= document.createElement("canvas").getContext("2d")!);
  const { canvas } = sheet;
  if (canvas.width < w || canvas.height < h) Object.assign(canvas, { width: Math.max(canvas.width, w), height: Math.max(canvas.height, h) });
  sheet.setTransform(1, 0, 0, 1, 0, 0);
  sheet.clearRect(0, 0, w, h);
  return sheet;
}

/** Draws `o`. `withoutText` leaves out the text that is being written in the field; `look` says what each diagram shows and `picture` what each image shows, a grey box
 * without them. At `zoom`, a frame's title and line are as large on screen as at 100%. */
export function drawObject(
  ctx: CanvasRenderingContext2D,
  o: BoardObject,
  measure: Measure,
  withoutText: boolean | Writing = false,
  look?: DiagramLook,
  picture?: PictureLook,
  zoom = 1,
): void {
  drawObjects(new CanvasPainter(ctx, 1 / zoom, look, picture), [o], measure, (p, x) => definitionOf(x).draw(p, x, measure, withoutText));
}

/** Draws on a canvas; the overview map draws with one of its own that is made from it (overview.ts). */
export class CanvasPainter implements Painter {
  /** The room between letters that is set on the canvas; 0 again when a block or its runs are drawn. */
  private room = 0;

  constructor(
    protected readonly ctx: CanvasRenderingContext2D,
    readonly pixel: number,
    private readonly look?: DiagramLook,
    private readonly picture?: PictureLook,
    private readonly shadowPictures?: ShadowPictures,
    readonly isDead?: (href: string) => boolean,
  ) {}

  path(segs: readonly Seg[], { fill, line, evenOdd }: Paint): void {
    const { ctx } = this;
    ctx.beginPath();
    tracePath(ctx, segs);
    if (fill) {
      const rule = evenOdd ? "evenodd" : "nonzero";
      if (typeof fill === "string") {
        ctx.fillStyle = fill;
        ctx.fill(rule);
      } else this.fillGradient(fill, rule);
    }
    if (!line) return;
    ctx.lineWidth = line.width;
    ctx.lineCap = line.flat ? "butt" : "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = line.color;
    if (line.dash?.length) ctx.setLineDash(line.dash);
    ctx.stroke();
    if (line.dash?.length) ctx.setLineDash(SOLID);
  }

  /** Fills the path that is traced. */
  private fillGradient(fill: GradientFill, rule: CanvasFillRule): void {
    const { ctx } = this;
    const paint = fill.kind === "linear" ? ctx.createLinearGradient(fill.from.x, fill.from.y, fill.to.x, fill.to.y) : ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (const [at, color] of fill.stops) paint.addColorStop(at, color);
    ctx.fillStyle = paint;
    if (fill.kind === "linear") {
      ctx.fill(rule);
      return;
    }
    // A circle, stretched to the ellipse: the path keeps its place, as it was traced before.
    const { centre, radii } = fill;
    ctx.save();
    ctx.translate(centre.x, centre.y);
    ctx.scale(radii.x, radii.y);
    ctx.fill(rule);
    ctx.restore();
  }

  dot(x: number, y: number, radius: number, color: string): void {
    const { ctx } = this;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  /** Drawn on a canvas of its own as large as the part in view, then put on this one. */
  faded(opacity: number, box: Box, draw: (painter: Painter) => void): void {
    if (opacity >= 1) {
      draw(this);
      return;
    }
    const { ctx } = this;
    // As it lies on the canvas, also when it is drawn turned.
    const { a, b, c, d, e, f } = ctx.getTransform();
    const at = boxOf(corners(box).flatMap((_, i, list) => (i % 2 ? [] : [a * list[i] + c * list[i + 1] + e, b * list[i] + d * list[i + 1] + f])));
    const left = Math.max(0, Math.floor(at.x) - 1);
    const top = Math.max(0, Math.floor(at.y) - 1);
    const w = Math.min(ctx.canvas.width, Math.ceil(at.x + at.w) + 1) - left;
    const h = Math.min(ctx.canvas.height, Math.ceil(at.y + at.h) + 1) - top;
    if (w <= 0 || h <= 0) return;
    const sheet = sheetOf(w, h);
    sheet.setTransform(a, b, c, d, e - left, f - top);
    inUse++;
    try {
      draw(new CanvasPainter(sheet, this.pixel, this.look, this.picture, this.shadowPictures, this.isDead));
    } finally {
      inUse--;
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha *= opacity;
    ctx.drawImage(sheet.canvas, 0, 0, w, h, left, top, w, h);
    ctx.restore();
  }

  multiplied(draw: (painter: Painter) => void): void {
    const { ctx } = this;
    ctx.globalCompositeOperation = "multiply";
    draw(this);
    ctx.globalCompositeOperation = "source-over";
  }

  turned(angle: number, { x, y }: { x: number; y: number }, draw: (painter: Painter) => void): void {
    const { ctx } = this;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((angle * Math.PI) / 180);
    ctx.translate(-x, -y);
    draw(this);
    ctx.restore();
  }

  paper({ x, y, w, h }: Box, color: string): void {
    const { ctx } = this;
    const through = opacityOf(color) < 1;
    // Shadows are in device pixels and ignore the transform: scale them by hand.
    const scale = scaleOf(ctx);
    ctx.save();
    if (through) {
      // Only around the paper: everything but the paper is left to draw on.
      const far = 40;
      ctx.beginPath();
      ctx.rect(x - far, y - far, w + 2 * far, h + 2 * far);
      ctx.rect(x, y, w, h);
      ctx.clip("evenodd");
    }
    ctx.shadowColor = "rgba(0, 0, 0, 0.18)";
    ctx.shadowBlur = 2 * SHADOW.blur * scale;
    ctx.shadowOffsetY = SHADOW.down * scale;
    ctx.fillStyle = opaque(color);
    ctx.fillRect(x, y, w, h);
    ctx.restore();
    if (!through) return;
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  shadows(of: Caster, shadows: readonly Shadow[]): void {
    if (this.shadowPictures) this.shadowPictures.draw(this.ctx, of, shadows);
    else drawShadows(this.ctx, of, shadows);
  }

  text(block: TextBlock): void {
    const { ctx } = this;
    this.clipped(block.within);
    ctx.font = fontFor(block.size, block);
    this.setRoom(block.size, block);
    const { align = "left" } = block;
    ctx.textAlign = align;
    // The browser counts the room after the last letter to the line, which is placed without it.
    const x = block.x + LEFT_OF_X[align] * (block.spacing ?? 0) * block.size;
    ctx.textBaseline = "top";
    ctx.fillStyle = block.color;
    block.lines.forEach((line, i) => ctx.fillText(line, x, glyphTop(block, i)));
    ctx.restore();
    this.room = 0;
  }

  runs(runs: readonly TextRun[], color: string, within?: Box): void {
    const { ctx } = this;
    this.clipped(within);
    ctx.textBaseline = "top";
    for (const run of runs) {
      ctx.fillStyle = run.color ?? color;
      const font = fontFor(run.size, run.font);
      if (ctx.font !== font) ctx.font = font;
      this.setRoom(run.size, run.font);
      ctx.fillText(run.text, run.x, run.top + HALF_LEADING * run.size);
    }
    ctx.restore();
    this.room = 0;
  }

  /** The room between the letters of text at `size`, set only where it differs, as setting is slow. */
  private setRoom(size: number, { spacing = 0 }: FontStyle): void {
    const room = spacing * size;
    if (room !== this.room) this.ctx.letterSpacing = `${(this.room = room)}px`;
  }

  /** Saves the context and cuts off what is drawn outside `within`, when there is one. */
  private clipped(within: Box | undefined): void {
    const { ctx } = this;
    ctx.save();
    if (!within) return;
    ctx.beginPath();
    ctx.rect(within.x, within.y, within.w, within.h);
    ctx.clip();
  }

  image(o: ImageObject): void {
    const { ctx } = this;
    const image = this.picture?.(o);
    if (!image) {
      this.placeholder(o);
      return;
    }
    const at = pictureBox(o, ...sizeOf(image));
    ctx.save();
    ctx.beginPath();
    ctx.rect(o.x, o.y, o.w, o.h);
    ctx.clip();
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, at.x, at.y, at.w, at.h);
    ctx.restore();
  }

  diagram(o: MermaidObject): void {
    const { ctx } = this;
    const state = this.look?.(o);
    if (state?.kind === "drawn" && state.drawing.image) {
      const fit = fitInto(o, state.drawing.width, state.drawing.height);
      ctx.drawImage(state.drawing.image, fit.x, fit.y, fit.w, fit.h);
      return;
    }
    this.placeholder(o);
    if (state?.kind !== "failed") return;
    ctx.save();
    ctx.font = fontFor(Math.min(16, o.h / 3));
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = DIAGRAM_ERROR_TEXT;
    ctx.fillText(DIAGRAM_ERROR, o.x + o.w / 2, o.y + o.h / 2, o.w);
    ctx.restore();
  }

  /** A grey box with a thin outline, where a diagram or picture is not there yet. */
  private placeholder({ x, y, w, h }: Box): void {
    const { ctx } = this;
    const scale = scaleOf(ctx);
    ctx.save();
    ctx.fillStyle = PLACEHOLDER;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = PLACEHOLDER_LINE;
    ctx.lineWidth = 1 / (scale || 1);
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
  }
}
