// The Select and Lasso tools: pick objects, move them, resize them, move the ends of a line
// (selection and move-and-resize specs, design of add-selection).
import type { Change, Op } from "../board";
import { elbowSegmentAt, elbowSegmentLinesUp, elbowSegmentMoved, elbowTidied, nearestOnLine, sameWay, type ElbowHandle, withPointAdded, withPointMoved, withPointRemoved } from "../connectorPath";
import { labelAt, placeToWrite, withTextAt } from "../connectorText";
import { boxOf, corners } from "../box";
import { bindTo, followUps, keptOnOutline, outlinesIn, withBinding } from "../connectors";
import { askewAlone, type Askew, keepsProportions, movedBy, scaledAlong, scaledBy, turnedBy } from "../dragged";
import { normaliseBox } from "../geometry";
import { heldAfter, isFrame, joins, uncovered, untitledFrames } from "../frames";
import { withContents } from "../frameTree";
import { Groups } from "../groups";
import { hiddenByFrames, tabsOf } from "../hidden";
import { hits, insideShape } from "../hit";
import { definitionOf } from "../objects";
import { nameOf, targetOf } from "../boardLinks";
import { checkAt, linkAt } from "../richText";
import { MIN_CORNERS, withCornerAdded, withCorners, type CornerPoint } from "../polygon";
import { canRotate, pivotOf } from "../rotate";
import { scaled, scaledWith, scalesMore } from "../scale";
import { grown } from "../shapes";
import { textWidthOf, withTextWidth } from "../textObject";
import { drawGuides, equalGaps, guidesOf, SNAP_REACH, snapBox, snapCorner, withGridAround, type Guide, type SnapTargets } from "../snap";
import { degreesAt, onClock, rearced } from "../arc";
import { boundsOf, insideBox, insideLoop, keptInPlace, ownBox, scalingAbout, type Box } from "../transform";
import { angleOf, boardPlace, isAskew, isSideways, middleOf, normalAngle, ownPlace, turnedAgain, turnedPlace, turnedPoints, withAngle } from "../turn";
import type { BoardObject, ConnectorObject, FrameObject, ShapeObject, TextObject, TextPlace } from "../types";
import { cornerCursor, Cropping, sideCursor, type PictureDrag } from "./crop";
import { Connecting } from "./connecting";
import { dotAt, dotSource, drawPlace, drawPoints, endingAt, endingHints, type ConnectChoice, type Ending, type Side, type Source } from "./dots";
import { ERASER_REACH } from "./eraser";
import { drawGradientLine, gradientDragged, gradientEndAt, gradientLine, type GradientEnd, type GradientLine } from "./gradientLine";
import { arcHandles, type ArcEnd, connectorHandles, cornersOf, drawAngle, END_REACH, drawHighlight, drawNewCorner, endHandles, frameCorners, HANDLE_REACH, MIN_SIZE, polygonHandles, ROTATE_REACH, rotateHandle, selectedObjects, selectionBox, selectionFrame, singleArc, singleLine, singlePolygon, textSides, type Frame, type TextSide } from "./handles";
import { snapHints, type KeyHint } from "./keyHints";
import { LOCKED, NEW_CORNER, ROTATE, SELECT_LESS, SELECT_MORE, SLIDE_TEXT } from "./pointers";
import { NONE_HELD, placesFreely, type Held, type HeldKeys, type Point, type CornerTarget, type TextTarget, type Tool, type ToolContext } from "./tool";

/** With Shift an end of an arc goes in steps of so many degrees, else in whole ones. */
const ARC_STEP = 15;
/** Presses and releases closer than this many screen pixels are clicks. */
export const CLICK_DISTANCE = 3;
/** With Shift the selection is rotated in steps of so many degrees. */
const ROTATE_STEP = 15;
/** Within this many screen pixels a moved segment of an elbow lines up with a parallel one. */
const LINE_UP = 6;
/** Within this many screen pixels of the middle of its line, a dragged text goes there. */
const MIDDLE_REACH = 6;

type Drag =
  | { kind: "none" }
  /** A press that only finished an open text or note. */
  | { kind: "swallowed" }
  /** A press on an object, which picked `unit`: it, or the group it is in; a move turns it into
   * "move", a release is a click. */
  | { kind: "pressed"; start: Point; id: string; unit: ReadonlySet<string>; wasSelected: boolean }
  /** `around` in a move and a resize: `targets` with the grid that counts for frames where they are now. */
  | { kind: "move"; start: Point; originals: BoardObject[]; targets: SnapTargets; around: SnapTargets }
  /** The arrow keys move `originals`, the objects of `selected` with what its frames hold, by (dx, dy) so far. */
  | { kind: "nudge"; selected: ReadonlySet<string>; originals: BoardObject[]; dx: number; dy: number }
  /** `askew`: what is resized along its own sides, as it lies at an angle; then `start`, `corner` and `anchor` are
   * in its terms before it turns. With Alt it scales `whole` as a picture, the originals with what the frames among them
   * hold, which snaps to `apart`; `altCounts` says whether that makes a difference, once somebody asked. */
  | { kind: "resize"; askew: Askew | null; around: SnapTargets; start: Point; corner: Point; anchor: Point; originals: BoardObject[]; targets: SnapTargets; whole: BoardObject[]; apart: SnapTargets; keepRatio: boolean; shift: boolean; alt: boolean; altCounts?: boolean; last: Point }
  /** The rotate handle: `frame`, the one around the selection at the press, and all in it turn about `about`, by
   * `by` degrees so far; nothing changes until the pointer has `moved` past a click. */
  | { kind: "rotate"; start: Point; about: Point; originals: BoardObject[]; frame: Frame; by: number; moved: boolean }
  /** A side of a text's frame, which sets its width; `box` is that of the text before it turns. Nothing changes until
   * the pointer has `moved` past a click. */
  | { kind: "side"; start: Point; original: TextObject; side: TextSide; box: Box; targets: SnapTargets; moved: boolean }
  | { kind: "end"; pressed: Point; start: Point; original: BoardObject; which: 1 | 2; shift: boolean; last: Point; ending: Ending | null; moved: boolean }
  /** A press on a dot, which `connecting` follows (connect-from-dots spec). */
  | { kind: "dot"; start: Point }
  /** A segment of an elbow, moved across; nothing changes until the pointer has `moved` past a
   * click. */
  | { kind: "elbow"; start: Point; original: ConnectorObject; handle: ElbowHandle; moved: boolean }
  /** A control point of `shaped`, which is `original` or `original` with the point just added;
   * nothing changes until the pointer has `moved` past a click. */
  | { kind: "point"; start: Point; original: ConnectorObject; shaped: ConnectorObject; index: number; grab: Point; adds: boolean; moved: boolean }
  /** The corner `index` of the polygon through `points`, which is `original` or `original` with the
   * corner just added, all in its terms before it turns; nothing changes until the pointer has `moved` past a click. With
   * Alt a click `switches` the corner between sharp and smooth. */
  | { kind: "corner"; start: Point; original: ShapeObject; points: CornerPoint[]; index: number; adds: boolean; moved: boolean; switches: boolean; targets: SnapTargets }
  /** The start or the end of an arc, turned about its middle; its angles count from its own top. */
  | { kind: "arc"; start: Point; original: ShapeObject; which: ArcEnd; moved: boolean }
  /** An end of the gradient of a shape; nothing changes until the pointer has `moved` past a click. */
  | { kind: "gradient"; start: Point; original: ShapeObject; end: GradientEnd; moved: boolean }
  /** The text on a connector's line, slid along it; `at` is where its middle was (connector-text
   * spec, "Slide the text along the line"). */
  | { kind: "label"; start: Point; original: ConnectorObject; at: Point }
  | PictureDrag
  /** Ctrl or Cmd pressed on a link or a box in a text: a release within a click opens or ticks it
   * (formatted-text spec, "Opening a link" and "Ticking a box"). */
  | { kind: "target"; start: Point; target: TextTarget }
  | { kind: "box"; start: Point; end: Point; add: boolean }
  | { kind: "lasso"; points: number[]; add: boolean };

/** What a press does at a place of the board, with the keys that are held. `down` does it and
 * `hover` shows it. */
type Press =
  /** Only ends what is open: a text, or the menu at the end of a new connector. */
  | { kind: "ends" }
  | { kind: "dot"; source: Source; side: Side }
  | { kind: "handle"; drag: Drag }
  | { kind: "target"; target: TextTarget }
  /** Takes the object's `unit` into the selection, or out of it. */
  | { kind: "add" | "remove"; unit: ReadonlySet<string> }
  /** Picks the object; a drag from there is `drag`, or null when it moves the selection. */
  | { kind: "object"; target: BoardObject; unit: ReadonlySet<string>; drag: Drag | null }
  /** Only picks the arrow: its line is reshaped once it is selected. */
  | { kind: "select"; unit: ReadonlySet<string> }
  | { kind: "empty" };

/** The handle nearest to a press, of two as near the first; null when none is within reach. */
function nearestIn<T>(handles: readonly T[], distance: (h: T) => number): T | null {
  return handles.reduce<T | null>((best, h) => (distance(h) <= HANDLE_REACH && (!best || distance(h) < distance(best)) ? h : best), null);
}

