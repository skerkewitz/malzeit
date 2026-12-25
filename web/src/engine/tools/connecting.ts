// Connecting from the connect dots around the selected shape or note, while the Select or Lasso tool is
// active (connect-from-dots spec): the preview at a dot, the copy a click adds, the connector a drag
// draws, and the one that waits for what comes at its end.
import { bindTo, boundPoint, isTarget, withBinding } from "../connectors";
import { newId } from "../ids";
import { drawObject } from "../render";
import { drawGuides } from "../snap";
import { bounds, outlinePoints, pointInLoop } from "../transform";
import { ownPlace } from "../turn";
import type { BoardObject, ConnectorObject } from "../types";
import { addedAt, connectionPoint, connectorLike, copyBeside, dotAt, drawDots, drawLine, drawPoints, drawPlace, opposite, endingAt, endingHints, type ConnectChoice, type Ending, type Side, type Source } from "./dots";
import { drawHighlight } from "./handles";
import type { KeyHint } from "./keyHints";
import type { Point, ToolContext } from "./tool";

/** What connecting needs from the tool it belongs to. */
interface Host {
  selectOnly(ids: ReadonlySet<string>): void;
  /** Opens the shape, note or text `object`, just added, for writing. */
  write(object: BoardObject): void;
}

export class Connecting {
  /** The dot under the pointer. */
  private hovered: Side | null = null;
  /** A press on a dot; `line` once the pointer has moved past a click. */
  private drag: { source: Source; side: Side; id: string; line: ConnectorObject | null; ending: Ending | null; last: Point | null } | null = null;
  /** A connector drawn to the empty board, until the user picks what comes at its end. It is not on
   * the board yet, so that it and what is picked are one change. */
  private waiting: { line: ConnectorObject; source: Source } | null = null;

  constructor(
    private readonly ctx: ToolContext,
    private readonly host: Host,
  ) {}

  /** The pointer is at `p`, or away for null, and the connect dots of `source` show; whether it is on one. */
  hover(source: Source | null, p: Point | null): boolean {
    const side = (source && p && dotAt(source, p, this.ctx.view().zoom)?.side) ?? null;
    if (side !== this.hovered) {
      this.hovered = side;
      this.ctx.previewChanged();
    }
    return side !== null;
  }

  /** Takes a press on the dot of `source` at `side`. */
  press(source: Source, side: Side): void {
    this.drag = { source, side, id: newId(), line: null, ending: null, last: null };
    this.ctx.previewChanged();
  }

  /** Whether the press has become a drag. */
  drawing(): boolean {
    return this.drag?.line != null;
  }

  /** Draws the connector to `p`; `shift` keeps its angle, and `freely` snaps to nothing and ends
   * at its very place. */
  drawTo(p: Point, shift: boolean, freely: boolean): void {
    const { drag, ctx } = this;
    if (!drag) return;
    const from = connectionPoint(drag.source, drag.side, ctx.measure);
    const ending = endingAt(ctx, p, from, shift, freely, () => ctx.snapTargets(new Set()), outOfReach(drag.source, p, ctx));
    const to = ending.point;
    drag.ending = ending;
    drag.last = p;
    drag.line = withBinding(this.lineFrom(drag.source, drag.side, to, drag.id), "end", ending.target && bindTo(ending.target, to.x, to.y, ctx.measure, ending.exact));
    ctx.previewChanged();
  }

  hints(): KeyHint[] {
    const { drag, ctx } = this;
    return drag?.line && drag.last ? endingHints(ctx, drag.last, () => ctx.snapTargets(new Set()), new Set([drag.source.id])) : [];
  }

  release(p: Point): void {
    const { drag, ctx } = this;
    this.cancel();
    if (!drag || !ctx.board.objects.some((o) => o.id === drag.source.id)) return;
    if (!drag.line) {
      const { copy, line } = this.copyAt(drag.source, drag.side, drag.id);
      this.addAndWrite(copy, line);
    } else if (drag.line.end) this.add([drag.line]);
    else if (!insideSource(drag.source, p)) {
      this.waiting = { line: drag.line, source: drag.source };
      ctx.selectionChanged();
    }
  }

  cancel(): void {
    this.drag = null;
    this.hovered = null;
    this.ctx.previewChanged();
  }

  /** Where the end is that waits for what comes at it, or null. */
  waitingAt(): Point | null {
    return this.waiting && { x: this.waiting.line.x2, y: this.waiting.line.y2 };
  }

