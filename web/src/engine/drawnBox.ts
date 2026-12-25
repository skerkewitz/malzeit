// The box around everything that is drawn of objects: the text that runs out of a shape, half the
// width of lines, heads, titles and shadows, which the box of a selection (transform.ts) leaves out.
// It is found by drawing them with a painter that only measures, so it cannot differ from what the
// board and the export draw (ADR-6J3BG09F).
import { around, corners, type Box } from "./box";
import { definitionOf } from "./objects";
import { LINE_HEIGHT, measureIn, type Measure } from "./text";
import { SHADOW, type Paint, type Painter, type TextBlock, type TextRun } from "./painter";
import { sample, type Seg } from "./path";
import { shadowBoxes, type Caster } from "./shadow";
import { bounds } from "./transform";
import { turnedPoints } from "./turn";
import type { BoardObject, ImageObject, MermaidObject, Shadow } from "./types";

/** The part of `box` inside `within`, or null for none. */
function cutTo(box: Box, within: Box): Box | null {
  const x = Math.max(box.x, within.x);
  const y = Math.max(box.y, within.y);
  const w = Math.min(box.x + box.w, within.x + within.w) - x;
  const h = Math.min(box.y + box.h, within.y + within.h) - y;
  return w > 0 && h > 0 ? { x, y, w, h } : null;
}

class MeasuringPainter implements Painter {
  readonly pixel = 1;
  private left = Infinity;
  private top = Infinity;
  private right = -Infinity;
  private bottom = -Infinity;

  /** Where what is drawn turned goes. */
  private turn: ((points: readonly number[]) => readonly number[]) | null = null;

  constructor(private readonly measure: Measure) {}

  get box(): Box {
    return { x: this.left, y: this.top, w: this.right - this.left, h: this.bottom - this.top };
  }

  /** Takes in the points of a flat list, with `room` around each. */
  private points(drawn: readonly number[], room = 0): void {
    const points = this.turn ? this.turn(drawn) : drawn;
    for (let i = 0; i + 1 < points.length; i += 2) {
      this.left = Math.min(this.left, points[i] - room);
      this.right = Math.max(this.right, points[i] + room);
      this.top = Math.min(this.top, points[i + 1] - room);
      this.bottom = Math.max(this.bottom, points[i + 1] + room);
    }
  }

  add(box: Box, within?: Box): void {
    const seen = within ? cutTo(box, within) : box;
    if (seen) this.points(corners(seen));
  }

  // Lines have round corners and most of them round ends, so they reach half their width in every direction.
  path(segs: readonly Seg[], { line }: Paint): void {
    this.points(sample(segs), line ? line.width / 2 : 0);
  }

  dot(x: number, y: number, radius: number): void {
    this.points([x, y], radius);
  }

  faded(_opacity: number, _box: Box, draw: (painter: Painter) => void): void {
    draw(this);
  }

  multiplied(draw: (painter: Painter) => void): void {
    draw(this);
  }

  turned(angle: number, about: { x: number; y: number }, draw: (painter: Painter) => void): void {
    this.turn = (points) => turnedPoints(points, about, angle);
    draw(this);
    this.turn = null;
  }

  paper(box: Box): void {
    this.add(box);
    const shadow = around(box, SHADOW.reach);
    this.add({ ...shadow, y: shadow.y + SHADOW.down });
  }

  /** The shape is turned, but the light is not. */
  shadows(of: Caster, shadows: readonly Shadow[]): void {
    const { turn } = this;
    const points = sample(of.segs);
    const boxes = shadowBoxes(of, turn ? turn(points) : points, shadows);
    this.turn = null;
    for (const box of boxes) this.add(box);
    this.turn = turn;
  }

  text(block: TextBlock): void {
    const { lines, x, top, size, family, weight, spacing, centred, within } = block;
    const measure = measureIn(this.measure, { family, ...(weight && { weight }), ...(spacing && { spacing }) });
    lines.forEach((line, i) => {
      if (line.trim() === "") return;
      const w = measure(line, size);
      this.add({ x: centred ? x - w / 2 : x, y: top + i * LINE_HEIGHT * size, w, h: LINE_HEIGHT * size }, within);
    });
  }

  runs(runs: readonly TextRun[], _color: string, within?: Box): void {
    for (const { text, x, top, size, font } of runs) {
      if (text.trim() !== "") this.add({ x, y: top, w: this.measure(text, size, font), h: LINE_HEIGHT * size }, within);
    }
  }

  diagram(o: MermaidObject): void {
    this.add(o);
  }

  image(o: ImageObject): void {
    this.add(o);
  }
}

/** The box around all that is drawn of `objects` at 100%, and at least the one a selection of them
 * has; null for none. The titles of the frames in `untitled` are not drawn. */
export function drawnBox(objects: readonly BoardObject[], measure: Measure, untitled: ReadonlySet<string>): Box | null {
  if (objects.length === 0) return null;
  const painter = new MeasuringPainter(measure);
  for (const o of objects) {
    painter.add(bounds(o, measure));
    definitionOf(o).draw(painter, o, measure, untitled.has(o.id));
  }
  return painter.box;
}