export class SelectTool implements Tool {
  readonly readsKeys = true;
  private drag: Drag = { kind: "none" };
  private alt = false;
  /** The last press ticked a box, or switched a corner of a polygon: two in quick succession are two of them. */
  private ticked = false;
  private hovered: string = "default";
  /** The handle under the pointer, and where a drag of the line there would add a corner. */
  private hot: Point | null = null;
  private newCorner: Point | null = null;
  /** The text or note tool while it has a field open that a double-click opened. */
  private writing: Tool | null = null;
  /** Lines not in the selection whose stuck ends followed the drag, as they were before it. */
  private readonly followed = new Map<string, BoardObject>();
  /** Ctrl is held: the drag does not snap, and an end is drawn at its very place. */
  private freely = false;
  /** Where the pointer was last during a drag. */
  private at: Point = { x: 0, y: 0 };
  /** The frames that what is moved would go into now (frames spec). */
  private entered: FrameObject[] = [];
  /** What letting go of what is moved would change of its frame and its place in the drawing order. */
  private landing: ReadonlyMap<BoardObject, BoardObject> = new Map();
  /** What the frame being resized will hold, which is marked meanwhile. */
  private held: BoardObject[] = [];
  /** Where what is dragged lines up now (layout spec). */
  private guides: Guide[] = [];
  private readonly cropping: Cropping;
  private readonly connecting: Connecting;
  /** The last press was on a dot, so a double-click there opens nothing. */
  private onDot = false;

  /** `lasso`: every drag on empty space draws a loop (the Lasso tool). */
  constructor(
    private readonly ctx: ToolContext,
    private readonly lasso: boolean,
  ) {
    this.cropping = new Cropping(ctx);
    this.connecting = new Connecting(ctx, {
      selectOnly: (ids) => this.selectOnly(ids),
      write: (o) => this.openNew(o),
    });
  }

  get cursor(): string {
    const dragged = this.dragCursor();
    if (dragged) return dragged;
    if (this.hovered !== "default") return this.hovered;
    return this.lasso || this.alt ? "crosshair" : "default";
  }

  down(p: Point, e: PointerEvent): void {
    this.ticked = false;
    this.newCorner = null;
    const held = { shift: e.shiftKey, ctrl: e.ctrlKey || e.metaKey };
    let press = this.pressAt(p, held);
    if (this.writing && press.kind !== "dot") {
      // Ends writing, which can change the object, and does what it does then (selection spec, "What is
      // selected after writing").
      this.finish();
      press = this.pressAt(p, held);
    }
    if (press.kind === "ends") {
      // A press beside the menu leaves the connector's end loose.
      this.connecting.choose(null);
      this.drag = { kind: "swallowed" };
      return;
    }
    if (press.kind === "dot") {
      // Also ends what is being written, and goes on from there at once.
      this.pressDot(press.source.id, press.side, p);
      return;
    }
    this.onDot = false;
    // A press beside the picture ends cropping and does what it does.
    if (press.kind !== "handle" || !this.cropping.image()) this.endCrop();
    const { selection } = this.ctx;
    switch (press.kind) {
      case "handle":
        this.drag = press.drag.kind === "corner" ? { ...press.drag, switches: e.altKey && !press.drag.adds } : press.drag;
        return;
      case "target":
        this.drag = { kind: "target", start: p, target: press.target };
        return;
      case "add":
      case "remove":
        if (press.kind === "remove") for (const id of press.unit) selection.delete(id);
        else selection.pick(press.unit);
        this.ctx.selectionChanged();
        this.drag = { kind: "swallowed" };
        return;
      case "select":
        this.selectOnly(press.unit);
        this.drag = { kind: "swallowed" };
        return;
      case "object": {
        const wasSelected = selection.has(press.target.id);
        if (!wasSelected) this.selectOnly(press.unit);
        this.drag = { kind: "pressed", start: p, id: press.target.id, unit: press.unit, wasSelected };
        return;
      }
    }
    if (!e.shiftKey && selection.size) {
      selection.clear();
      this.ctx.selectionChanged();
    }
    this.drag = this.lasso || e.altKey ? { kind: "lasso", points: [p.x, p.y], add: e.shiftKey } : { kind: "box", start: p, end: p, add: e.shiftKey };
    this.ctx.previewChanged();
  }

  move(points: Point[], e: HeldKeys): void {
    this.dragTo(points, e);
    if (this.drag.kind !== "pressed") this.mark(this.handleOf(this.drag, points[points.length - 1]), null);
  }

  private dragTo(points: Point[], e: HeldKeys): void {
    const p = points[points.length - 1];
    const drag = this.drag;
    this.freely = placesFreely(e);
    this.at = p;
    switch (drag.kind) {
      case "pressed": {
        if (this.distance(drag.start, p) < CLICK_DISTANCE) return;
        // The text on a line slides, and a connector stuck at an end is reshaped, not torn off
        // (move-and-resize spec, "Reshape a stuck connector by dragging it").
        const other = this.lineDrag(drag.start, drag.id, this.ctx.selection);
        if (other) {
          this.drag = other;
          this.move(points, e);
          return;
        }
        // A frame takes what it holds along.
        const originals = this.originalsOf(withContents(this.ctx.board.objects, this.ctx.selection));
        const targets = this.targetsFor(originals);
        this.drag = { kind: "move", start: drag.start, originals, targets, around: targets };
        this.moveTo(p);
        return;
      }
      case "dot":
        if (!this.connecting.drawing() && this.distance(drag.start, p) < CLICK_DISTANCE) return;
        this.connecting.drawTo(p, e.shiftKey, this.freely);
        return;
      case "move":
        this.moveTo(p);
        return;
      case "resize":
        drag.shift = e.shiftKey;
        drag.alt = e.altKey === true;
        drag.last = p;
        this.resizeTo();
        return;
      case "rotate":
        if (!drag.moved && this.distance(drag.start, p) < CLICK_DISTANCE) return;
        drag.moved = true;
        this.rotateTo(p, e.shiftKey);
        return;
      case "end":
        drag.shift = e.shiftKey;
        drag.last = p;
        if (!drag.moved && this.distance(drag.pressed, p) < CLICK_DISTANCE) return;
        drag.moved = true;
        this.endTo();
        return;
      case "side":
        if (!drag.moved && this.distance(drag.start, p) < CLICK_DISTANCE) return;
        drag.moved = true;
        this.widenTo(drag, p);
        return;
      case "elbow": {
        if (!drag.moved && this.distance(drag.start, p) < CLICK_DISTANCE) return;
        drag.moved = true;
        const { axis, segment, place } = drag.handle;
        this.put([elbowSegmentMoved(drag.original, segment, place + p[axis] - drag.start[axis], this.outlines(drag.original), this.freely ? 0 : LINE_UP / this.ctx.view().zoom)], false);
        return;
      }
      case "point":
        if (!drag.moved && this.distance(drag.start, p) < CLICK_DISTANCE) return;
        drag.moved = true;
        this.put([withPointMoved(drag.shaped, drag.index, { x: drag.grab.x + p.x - drag.start.x, y: drag.grab.y + p.y - drag.start.y })], false);
        return;
      case "corner":
        if (!drag.moved && this.distance(drag.start, p) < CLICK_DISTANCE) return;
        drag.moved = true;
        this.cornerTo(p);
        return;
      case "arc": {
        if (!drag.moved && this.distance(drag.start, p) < CLICK_DISTANCE) return;
        drag.moved = true;
        const step = e.shiftKey ? ARC_STEP : 1;
        this.put([rearced(drag.original, { [drag.which]: onClock(Math.round(degreesAt(drag.original, ownPlace(p, drag.original)) / step) * step) })]);
        return;
      }
      case "gradient": {
        if (!drag.moved && this.distance(drag.start, p) < CLICK_DISTANCE) return;
        drag.moved = true;
        const { zoom } = this.ctx.view();
        const dragged = gradientDragged(drag.original, drag.end, p, e.shiftKey, this.freely ? 0 : SNAP_REACH / zoom, zoom);
        if (!dragged) return;
        this.guides = dragged.guides;
        this.put([dragged.shape], false);
        return;
      }
      case "label":
        this.put([withTextAt(drag.original, { x: drag.at.x + p.x - drag.start.x, y: drag.at.y + p.y - drag.start.y }, this.freely ? 0 : MIDDLE_REACH / this.ctx.view().zoom)], false);
        return;
      case "picture":
        this.put([this.cropping.dragged(drag, p)], false);
        return;
      case "box":
        drag.end = p;
        this.ctx.previewChanged();
        return;
      case "target":
        return;
      case "lasso":
        for (const q of points) drag.points.push(q.x, q.y);
        this.ctx.previewChanged();
        return;
    }
  }

