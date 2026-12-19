// The freehand pen: smoothed strokes in the selected colour and width.
import { drawObject } from "../render";
import { StrokeBuilder } from "../smoothing";
import { newId } from "../ids";
import type { Stroke } from "../types";
import type { Point, Tool, ToolContext } from "./tool";

export class PenTool implements Tool {
  readonly cursor = "crosshair";
  private drawing: { id: string; builder: StrokeBuilder; color: string; width: number } | null = null;

  constructor(private readonly ctx: ToolContext) {}

  down(p: Point): void {
    const { color, width } = this.ctx.style();
    this.drawing = { id: newId(), builder: new StrokeBuilder(p.x, p.y, this.ctx.pen(), this.ctx.view().zoom), color, width };
    this.ctx.previewChanged();
  }

  move(points: Point[]): void {
    if (!this.drawing) return;
    for (const q of points) this.drawing.builder.add(q.x, q.y);
    this.ctx.previewChanged();
  }

  up(): void {
    if (!this.drawing) return;
    const { id, builder, color, width } = this.drawing;
    const stroke: Stroke = { id, type: "stroke", points: builder.finish(), color, width };
    this.drawing = null;
    this.ctx.commit({ kind: "add", items: [{ object: stroke, index: this.ctx.board.objects.length }] });
    this.ctx.previewChanged();
  }

  cancel(): void {
    this.up();
  }

  preview(c: CanvasRenderingContext2D): void {
    for (const stroke of this.previewObjects()) drawObject(c, stroke, this.ctx.measure);
  }

  previewObjects(): Stroke[] {
    if (!this.drawing) return [];
    const { id, builder, color, width } = this.drawing;
    return [{ id, type: "stroke", points: builder.preview(), color, width }];
  }

  busy(): boolean {
    return this.drawing !== null;
  }
}