  /** Puts `choice` at the end of the connector that waits, as one change with it; null leaves the
   * end loose and selects the connector. */
  choose(choice: ConnectChoice | null): void {
    const { waiting, ctx } = this;
    const line = this.line();
    if (!waiting || !line) return;
    this.waiting = null;
    if (choice === null) {
      this.add([line]);
      this.host.selectOnly(new Set([line.id]));
      return;
    }
    const { object, side } = addedAt(choice, waiting.source, { x: line.x1, y: line.y1 }, { x: line.x2, y: line.y2 }, ctx.style(), ctx.measure);
    const to = connectionPoint(object, side, ctx.measure);
    this.addAndWrite(object, withBinding(line, "end", bindTo(object, to.x, to.y, ctx.measure)));
  }

  /** The connector being drawn or waiting, with its start where its object is now. */
  line(): ConnectorObject | null {
    if (!this.waiting) return this.drag?.line ?? null;
    const { line } = this.waiting;
    const source = this.ctx.board.objects.find((o) => o.id === line.start?.id);
    if (!line.start || (source?.type !== "shape" && source?.type !== "note")) return line;
    const from = boundPoint(source, line.start, this.ctx.measure);
    return { ...line, x1: from.x, y1: from.y };
  }

  /** Draws the connector, or the connect dots of `source` with what a click on the one under the pointer
   * would add. */
  draw(c: CanvasRenderingContext2D, source: Source | null): void {
    const { board, measure } = this.ctx;
    const { zoom } = this.ctx.view();
    const line = this.line();
    if (line) {
      drawLine(c, line, board.objects, measure);
      const ending = this.drag?.ending;
      if (!ending) return;
      if (ending.target) drawHighlight(c, ending.target, measure, zoom);
      drawPoints(c, ending, measure, zoom);
      drawPlace(c, ending, ending.exact, zoom);
      drawGuides(c, ending.guides, zoom);
      return;
    }
    const from = this.drag?.source ?? source;
    if (!from) return;
    const side = this.drag?.side ?? this.hovered;
    if (side) {
      const { copy, line: arrow } = this.copyAt(from, side, "preview");
      c.save();
      c.globalAlpha = 0.4;
      drawLine(c, arrow, [...board.objects, copy], measure);
      drawObject(c, copy, measure);
      c.restore();
    }
    drawDots(c, from, side, zoom);
  }

  /** A connector from `side` of `source` to `to`, looking like the one drawn last. */
  private lineFrom(source: Source, side: Side, to: Point, id: string): ConnectorObject {
    const { measure } = this.ctx;
    const from = connectionPoint(source, side, measure);
    return withBinding(connectorLike(this.ctx.lastConnector(), this.ctx.style(), id, from, to), "start", bindTo(source, from.x, from.y, measure));
  }

  /** What a click on the dot at `side` adds. */
  private copyAt(source: Source, side: Side, id: string): { copy: Source; line: ConnectorObject } {
    const { board, measure } = this.ctx;
    const copy = copyBeside(source, side, board.objects, measure);
    const to = connectionPoint(copy, opposite(side), measure);
    return { copy, line: withBinding(this.lineFrom(source, side, to, id), "end", bindTo(copy, to.x, to.y, measure)) };
  }

  private add(objects: BoardObject[]): void {
    const at = this.ctx.board.objects.length;
    this.ctx.commit({ kind: "add", items: objects.map((object, i) => ({ object, index: at + i })) });
  }

  /** Adds `object` and the `line` to it. The object is selected while it is written in, so that its
   * dots show when writing ends. */
  private addAndWrite(object: BoardObject, line: ConnectorObject): void {
    this.add([object, line]);
    this.host.selectOnly(new Set([object.id]));
    this.host.write(object);
  }
}

/** Whether `p` is in the box of `source`, which turns with it. */
function insideSource(source: Source, p: Point): boolean {
  const { x, y } = ownPlace(p, source);
  return x >= source.x && x <= source.x + source.w && y >= source.y && y <= source.y + source.h;
}

/** The ids of what the end of a connector from `source` does not stick to with the pointer at `p`: itself, and
 * while the pointer is on it everything but what lies on it, so that a release there adds nothing. */
function outOfReach(source: Source, p: Point, ctx: ToolContext): ReadonlySet<string> {
  const { objects } = ctx.board;
  if (!pointInLoop(p.x, p.y, outlinePoints(source, ctx.measure))) return new Set([source.id]);
  const at = objects.findIndex((o) => o.id === source.id);
  return new Set(objects.filter((o, i) => isTarget(o) && (i <= at || !liesOn(o, source, ctx))).map((o) => o.id));
}

/** Whether `o`, drawn after `source`, covers a part of it and does not lie around it. */
function liesOn(o: BoardObject, source: Source, ctx: ToolContext): boolean {
  const [a, b] = [bounds(o, ctx.measure), bounds(source, ctx.measure)];
  const apart = a.x >= b.x + b.w || b.x >= a.x + a.w || a.y >= b.y + b.h || b.y >= a.y + a.h;
  return !apart && !(a.x <= b.x && a.y <= b.y && a.x + a.w >= b.x + b.w && a.y + a.h >= b.y + b.h);
}