  up(p: Point, e: PointerEvent): void {
    this.move([p], e);
    const drag = this.drag;
    this.drag = { kind: "none" };
    this.guides = [];
    this.entered = [];
    this.landing = new Map();
    this.held = [];
    const { selection } = this.ctx;
    switch (drag.kind) {
      case "pressed":
        // A click on a selected object makes it, or its group, the only selected one.
        if (drag.wasSelected && selection.size > drag.unit.size) this.selectOnly(drag.unit);
        return;
      case "dot":
        this.connecting.release(p);
        return;
      case "move":
      case "resize":
      case "rotate":
        // Cropping is one change, made when it ends.
        if (this.cropping.id === null) this.recordChanges(drag.kind === "resize" ? drag.whole : drag.originals);
        else this.ctx.previewChanged();
        return;
      case "picture":
        this.ctx.previewChanged();
        return;
      case "target":
        if (this.distance(drag.start, p) >= CLICK_DISTANCE) return;
        if (drag.target.kind === "link") this.ctx.openLink(drag.target.href);
        else {
          this.ticked = true;
          this.ctx.tick(drag.target.id, drag.target.line, drag.target.place);
        }
        return;
      case "elbow":
        if (drag.moved) this.finishElbow(drag.original);
        this.recordChanges([drag.original]);
        return;
      case "corner":
        if (drag.switches && !drag.moved) {
          this.ticked = true;
          this.putPolygon(drag.original, drag.points.map(({ x, y, smooth }, i) => ({ x, y, ...((i === drag.index) !== !!smooth && { smooth: true as const }) })));
        }
        this.recordChanges([drag.original]);
        return;
      case "end":
      case "point":
      case "arc":
      case "gradient":
      case "label":
      case "side":
        this.recordChanges([drag.original]);
        return;
      case "box":
      case "lasso": {
        const box = drag.kind === "box" ? boxBetween(drag.start, drag.end) : null;
        const objects = this.ctx.board.objects;
        const groups = new Groups(objects);
        // A click where only a locked object is picks that, so that it can be unlocked.
        if (drag.kind === "box" && !drag.add && this.distance(drag.start, drag.end) < CLICK_DISTANCE) {
          const locked = this.objectAt(p, (o) => groups.locked(o.id), true);
          if (locked) {
            this.selectOnly(groups.unit(locked.id));
            this.ctx.previewChanged();
            return;
          }
        }
        const inside = new Set<string>();
        for (const o of objects) {
          if (this.ctx.editing.has(o.id) || groups.locked(o.id)) continue;
          if (box ? insideBox(o, box, this.ctx.measure) : drag.kind === "lasso" && insideLoop(o, drag.points, this.ctx.measure)) inside.add(o.id);
        }
        // Not what frames hide wholly (frames spec, "Behind a frame").
        const hidden = hiddenByFrames(objects, inside, this.ctx.measure, this.ctx.view().zoom);
        // A group is picked when all of it is inside and some of it is seen.
        const context = groups.context(selection);
        for (const id of inside) {
          const unit = [...groups.unit(id, context)];
          if (unit.every((x) => inside.has(x)) && unit.some((x) => !hidden.has(x))) selection.add(id);
        }
        this.ctx.selectionChanged();
        this.ctx.previewChanged();
        if (this.lasso && inside.size > hidden.size) this.ctx.used(null);
        return;
      }
    }
  }

  cancel(): void {
    const drag = this.drag;
    this.drag = { kind: "none" };
    this.guides = [];
    this.entered = [];
    this.landing = new Map();
    this.held = [];
    if (drag.kind === "dot") this.connecting.cancel();
    else if (drag.kind === "resize") this.restore(drag.whole);
    else if (drag.kind === "move" || drag.kind === "rotate") this.restore(drag.originals);
    else if (drag.kind === "end" || drag.kind === "elbow" || drag.kind === "point" || drag.kind === "corner" || drag.kind === "arc" || drag.kind === "gradient" || drag.kind === "label" || drag.kind === "side" || drag.kind === "picture") this.restore([drag.original]);
    this.ctx.previewChanged();
  }

  givesUp(): boolean {
    return this.drag.kind !== "swallowed" && this.drag.kind !== "target";
  }

  preview(c: CanvasRenderingContext2D): void {
    const drag = this.drag;
    const px = 1 / this.ctx.view().zoom;
    this.cropping.draw(c, this.hot);
    if (this.newCorner) drawNewCorner(c, this.newCorner, this.ctx.view().zoom);
    this.connecting.draw(c, this.dotted());
    const gradient = this.gradient();
    if (gradient) drawGradientLine(c, gradient, this.hot, this.ctx.view().zoom);
    if (drag.kind === "end" && drag.ending) {
      if (drag.ending.target) drawHighlight(c, drag.ending.target, this.ctx.measure, this.ctx.view().zoom);
      drawPoints(c, drag.ending, this.ctx.measure, this.ctx.view().zoom);
      drawPlace(c, drag.ending, drag.ending.exact, this.ctx.view().zoom);
    }
    for (const o of [...this.entered, ...this.held]) drawHighlight(c, o, this.ctx.measure, this.ctx.view().zoom);
    drawGuides(c, this.guides, this.ctx.view().zoom);
    if (drag.kind === "rotate" && drag.moved) {
      // Of one object the angle it has, of several how far they were turned.
      const [only, ...others] = drag.originals;
      const angle = others.length ? drag.by : normalAngle(angleOf(only) + drag.by);
      drawAngle(c, rotateHandle(this.turningFrame()!, this.ctx.view().zoom), angle, this.ctx.view().zoom);
    }
    if (drag.kind !== "box" && drag.kind !== "lasso") return;
    c.save();
    c.strokeStyle = "#1971c2";
    c.lineWidth = px;
    c.setLineDash([4 * px, 3 * px]);
    if (drag.kind === "box") {
      const box = boxBetween(drag.start, drag.end);
      c.fillStyle = "rgba(25, 113, 194, 0.06)";
      c.fillRect(box.x, box.y, box.w, box.h);
      c.strokeRect(box.x, box.y, box.w, box.h);
    } else {
      c.beginPath();
      c.moveTo(drag.points[0], drag.points[1]);
      for (let i = 2; i + 1 < drag.points.length; i += 2) c.lineTo(drag.points[i], drag.points[i + 1]);
      c.stroke();
    }
    c.restore();
  }

  previewObjects(): BoardObject[] {
    const line = this.connecting.line();
    return line ? [line] : [];
  }

  turningFrame(): Frame | null {
    const { drag } = this;
    return drag.kind === "rotate" ? { ...drag.frame, angle: drag.frame.angle + drag.by } : null;
  }

  landed(o: BoardObject): BoardObject {
    return this.landing.get(o) ?? o;
  }

  busy(): boolean {
    // Cropping holds its changes until it ends, as a drag does.
    return this.drag.kind !== "none" || this.cropping.id !== null;
  }

  begun(): boolean {
    return this.connecting.waitingAt() !== null;
  }

  hints(): KeyHint[] {
    return [...this.cropping.hints(), ...this.dragHints()];
  }

  /** The keys that dragTo reads. Without a default, so that a new kind of drag has to say which it has. */
  private dragHints(): KeyHint[] {
    const { drag, at } = this;
    switch (drag.kind) {
      case "none":
      case "swallowed":
      case "pressed":
      case "target":
      case "point":
      case "picture":
      // Shift and Alt count at the press.
      case "box":
      case "lasso":
        return [];
      case "move":
        return snapHints(drag.around, at);
      case "nudge":
        return [{ keys: ["shift"], does: "steps of 10" }];
      case "resize":
        return [...(drag.keepRatio ? [] : [{ keys: ["shift"], does: "keep the proportions" } satisfies KeyHint]), ...(this.altCounts(drag) ? [{ keys: ["alt"], does: "scale as a picture" } satisfies KeyHint] : []), ...(drag.askew ? [] : snapHints(drag.around, at))];
      case "rotate":
        return [{ keys: ["shift"], does: `steps of ${ROTATE_STEP}°` }];
      case "side":
      case "corner":
        if (drag.kind === "side" && isAskew(angleOf(drag.original))) return [];
        return drag.moved ? snapHints(drag.targets, at) : [];
      case "arc":
        return [{ keys: ["shift"], does: "steps of 15°" }];
      case "gradient": {
        const { original, end } = drag;
        const steps: KeyHint[] = original.gradient?.kind === "radial" && end === "from" ? [] : [{ keys: ["shift"], does: "steps of 15°" }];
        return [...steps, { keys: ["ctrl"], does: "snap to nothing" }];
      }
      case "end":
        return drag.moved ? endingHints(this.ctx, at, () => this.ctx.snapTargets(new Set())) : [];
      case "dot":
        return this.connecting.hints();
      case "elbow":
        return drag.moved && elbowSegmentLinesUp(drag.original, drag.handle, this.outlines(drag.original)) ? [{ keys: ["ctrl"], does: "snap to nothing" }] : [];
      case "label":
        return [{ keys: ["ctrl"], does: "do not stop at the middle" }];
    }
  }

  /** Whether Alt changes what `drag` leaves. */
  private altCounts(drag: Extract<Drag, { kind: "resize" }>): boolean {
    const { originals, whole, keepRatio } = drag;
    const windowed = (o: BoardObject) => originals.length === 1 && o.type === "image" && o.fit === "crop";
    return (drag.altCounts ??= !keepRatio || whole.length > originals.length || originals.some((o) => windowed(o) || scalesMore(o)));
  }

