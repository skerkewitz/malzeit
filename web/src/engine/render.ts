// Draws board objects on a 2D context whose transform maps canvas units (ADR-6HKC2RSF).
import type { Box } from "./box";
import type { Writing } from "./connectorText";
import { fitInto } from "./mermaid";
import { definitionOf } from "./objects";
import { pictureBox } from "./objects/image";
import { DIAGRAM_ERROR, DIAGRAM_ERROR_TEXT, glyphTop, HALF_LEADING, PLACEHOLDER, type DiagramLook, type Paint, type Painter, type TextBlock, type TextRun } from "./painter";
import { tracePath, type Seg } from "./path";
import { fontFor, type Measure } from "./text";
import type { BoardObject, ImageObject, MermaidObject } from "./types";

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
  definitionOf(o).draw(new CanvasPainter(ctx, 1 / zoom, look, picture), o, measure, withoutText);
}

class CanvasPainter implements Painter {
  constructor(
    private readonly ctx: CanvasRenderingContext2D,
    readonly pixel: number,
    private readonly look?: DiagramLook,
    private readonly picture?: PictureLook,
  ) {}

  path(segs: readonly Seg[], { fill, line }: Paint): void {
    const { ctx } = this;
    ctx.beginPath();
    tracePath(ctx, segs);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (!line) return;
    ctx.lineWidth = line.width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = line.color;
    if (line.dash?.length) ctx.setLineDash(line.dash);
    ctx.stroke();
    if (line.dash?.length) ctx.setLineDash(SOLID);
  }

  dot(x: number, y: number, radius: number, color: string): void {
    const { ctx } = this;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  paper({ x, y, w, h }: Box, color: string): void {
    const { ctx } = this;
    // Shadows are in device pixels and ignore the transform: scale them by hand.
    const scale = ctx.getTransform().a;
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.18)";
    ctx.shadowBlur = 6 * scale;
    ctx.shadowOffsetY = 2 * scale;
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  }

  text(block: TextBlock): void {
    const { ctx } = this;
    this.clipped(block.within);
    ctx.font = fontFor(block.size);
    if (block.centred) ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = block.color;
    block.lines.forEach((line, i) => ctx.fillText(line, block.x, glyphTop(block, i)));
    ctx.restore();
  }

  runs(runs: readonly TextRun[], color: string, within?: Box): void {
    const { ctx } = this;
    this.clipped(within);
    ctx.textBaseline = "top";
    ctx.fillStyle = color;
    for (const run of runs) {
      const font = fontFor(run.size, run.font);
      if (ctx.font !== font) ctx.font = font;
      ctx.fillText(run.text, run.x, run.top + HALF_LEADING * run.size);
    }
    ctx.restore();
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
    const scale = ctx.getTransform().a;
    ctx.save();
    ctx.fillStyle = PLACEHOLDER;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = PLACEHOLDER_LINE;
    ctx.lineWidth = 1 / (scale || 1);
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
  }
}