  altChanged(alt: boolean): void {
    this.alt = alt;
  }

  hover(p: Point, held: Held = NONE_HELD): void {
    const press = this.pressAt(p, held);
    // The tooltip says what Ctrl+click does, so it shows without Ctrl.
    this.ctx.targetHovered(press.kind === "ends" || press.kind === "handle" ? this.cornerOf(press) : this.targetIn(p));
    this.connecting.hover(press.kind === "dot" ? press.source : null, p);
    this.hovered = this.cursorOf(press, p);
    const drag = press.kind === "handle" || press.kind === "object" ? press.drag : null;
    const newCorner = press.kind === "object" && drag?.kind === "point" ? nearestOnLine(drag.original, p).at : null;
    this.mark(drag && this.handleOf(drag, p), newCorner);
  }

  /** The corner of a polygon whose handle a press takes, for its tooltip. */
  private cornerOf(press: Press): CornerTarget | null {
    if (press.kind !== "handle" || press.drag.kind !== "corner" || press.drag.adds) return null;
    const { points, index, original } = press.drag;
    const { x, y } = boardPlace(points[index], original);
    const r = HANDLE_REACH / this.ctx.view().zoom;
    return { kind: "corner", smooth: !!points[index].smooth, removable: points.length > MIN_CORNERS, box: { x: x - r, y: y - r, w: 2 * r, h: 2 * r } };
  }

  leave(): void {
    this.connecting.hover(null, null);
    this.mark(null, null);
  }

  hotHandle(): Point | null {
    return this.hot;
  }

  /** Shows the handle at `hot` larger, and a faint circle at `newCorner`. */
  private mark(hot: Point | null, newCorner: Point | null): void {
    const same = (a: Point | null, b: Point | null) => a?.x === b?.x && a?.y === b?.y;
    if (same(hot, this.hot) && same(newCorner, this.newCorner)) return;
    this.hot = hot;
    this.newCorner = newCorner;
    this.ctx.previewChanged();
  }

  /** What a press at `p` does. Changes nothing. */
  private pressAt(p: Point, held: Held): Press {
    // The field may have been closed by the field itself (Escape).
    if (this.writing && this.ctx.editing.size === 0) this.writing = null;
    if (this.connecting.waitingAt()) return { kind: "ends" };
    const source = held.shift ? null : this.dotted();
    const dot = source && dotAt(source, p, this.ctx.view().zoom);
    if (this.writing && source && dot) return { kind: "dot", source, side: dot.side };
    if (this.cropping.id !== null) {
      const drag = this.cropping.image() && (this.handleAt(p, held.shift) ?? this.cropping.grab(p));
      if (drag) return { kind: "handle", drag };
    }
    const inText = held.ctrl && !held.shift ? this.targetIn(p) : null;
    if (inText) return { kind: "target", target: inText };
    const handle = this.handleAt(p, held.shift);
    // A curve can bring the handle on it close to a dot; the nearer one is taken.
    const nearerDot = dot && handle?.kind === "corner" && this.distance(p, dot) < this.distance(p, this.handleOf(handle, p) ?? dot);
    if (handle && !nearerDot) return { kind: "handle", drag: handle };
    if (source && dot) return { kind: "dot", source, side: dot.side };
    const target = this.objectAt(p);
    const { selection } = this.ctx;
    if (!target || (this.lasso && !selection.has(target.id))) return { kind: "empty" };
    const unit = this.unitOf(target);
    const selected = selection.has(target.id);
    if (held.shift) return { kind: selected ? "remove" : "add", unit };
    const drag = this.lineDrag(p, target.id, selected ? selection : unit);
    return drag && drag.kind !== "label" && !selected ? { kind: "select", unit } : { kind: "object", target, unit, drag };
  }

  private cursorOf(press: Press, p: Point): string {
    switch (press.kind) {
      case "ends":
        return "default";
      case "target":
        return press.target.kind === "link" && press.target.to === null ? "default" : "pointer";
      case "dot":
      case "select":
        return "pointer";
      case "handle":
        return this.cursorOfDrag(press.drag, false);
      case "add":
        return SELECT_MORE;
      case "remove":
        return SELECT_LESS;
      case "object":
        return press.drag ? this.cursorOfDrag(press.drag, false) : "move";
      case "empty": {
        const groups = new Groups(this.ctx.board.objects);
        return !this.lasso && this.objectAt(p, (o) => groups.locked(o.id), true) ? LOCKED : "default";
      }
    }
  }

  /** The pointer for `drag`, before it or while it is `going`. */
  private cursorOfDrag(drag: Drag, going: boolean): string {
    switch (drag.kind) {
      case "move":
        return "move";
      case "resize":
        return cornerCursor(drag.corner, drag.anchor, drag.askew?.angle);
      case "rotate":
        return ROTATE;
      case "side":
        return sideCursor(angleOf(drag.original));
      case "picture":
        return drag.corner ? cornerCursor(drag.corner, drag.anchor, angleOf(drag.original)) : going ? "grabbing" : "grab";
      case "end":
        return "crosshair";
      case "elbow":
        return drag.handle.axis === "x" ? "ew-resize" : "ns-resize";
      case "point":
      case "corner":
        return going ? "grabbing" : drag.adds ? NEW_CORNER : "grab";
      case "arc":
      case "gradient":
        return going ? "grabbing" : "grab";
      case "label":
        return SLIDE_TEXT;
      default:
        return "default";
    }
  }

  /** The pointer while a drag goes on, or null when the one from before it stays. */
  private dragCursor(): string | null {
    const { drag } = this;
    if (drag.kind === "dot") return this.connecting.drawing() ? "crosshair" : "pointer";
    if (drag.kind === "none" || drag.kind === "swallowed" || drag.kind === "pressed" || drag.kind === "nudge" || drag.kind === "target" || drag.kind === "box" || drag.kind === "lasso") return null;
    return this.cursorOfDrag(drag, true);
  }

  /** Where the handle that `drag` holds is now, with the pointer at `p`; null when it has none. */
  private handleOf(drag: Drag, p: Point): Point | null {
    const { board, selection, measure } = this.ctx;
    const zoom = this.ctx.view().zoom;
    const nearest = (points: Point[]) => points.reduce<Point | null>((best, q) => (!best || this.distance(p, q) < this.distance(p, best) ? q : best), null);
    if (drag.kind === "resize") {
      const frame = selectionFrame(board.objects, selection, measure, zoom);
      return frame && nearest(frameCorners(frame));
    }
    if (drag.kind === "rotate") return rotateHandle(this.turningFrame() ?? drag.frame, zoom);
    if (drag.kind === "side") return textSides(board.objects, selection, measure, zoom)?.sides[drag.side] ?? null;
    if (drag.kind === "picture") return drag.corner && nearest(this.cropping.corners());
    if (drag.kind === "corner") {
      const polygon = singlePolygon(board.objects, selection);
      if (!polygon) return null;
      const { corners, sides } = polygonHandles(polygon, zoom);
      const onBoard = (at: Point) => boardPlace(at, polygon);
      const corner = corners[drag.index];
      return drag.adds && polygon === drag.original ? nearest(sides.map(onBoard)) : corner ? onBoard(corner) : null;
    }
    if (drag.kind === "arc") {
      const arc = singleArc(board.objects, selection);
      return (arc && arcHandles(arc, zoom).find((h) => h.which === drag.which)) ?? null;
    }
    if (drag.kind === "gradient") return this.gradient()?.shown[drag.end] ?? null;
    const line = singleLine(board.objects, selection);
    if (!line) return null;
    if (drag.kind === "end") return endHandles(line, board.objects, measure, zoom)[drag.which - 1];
    const handles = connectorHandles(line, board.objects, measure, zoom);
    if (drag.kind === "elbow") return nearest(handles.elbow.filter((h) => h.axis === drag.handle.axis && (this.drag.kind === "elbow" || h.segment === drag.handle.segment)).map((h) => h.shown));
    if (drag.kind !== "point") return null;
    // Before the drag, a new corner is still the circle between two others.
    return nearest([...handles.points, ...(line === drag.original ? handles.segments : [])].map((h) => h.shown).filter((q) => this.distance(p, q) <= 2 * HANDLE_REACH));
  }

  doubleClick(p: Point): void {
    // Two quick ticks are two ticks and do not open the object, and what a click on a dot added is
    // open already.
    if (this.ticked || this.onDot) return;
    // A double-click on a control point removes it (move-and-resize spec), but its handle is never
    // under a text (handles.ts).
    if (this.removePointAt(p) || this.removeCornerAt(p) || this.removeWidthAt(p)) return;
    // A text of a connector on top opens, also over a note or a shape (connector-text spec).
    const top = this.objectAt(p);
    const onText = top?.type === "connector" && labelAt(top, p, this.ctx.measure) ? top : null;
    // A text, note, diagram or shape under a line, such as one with a connector's end on it,
    // still opens; a shape also inside its outline when it has no fill (selection spec).
    const target =
      onText ??
      this.objectAt(p, (o) => definitionOf(o).opens) ??
      this.objectAt(p, (o) => o.type === "connector") ??
      this.shapeAround(p) ??
      this.objectAt(p);
    if (!target) return;
    // In a group, a double-click goes one group further in; what is alone there opens.
    const unit = this.unitOf(target);
    if (unit.size > 1) {
      this.selectOnly(new Groups(this.ctx.board.objects).unit(target.id, unit));
      return;
    }
    if (target.type === "shape") {
      this.writeShape(target.id);
      return;
    }
    if (target.type === "connector") {
      this.writeText(target.id, placeToWrite(target, p, this.ctx.measure, this.ctx.view().zoom));
      return;
    }
    if (target.type === "image") {
      this.crop(target.id);
      return;
    }
    if (target.type === "mermaid") {
      // Its editor opens, with the diagram selected (selection spec).
      this.selectOnly(unit);
      this.ctx.openDiagramEditor(target.id, p);
      return;
    }
    this.writeText(target.id);
  }

  /** Opens the shape, note, text or frame's name `id` for writing, with nothing selected, as a double-click
   * on it does (selection spec, "Double-click to write" and "Enter to write"); of a connector the
   * text at `place`. */
  writeText(id: string, place: TextPlace = "text"): void {
    const target = this.ctx.board.objects.find((o) => o.id === id);
    if (target?.type === "shape") {
      this.writeShape(id);
      return;
    }
    if (target?.type === "connector") {
      this.finish();
      this.ctx.selection.clear();
      this.ctx.selectionChanged();
      this.writing = this.ctx.openConnectorText(id, place);
      return;
    }
    if (target?.type !== "text" && target?.type !== "note" && target?.type !== "frame") return;
    // Its name is not on the board to write in (frames spec, "Name a frame").
    if (target.type === "frame" && untitledFrames(this.ctx.board.objects).has(id)) return;
    this.finish();
    if (target.type === "frame") {
      this.writing = this.ctx.openFrameName(id);
      return;
    }
    this.ctx.selection.clear();
    this.ctx.selectionChanged();
    this.writing = this.ctx.openForWriting(target.type, id);
  }

  /** Opens the text of the shape `id` for writing, with nothing selected (shape-text spec,
   * "Write in a shape"). */
  private writeShape(id: string): void {
    this.finish();
    this.ctx.selection.clear();
    this.ctx.selectionChanged();
    this.writing = this.ctx.openShapeText(id);
  }

  /** Selects what a click at `p` does, a locked object included; nothing on the empty board. */
  pick(p: Point): void {
    const target = this.objectAt(p) ?? this.objectAt(p, undefined, true);
    this.selectOnly(target ? this.unitOf(target) : new Set());
  }

  viewChanged(): void {
    this.writing?.viewChanged?.();
  }

  /** Opens cropping of the image `id`, with only it selected: its picture shows whole, and is
   * moved and scaled inside the box until cropping ends (images spec, "Cropping"). It starts
   * from what the image showed. */
  crop(id: string): void {
    this.endCrop();
    this.finish();
    const o = this.ctx.board.objects.find((x) => x.id === id);
    if (o?.type !== "image" || new Groups(this.ctx.board.objects).locked(id)) return;
    const started = this.cropping.start(o);
    if (started !== o) this.put([started], false);
    this.selectOnly(new Set([id]));
    this.ctx.previewChanged();
  }

  /** The id of the image being cropped, or null. */
  croppingId(): string | null {
    return this.cropping.id;
  }

  /** While cropping: the whole picture inside the box, centred, as Fit shows it. */
  resetCrop(): void {
    const whole = this.cropping.whole();
    if (whole) this.put([whole], false);
  }

  /** Ends cropping as one change, or with none when nothing was moved; false when nothing was
   * being cropped. */
  endCrop(): boolean {
    const ended = this.cropping.end();
    if (!ended) return false;
    if (ended.untouched && this.followed.size === 0) this.put([ended.original], false);
    this.recordChanges([ended.original]);
    this.ctx.selectionChanged();
    return true;
  }

  /** Where a connector drawn from a dot waits for what comes at its end, or null. */
  connectingAt(): Point | null {
    return this.connecting.waitingAt();
  }

  /** Puts `choice` at the end of the connector that waits; null leaves it loose. */
  connect(choice: ConnectChoice | null): void {
    this.connecting.choose(choice);
  }

  finish(): void {
    this.endNudge();
    this.connecting.choose(null);
    this.endCrop();
    const writing = this.writing;
    this.writing = null;
    writing?.finish?.();
  }

  // --- the dots (connect-from-dots spec) ----------------------------------------------

  /** The shape or note whose dots show now: the one being written in, or the selected one. */
  private dotted(): Source | null {
    const { board, selection, editing } = this.ctx;
    if (this.connecting.waitingAt() || this.cropping.id !== null) return null;
    if (this.drag.kind !== "none" && this.drag.kind !== "pressed") return null;
    if (editing.size && !this.writing) return null;
    return dotSource(board.objects, editing.size ? editing : selection, this.ctx.view().zoom);
  }

  /** The line of the selected shape's gradient, while nothing else is going on. */
  private gradient(): GradientLine | null {
    const { board, selection, editing, measure } = this.ctx;
    const { kind } = this.drag;
    if ((kind !== "none" && kind !== "pressed" && kind !== "gradient") || editing.size) return null;
    return gradientLine(board.objects, selection, measure, this.ctx.view().zoom);
  }

  /** Takes a press at `p` on the dot at `side` of the object `id`, which becomes the only selected
   * one. An open text is closed first, which can change the object. */
  private pressDot(id: string, side: Side, p: Point): void {
    this.finish();
    const source = this.ctx.board.objects.find((o) => o.id === id);
    if (source?.type !== "shape" && source?.type !== "note") return;
    this.selectOnly(new Set([id]));
    this.onDot = true;
    this.drag = { kind: "dot", start: p };
    this.connecting.press(source, side);
  }

  /** Opens `o`, just added and selected, for writing. */
  private openNew(o: BoardObject): void {
    if (o.type === "shape") this.writing = this.ctx.openShapeText(o.id);
    else if (o.type === "note" || o.type === "text") this.writing = this.ctx.openForWriting(o.type, o.id);
  }

  // --- helpers ------------------------------------------------------------------------

  private distance(a: Point, b: Point): number {
    return Math.hypot(a.x - b.x, a.y - b.y) * this.ctx.view().zoom;
  }

  /** What a click on `o` picks: the object, or the group it is in as seen from the selection
   * (arranging spec, "A group is picked as one"). */
  private unitOf(o: BoardObject): ReadonlySet<string> {
    const groups = new Groups(this.ctx.board.objects);
    return groups.unit(o.id, groups.context(this.ctx.selection));
  }

  private selectOnly(ids: ReadonlySet<string>): void {
    const { selection } = this.ctx;
    selection.clear();
    selection.pick(ids);
    this.ctx.selectionChanged();
  }

  /** The topmost object under `p` that `wanted` accepts, the one being written in included, hit as by the eraser, a frame also at its
   * title; a locked one only
   * with `locked`. One that `also` accepts counts as hit too. */
  private objectAt(p: Point, wanted: (o: BoardObject) => boolean = () => true, locked = false, also: (o: BoardObject) => boolean = () => false): BoardObject | null {
    const all = this.ctx.board.objects;
    const { zoom } = this.ctx.view();
    const onTab = tabsOf(all, this.ctx.measure, zoom);
    const objects = uncovered(all, p.x, p.y, onTab);
    const groups = new Groups(all);
    const reach = ERASER_REACH / zoom;
    const onIt = (o: BoardObject) => hits(o, p.x, p.y, reach, this.ctx.measure) || (isFrame(o) && onTab(o, p.x, p.y));
    for (let i = objects.length - 1; i >= 0; i--) {
      const o = objects[i];
      if (wanted(o) && (locked || !groups.locked(o.id)) && (this.writing || !this.ctx.editing.has(o.id)) && (onIt(o) || also(o))) return o;
    }
    return null;
  }

  /** The address of the link under `p` in the topmost object there, unless it leads nowhere. */
  linkAt(p: Point): string | null {
    const target = this.targetIn(p);
    return target?.kind === "link" && target.to !== null ? target.href : null;
  }

  /** The link or the box of a checklist under `p` in the topmost object there. Links count in
   * locked objects too, boxes do not. */
  private targetIn(p: Point): TextTarget | null {
    const { measure } = this.ctx;
    const inText = (o: BoardObject): TextTarget | null => {
      const own = { ...ownBox(o, measure), angle: angleOf(o) };
      const at = ownPlace(p, own);
      const shown = <T extends { box: Box }>(found: T): T => (own.angle ? { ...found, box: boxOf(turnedPoints(corners(found.box), middleOf(own), own.angle)) } : found);
      for (const formatted of definitionOf(o).formatted?.(o, measure) ?? []) {
        const link = linkAt(formatted, at.x, at.y);
        if (link) {
          const to = link.href.startsWith("#") && targetOf(this.ctx.board.objects, link.href);
          return { kind: "link", ...shown(link), ...(to !== false && { to: to && nameOf(to) }) };
        }
        const check = checkAt(formatted, at.x, at.y);
        if (check) return { kind: "check", id: o.id, place: formatted.place ?? "text", ...shown(check) };
      }
      return null;
    };
    // A shape without fill is not hit inside, but a link or a box in it is.
    const object = this.objectAt(p, () => true, true, (o) => inText(o) !== null);
    const target = object && inText(object);
    if (target?.kind === "check" && new Groups(this.ctx.board.objects).locked(target.id)) return null;
    return target;
  }

  /** The topmost shape that is not locked whose outline `p` is inside. */
  private shapeAround(p: Point): BoardObject | null {
    const all = this.ctx.board.objects;
    const groups = new Groups(all);
    const objects = uncovered(all, p.x, p.y, tabsOf(all, this.ctx.measure, this.ctx.view().zoom));
    for (let i = objects.length - 1; i >= 0; i--) {
      const o = objects[i];
      if (o.type === "shape" && !groups.locked(o.id) && !this.ctx.editing.has(o.id) && insideShape(o, p.x, p.y)) return o;
    }
    return null;
  }

  /** A drag on a handle of the selection, if `p` is on one. */
  private handleAt(p: Point, shift: boolean): Drag | null {
    const { board, selection, measure } = this.ctx;
    const zoom = this.ctx.view().zoom;
    const line = singleLine(board.objects, selection);
    if (line) {
      const handles = connectorHandles(line, board.objects, measure, zoom);
      const seen = endHandles(line, board.objects, measure, zoom);
      // The nearest in reach is taken, of two as near the first of these.
      let least = Infinity;
      let taken: (() => Drag) | null = null;
      const offer = (at: Point, reach: number, drag: () => Drag) => {
        const distance = this.distance(p, at);
        if (distance <= reach && distance < least) [least, taken] = [distance, drag];
      };
      for (const which of [2, 1] as const) {
        const end = which === 1 ? { x: line.x1, y: line.y1 } : { x: line.x2, y: line.y2 };
        const at = seen[which - 1];
        // From where the line is seen to end, the end itself comes to the pointer.
        const start = { x: p.x + end.x - at.x, y: p.y + end.y - at.y };
        offer(at, END_REACH, () => ({ kind: "end", pressed: p, start, original: line, which, shift, last: p, ending: null, moved: false }));
      }
      handles.points.forEach(({ x, y, shown }, index) =>
        offer(shown, HANDLE_REACH, () => ({ kind: "point", start: p, original: line, shaped: line, index, grab: { x, y }, adds: false, moved: false })),
      );
      for (const segment of handles.segments) {
        offer(segment.shown, HANDLE_REACH, () => {
          // The point is added only once the handle is dragged.
          const added = withPointAdded(line, segment.segment, 0.5, segment);
          return { kind: "point", start: p, original: line, shaped: added.connector, index: added.index, grab: { x: segment.x, y: segment.y }, adds: true, moved: false };
        });
      }
      for (const handle of handles.elbow) offer(handle.shown, HANDLE_REACH, () => ({ kind: "elbow", start: p, original: line, handle, moved: false }));
      return (taken as (() => Drag) | null)?.() ?? null;
    }
    const groups = new Groups(board.objects);
    const box = selectionBox(board.objects, selection, measure);
    const frame = box && selectionFrame(board.objects, selection, measure, zoom);
    if (!box || !frame || [...selection].some((id) => groups.locked(id))) return null;
    // The handles sit on the frame; the scaling goes by the objects' own corners, so the
    // corner of the objects follows the pointer.
    const polygon = singlePolygon(board.objects, selection);
    const corner = polygon && this.cornerDrag(p, polygon);
    const turnsBy = canRotate(board.objects, selection) ? this.distance(p, rotateHandle(frame, zoom)) : Infinity;
    // A curve can bring the handle on it close to the others; the nearest is taken.
    const others = Math.min(turnsBy, ...frameCorners(frame).map((h) => this.distance(p, h)));
    if (corner && this.distance(p, this.handleOf(corner, p) ?? p) <= others) return corner;
    const arc = singleArc(board.objects, selection);
    // The one drawn on top first.
    const end = arc && nearestIn(arcHandles(arc, zoom).reverse(), (h) => this.distance(p, h));
    if (arc && end) return { kind: "arc", start: p, original: arc, which: end.which, moved: false };
    if (turnsBy <= ROTATE_REACH) {
      const originals = this.originalsOf(selection);
      return { kind: "rotate", start: p, about: pivotOf(originals, measure), originals, frame, by: 0, moved: false };
    }
    const handles = frameCorners(frame);
    const corners = cornersOf(box);
    // The handles of something tiny reach over all of it: a press nearer to its middle moves it.
    const toMiddle = this.distance(p, { x: box.x + box.w / 2, y: box.y + box.h / 2 });
    for (let i = 0; i < 4; i++) {
      if (this.distance(p, handles[i]) > Math.min(HANDLE_REACH, toMiddle)) continue;
      const originals = this.originalsOf(selection);
      const targets = this.targetsFor(originals);
      const whole = scaledWith(board.objects, selection);
      return {
        kind: "resize",
        askew: askewAlone(originals, measure),
        around: targets,
        start: p,
        corner: corners[i],
        anchor: corners[(i + 2) % 4],
        originals,
        targets,
        whole,
        apart: whole.length > originals.length ? this.targetsFor(whole) : targets,
        // Texts, diagrams and what keeps its proportions keep the selection's (move-and-resize spec).
        keepRatio: keepsProportions(originals),
        shift,
        alt: false,
        last: p,
      };
    }
    if (corner) return corner;
    // Last, so that it is in the way of no other handle.
    const gradient = this.gradient();
    const gradientEnd = gradient && gradientEndAt(gradient, p, zoom);
    if (gradient && gradientEnd) return { kind: "gradient", start: p, original: gradient.shape, end: gradientEnd, moved: false };
    const side = this.sideAt(p);
    return side && { kind: "side", start: p, original: side.text, side: side.side, box: ownBox(side.text, measure), targets: this.targetsFor([side.text]), moved: false };
  }

  /** The side of the selected text's frame that `p` is on, if any: its whole line can be taken. The
   * corners go first. */
  private sideAt(p: Point): { text: TextObject; side: TextSide } | null {
    const { board, selection, measure } = this.ctx;
    const zoom = this.ctx.view().zoom;
    const found = textSides(board.objects, selection, measure, zoom);
    if (!found) return null;
    const { text, frame } = found;
    const at = ownPlace(p, frame);
    const middle = middleOf(frame);
    // On a very narrow text a press nearer to its middle moves it, as at the corners.
    const on = (x: number) => Math.abs(at.x - x) <= Math.min(HANDLE_REACH / zoom, Math.abs(at.x - middle.x)) && Math.abs(at.y - middle.y) <= frame.h / 2;
    const side = on(frame.x + frame.w) ? "right" : on(frame.x) ? "left" : null;
    return side && { text, side };
  }

  /** The drag of the connector `id` from `start` that does not move it as a whole: its text slides or
   * it is reshaped; null for any other object, or when it moves. */
  private lineDrag(start: Point, id: string, selection: ReadonlySet<string>): Drag | null {
    const line = singleLine(this.ctx.board.objects, selection);
    return line?.id === id ? (this.labelDrag(start, line) ?? this.reshapeDrag(start, line)) : null;
  }

  /** The drag that slides the text on the line of `line` pressed at `start`. A text at an end does not
   * slide: it holds a line that sticks where it is, and moves a free one (connector-text
   * spec, "A drag on a text at an end"). Null when the drag is one of the line. */
  private labelDrag(start: Point, line: ConnectorObject): Drag | null {
    const label = labelAt(line, start, this.ctx.measure);
    if (!label) return null;
    if (label.place !== "text") return line.start || line.end ? { kind: "swallowed" } : null;
    const { x, y, w, h } = label.box;
    return { kind: "label", start, original: line, at: { x: x + w / 2, y: y + h / 2 } };
  }

  /** The drag that reshapes `line` pressed at `start`, when an end of it sticks: a new control point there, or the segment of an elbow
   * there moved across; null when the drag should move it. */
  private reshapeDrag(start: Point, line: ConnectorObject): Drag | null {
    if (!line.start && !line.end) return null;
    if (line.route === "elbow") {
      const handle = elbowSegmentAt(line, start, this.outlines(line));
      return handle ? { kind: "elbow", start, original: line, handle, moved: true } : { kind: "swallowed" };
    }
    const { segment, f } = nearestOnLine(line, start);
    const added = withPointAdded(line, segment, f, start);
    return { kind: "point", start, original: line, shaped: added.connector, index: added.index, grab: start, adds: true, moved: true };
  }

  private outlines(line: ConnectorObject) {
    return outlinesIn(line, this.ctx.board.objects, this.ctx.measure);
  }

  /** Drops the segments a drag of the elbow `original` left without a use, and leaves the elbow as
   * it was when it runs the same way as before. */
  private finishElbow(original: ConnectorObject): void {
    const now = this.ctx.board.objects.find((o) => o.id === original.id);
    if (now?.type !== "connector") return;
    const outlines = this.outlines(original);
    this.put([sameWay(now, original, outlines) ? original : elbowTidied(now, outlines)], false);
  }

  /** Removes the control point of the single selected connector at `p`, if there is one, as one
   * step. */
  private removePointAt(p: Point): boolean {
    const drag = this.handleAt(p, false);
    if (drag?.kind !== "point" || drag.adds) return false;
    this.put([withPointRemoved(drag.original, drag.index)], false);
    this.recordChanges([drag.original]);
    return true;
  }

  /** Takes the width of the selected text away when `p` is on a side of its frame, as one step; false when it
   * is on none. */
  private removeWidthAt(p: Point): boolean {
    const text = this.sideAt(p)?.text;
    if (!text) return false;
    if (text.w !== undefined) {
      this.put([keptInPlace(text, withTextWidth(text, null), this.ctx.measure)]);
      this.recordChanges([text]);
    }
    return true;
  }

  /** The drag of the corner of `polygon` at `p`, or of a new one from the middle of a side. */
  private cornerDrag(p: Point, polygon: ShapeObject): Drag | null {
    const { corners, sides } = polygonHandles(polygon, this.ctx.view().zoom);
    const q = ownPlace(p, polygon);
    const at = <T extends Point>(handles: T[]) => nearestIn(handles, (h) => this.distance(q, h));
    const targets = this.targetsFor([polygon]);
    const corner = at(corners);
    if (corner) return { kind: "corner", start: p, original: polygon, points: corners, index: corners.indexOf(corner), adds: false, moved: false, switches: false, targets };
    const side = at(sides);
    return side && { kind: "corner", start: p, original: polygon, points: withCornerAdded(corners, side.side, { x: side.x, y: side.y, ...(side.smooth && { smooth: true as const }) }), index: side.side + 1, adds: true, moved: false, switches: false, targets };
  }

  /** Puts the dragged corner where the pointer is at `p`, snapped unless Ctrl is held. */
  private cornerTo(p: Point): void {
    const drag = this.drag;
    if (drag.kind !== "corner") return;
    const { index, points, start, original, targets } = drag;
    const from = boardPlace(points[index], original);
    const at = { x: from.x + p.x - start.x, y: from.y + p.y - start.y };
    const to = this.freely ? at : snapCorner(at, targets, SNAP_REACH / this.ctx.view().zoom);
    const own = ownPlace(to, original);
    this.putPolygon(original, points.map((q, i) => (i === index ? { ...q, ...own } : q)));
    this.guides = this.freely ? [] : guidesOf({ ...to, w: 0, h: 0 }, targets);
  }

  /** Puts `original` with its corners at `points`, places before it turns, in a box that fits them. An end of a connector
   * stuck to it keeps its place on the board, or goes to the outline when it would be outside
   * (move-and-resize spec, "Connectors at a polygon"). */
  private putPolygon(original: ShapeObject, points: CornerPoint[]): void {
    const { measure, board } = this.ctx;
    const polygon = grown(turnedAgain(withCorners(original, points), middleOf(original), angleOf(original)), measure);
    const lines = board.objects.flatMap((now) => {
      const line = this.followed.get(now.id) ?? now;
      if (line.type !== "connector") return [];
      const next = keptOnOutline(line, polygon, measure);
      if (next === line) return [];
      this.followed.set(line.id, line);
      return [next];
    });
    // Also brings the ends at the centre along.
    this.put([polygon, ...lines]);
  }

  /** Removes the corner of the single selected polygon at `p`, as one step; true also where nothing
   * can be removed, so that a double-click on a corner opens no text. */
  private removeCornerAt(p: Point): boolean {
    const { board, selection } = this.ctx;
    const polygon = singlePolygon(board.objects, selection);
    const drag = polygon && this.cornerDrag(p, polygon);
    if (drag?.kind !== "corner" || drag.adds) return false;
    if (drag.points.length > MIN_CORNERS) {
      this.putPolygon(drag.original, drag.points.filter((_, i) => i !== drag.index));
      this.recordChanges([drag.original]);
    }
    return true;
  }

  private originalsOf(ids: ReadonlySet<string>): BoardObject[] {
    return this.ctx.board.objects.filter((o) => ids.has(o.id));
  }

  /** Puts objects in the place of the objects with their ids, and with `follow` moves the
   * ends stuck to them along. */
  private put(objects: BoardObject[], follow = true): void {
    const all = this.ctx.board.objects;
    const byId = new Map(objects.map((o) => [o.id, o] as [string, BoardObject]));
    if (follow) {
      for (const { before, after } of followUps(this.withPut(all, byId), new Set(byId.keys()), this.ctx.measure)) {
        if (byId.has(before.id)) continue;
        if (!this.followed.has(before.id)) this.followed.set(before.id, before);
        byId.set(after.id, after);
      }
    }
    for (let i = 0; i < all.length; i++) {
      const next = byId.get(all[i].id);
      if (next) all[i] = next;
    }
    this.ctx.sceneChanged();
    this.ctx.previewChanged();
  }

  /** Puts `originals` back as they were, before something else is made of them. */
  private putBack(originals: readonly BoardObject[]): void {
    const all = this.ctx.board.objects;
    const byId = new Map(originals.map((o) => [o.id, o] as [string, BoardObject]));
    all.forEach((o, i) => (all[i] = byId.get(o.id) ?? o));
  }

  private withPut(all: readonly BoardObject[], byId: Map<string, BoardObject>): BoardObject[] {
    return all.map((o) => byId.get(o.id) ?? o);
  }

  private restore(originals: BoardObject[]): void {
    this.put([...originals, ...this.followed.values()], false);
    this.followed.clear();
  }

  private moveTo(p: Point): void {
    const drag = this.drag;
    if (drag.kind !== "move") return;
    let [dx, dy] = [p.x - drag.start.x, p.y - drag.start.y];
    // What a frame holds goes along, but the frame's own box is what lines up.
    const picked = selectedObjects(drag.originals, this.ctx.selection);
    const box = boundsOf(picked, this.ctx.measure);
    if (box) {
      const to = { ...box, x: box.x + dx, y: box.y + dy };
      drag.around = this.aroundFrames(drag.targets, to, picked);
      if (!this.freely) {
        const by = snapBox(to, drag.around, SNAP_REACH / this.ctx.view().zoom);
        dx += by.x;
        dy += by.y;
      }
    }
    this.put(movedBy(drag.originals, this.ctx.selection, dx, dy));
    this.showGuides(picked, drag.around, true);
    this.showEntered(drag.originals);
  }

  /** Moves the selection by (dx, dy) for a press of an arrow key (move-and-resize spec, "Move with the arrow
   * keys"). The presses up to `endNudge` are one move, as a drag is, so that the frame things go into is decided
   * at its end. False when nothing can move: a locked object, or a connector alone with an end that sticks. */
  nudge(dx: number, dy: number): boolean {
    const { board, selection } = this.ctx;
    const selected = new Groups(board.objects).free(selection);
    // Someone locked or removed a part of what moved so far.
    if (this.drag.kind === "nudge" && !sameIds(this.drag.selected, selected)) this.endNudge();
    if (this.drag.kind === "none") {
      const line = singleLine(board.objects, selected);
      if (!selected.size || line?.start || line?.end) return false;
      this.drag = { kind: "nudge", selected, originals: this.originalsOf(withContents(board.objects, selected)), dx: 0, dy: 0 };
    }
    const { drag } = this;
    if (drag.kind !== "nudge") return false;
    drag.dx += dx;
    drag.dy += dy;
    this.put(movedBy(drag.originals, drag.selected, drag.dx, drag.dy));
    this.showEntered(drag.originals);
    return true;
  }

  nudging(): boolean {
    return this.drag.kind === "nudge";
  }

  /** Records what the arrow keys moved, as one step. */
  endNudge(): void {
    const { drag } = this;
    if (drag.kind !== "nudge") return;
    this.drag = { kind: "none" };
    this.entered = [];
    this.landing = new Map();
    this.recordChanges(drag.originals);
  }

  /** Shows the frames that `originals` would go into if they were let go here. */
  private showEntered(originals: readonly BoardObject[]): void {
    const objects = this.ctx.board.objects;
    this.entered = [];
    this.landing = new Map();
    if (!objects.some(isFrame)) return;
    const changes = joins(objects, this.changeOf(originals), this.ctx.measure);
    this.landing = new Map(changes.map((c) => [c.before, c.after]));
    const into = new Set(changes.flatMap((c) => (c.after.frame === c.before.frame ? [] : [c.after.frame])));
    this.entered = objects.filter(isFrame).filter((f) => into.has(f.id));
  }

  /** Shows what the frames among `originals` will hold if they are let go at this size. */
  private showHeld(originals: readonly BoardObject[]): void {
    const frames = new Set(originals.filter(isFrame).map((f) => f.id));
    this.held = frames.size ? heldAfter(this.ctx.board.objects, frames, this.changeOf(originals), this.ctx.measure) : [];
  }

  /** The change the drag has made to `originals` so far. */
  private changeOf(originals: readonly BoardObject[]): Op {
    const now = new Map(this.ctx.board.objects.map((o) => [o.id, o] as [string, BoardObject]));
    return { kind: "update", items: originals.flatMap((before) => (now.has(before.id) ? [{ before, after: now.get(before.id)! }] : [])) };
  }

  /** What `originals` snap to. Connectors alone line up only with the grid. */
  private targetsFor(originals: readonly BoardObject[]): SnapTargets {
    const targets = this.ctx.snapTargets(new Set(originals.map((o) => o.id)));
    return originals.every((o) => o.type === "connector") ? { ...targets, boxes: [] } : targets;
  }

  /** `targets` for `picked` in `box`, each scaled to `scale` times its area: with frames among them,
   * the grid around the largest one counts for all, so that nothing is pulled apart. */
  private aroundFrames(targets: SnapTargets, box: Box, picked: readonly BoardObject[], scale = 1): SnapTargets {
    const frames = picked.filter(isFrame);
    return frames.length ? withGridAround(targets, box, Math.max(...frames.map((f) => f.w * f.h)) * scale) : targets;
  }

  /** `gaps`: also the equal gaps, which only a move snaps to. */
  private showGuides(originals: readonly BoardObject[], targets: SnapTargets, gaps = false): void {
    const ids = new Set(originals.map((o) => o.id));
    const box = !this.freely && boundsOf(selectedObjects(this.ctx.board.objects, ids), this.ctx.measure);
    this.guides = box ? [...guidesOf(box, targets), ...(gaps ? equalGaps(box, targets) : [])] : [];
  }

  private resizeTo(): void {
    const drag = this.drag;
    if (drag.kind !== "resize") return;
    const { corner, anchor, askew, alt } = drag;
    // Along its own sides, so with the pointer in its terms before it turns.
    const [start, last] = askew ? [drag.start, drag.last].map((p) => turnedPlace(p, middleOf(askew.box), -askew.angle)) : [drag.start, drag.last];
    const zoom = this.ctx.view().zoom;
    const scale = (from: number, to: number, size: number) => {
      if (Math.abs(size) < 1e-9) return 1;
      // What is smaller already, as a typed size can be, does not jump to the smallest size.
      return Math.max((to - from) / size, Math.min(1, MIN_SIZE / zoom / Math.abs(size)));
    };
    let sx = scale(anchor.x, corner.x + last.x - start.x, corner.x - anchor.x);
    let sy = scale(anchor.y, corner.y + last.y - start.y, corner.y - anchor.y);
    const keepRatio = drag.keepRatio || drag.shift || alt;
    // As a picture, something flat goes by the side it has.
    const [flatX, flatY] = [corner.x - anchor.x, corner.y - anchor.y].map((size) => alt && Math.abs(size) < 1e-9);
    if (keepRatio) sx = sy = flatX ? sy : flatY ? sx : Math.max(sx, sy);
    if (askew) {
      // None of its sides runs along a line it could snap to.
      if (alt) this.put(scaled(drag.whole, boardPlace(anchor, withAngle(askew.box, askew.angle)), sx, this.ctx.measure));
      else this.put([scaledAlong(askew, scalingAbout(anchor.x, anchor.y, sx, sy), this.ctx.measure)]);
      return;
    }
    const at = { x: anchor.x + (corner.x - anchor.x) * sx, y: anchor.y + (corner.y - anchor.y) * sy };
    const within = (targets: SnapTargets) => this.aroundFrames(targets, normaliseBox(anchor.x, anchor.y, at.x - anchor.x, at.y - anchor.y), drag.originals, sx * sy);
    // For the hints it does not depend on the key.
    drag.around = within(drag.targets);
    const around = alt ? within(drag.apart) : drag.around;
    if (!this.freely) {
      const to = snapCorner(at, around, SNAP_REACH / zoom);
      const [nx, ny] = [scale(anchor.x, to.x, corner.x - anchor.x), scale(anchor.y, to.y, corner.y - anchor.y)];
      if (!keepRatio) [sx, sy] = [nx, ny];
      else {
        // Only one side can lie on a line: the one that needs the smaller change.
        const next = [...(to.x === at.x || flatX ? [] : [nx]), ...(to.y === at.y || flatY ? [] : [ny])].sort((a, b) => Math.abs(a - sx) - Math.abs(b - sx));
        if (next.length) sx = sy = next[0];
      }
    }
    if (alt) this.put(scaled(drag.whole, anchor, sx, this.ctx.measure));
    else {
      this.putBack(drag.whole);
      this.put(scaledBy(drag.originals, scalingAbout(anchor.x, anchor.y, sx, sy), this.ctx.measure));
    }
    this.showGuides(drag.originals, around);
    this.showHeld(alt ? drag.whole : drag.originals);
  }

  /** Rotates what `drag` holds so that its handle points to `p`; with `steps` to steps of ROTATE_STEP. */
  private rotateTo(p: Point, steps: boolean): void {
    const drag = this.drag;
    if (drag.kind !== "rotate") return;
    const { about, start, originals } = drag;
    // In the middle the pointer has no direction.
    if (this.distance(p, about) < 1) return;
    const to = ((Math.atan2(p.y - about.y, p.x - about.x) - Math.atan2(start.y - about.y, start.x - about.x)) * 180) / Math.PI;
    // The steps are those of the angle of a single object, and of the turn of several.
    const from = originals.length === 1 ? angleOf(originals[0]) : 0;
    const step = steps ? ROTATE_STEP : 0.1;
    const angle = normalAngle(Math.round((from + to) / step) * step);
    drag.by = normalAngle(angle - from);
    this.put(turnedBy(originals, about, drag.by, this.ctx.measure));
    this.showEntered(originals);
  }

  /** Moves the side of a text that `drag` holds to the pointer at `p`: the other side stays, and the lines
   * wrap in between (move-and-resize spec, "The sides of a text"). */
  private widenTo({ original, side, box, start, targets }: Extract<Drag, { kind: "side" }>, p: Point): void {
    const { measure } = this.ctx;
    const right = box.x + box.w;
    const own = { ...box, angle: angleOf(original) };
    const askew = isAskew(own.angle);
    const [from, to] = [ownPlace(start, own), ownPlace(p, own)];
    let x = (side === "left" ? box.x : right) + to.x - from.x;
    // It moves along a line of the board, and can snap to what lies across that, unless it is at an angle.
    if (!this.freely && !askew) ({ x } = ownPlace(snapCorner(boardPlace({ x, y: box.y + box.h / 2 }, own), targets, SNAP_REACH / this.ctx.view().zoom), own));
    const w = textWidthOf(side === "left" ? right - x : x - box.x, original.size);
    this.put([keptInPlace(original, { ...original, x: side === "left" ? right - w : original.x, w }, measure)]);
    this.guides = [];
    if (askew) return;
    this.showGuides([original], targets);
    // Only the side was lined up, so what the lines happen to share the other way does not show.
    const axis = isSideways(own.angle) ? "y" : "x";
    this.guides = this.guides.filter((g) => g.axis === axis);
  }

  private endTo(): void {
    const drag = this.drag;
    if (drag.kind !== "end" || drag.original.type !== "connector") return;
    const o = drag.original;
    const [fx, fy] = drag.which === 1 ? [o.x2, o.y2] : [o.x1, o.y1];
    const [ex, ey] = drag.which === 1 ? [o.x1, o.y1] : [o.x2, o.y2];
    // The end keeps its offset from the pointer, so it does not jump when grabbed. It sticks to what
    // it is dropped on, at a connection point close by, or to nothing (connectors spec).
    const at = { x: ex + drag.last.x - drag.start.x, y: ey + drag.last.y - drag.start.y };
    const ending = endingAt(this.ctx, at, { x: fx, y: fy }, drag.shift, this.freely, () => this.ctx.snapTargets(new Set()));
    drag.ending = ending;
    this.guides = ending.guides;
    const { target, exact, point: { x, y } } = ending;
    const binding = target && bindTo(target, x, y, this.ctx.measure, exact);
    const moved = drag.which === 1 ? { ...o, x1: x, y1: y } : { ...o, x2: x, y2: y };
    this.put([withBinding(moved, drag.which === 1 ? "start" : "end", binding)]);
  }

  /** Records the difference between `originals` and the board as one step. */
  private recordChanges(changed: BoardObject[]): void {
    const now = new Map(this.ctx.board.objects.map((o) => [o.id, o] as [string, BoardObject]));
    // What a frame holds can be both, when Alt was held for a part of the drag.
    const originals = new Map([...this.followed.values(), ...changed].map((o) => [o.id, o] as [string, BoardObject])).values();
    this.followed.clear();
    const items: Change[] = [];
    for (const before of originals) {
      const after = now.get(before.id);
      if (after && after !== before) items.push({ before, after });
    }
    if (items.length) this.ctx.record({ kind: "update", items });
    this.ctx.previewChanged();
  }
}

function sameIds(a: ReadonlySet<string>, b: ReadonlySet<string>): boolean {
  return a.size === b.size && [...a].every((id) => b.has(id));
}

function boxBetween(a: Point, b: Point): Box {
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) };
}
