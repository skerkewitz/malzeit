// The Select and Lasso tools: pick objects, move them, resize them, move the ends of a line
// (selection and move-and-resize specs, design of add-selection).
import type { Change } from "../board";
import { elbowSegmentAt, elbowSegmentMoved, elbowTidied, nearestOnLine, sameWay, type ElbowHandle, withPointAdded, withPointMoved, withPointRemoved } from "../connectorPath";
import { labelAt, placeToWrite, withTextAt } from "../connectorText";
import { bindTo, followUps, heldOutside, outlinesIn, STICK_REACH, targetAt, withBinding, type Target } from "../connectors";
import { isFrame, joins, withContents } from "../frames";
import { constrainLine } from "../geometry";
import { Groups } from "../groups";
import { hits, insideShape } from "../hit";
import { noteFormatted } from "../note";
import { definitionOf, keepsRatio } from "../objects";
import { onTitle } from "../objects/frame";
import { croppedTo, pictureBox, windowed } from "../objects/image";
import { sizeOf } from "../render";
import { checkAt, linkAt } from "../richText";
import { grown } from "../shapes";
import { drawGuides, guidesOf, SNAP_REACH, snapBox, snapCorner, type Guide, type SnapTargets } from "../snap";
import { placed } from "../box";
import { bounds, boundsOf, insideBox, insideLoop, scalingAbout, transform, translation, type Box } from "../transform";
import type { BoardObject, ConnectorObject, FrameObject, ImageObject, TextPlace } from "../types";
import { ERASER_REACH } from "./eraser";
import { connectorHandles, cornersOf, drawHighlight, FRAME_GAP, HANDLE_REACH, selectedObjects, singleLine, widen } from "./handles";
import { placesFreely, type Point, type TextTarget, type Tool, type ToolContext } from "./tool";

/** Presses and releases closer than this many screen pixels are clicks. */
export const CLICK_DISTANCE = 3;
/** Within this many screen pixels a moved segment of an elbow lines up with a parallel one. */
const LINE_UP = 6;
/** Within this many screen pixels of the middle of its line, a dragged text goes there. */
const MIDDLE_REACH = 6;
/** The smallest side a resized selection keeps, in screen pixels. */
export const MIN_SIZE = 8;

type Drag =
  | { kind: "none" }
  /** A press that only finished an open text or note. */
  | { kind: "swallowed" }
  /** A press on an object, which picked `unit`: it, or the group it is in; a move turns it into
   * "move", a release is a click. */
  | { kind: "pressed"; start: Point; id: string; unit: ReadonlySet<string>; wasSelected: boolean }
  | { kind: "move"; start: Point; originals: BoardObject[]; targets: SnapTargets }
  | { kind: "resize"; start: Point; corner: Point; anchor: Point; originals: BoardObject[]; targets: SnapTargets; keepRatio: boolean; shift: boolean; last: Point }
  | { kind: "end"; start: Point; original: BoardObject; which: 1 | 2; shift: boolean; last: Point; target: Target | null }
  /** A segment of an elbow, moved across; nothing changes until the pointer has `moved` past a
   * click. */
  | { kind: "elbow"; start: Point; original: ConnectorObject; handle: ElbowHandle; moved: boolean }
  /** A control point of `shaped`, which is `original` or `original` with the point just added;
   * nothing changes until the pointer has `moved` past a click. */
  | { kind: "point"; start: Point; original: ConnectorObject; shaped: ConnectorObject; index: number; grab: Point; moved: boolean }
  /** The text on a connector's line, slid along it; `at` is where its middle was (connector-text
   * spec, "Slide the text along the line"). */
  | { kind: "label"; start: Point; original: ConnectorObject; at: Point }
  /** The picture of the image being cropped, moved (no `corner`) or scaled by a corner about
   * the opposite one, `anchor` (images spec, "Cropping"). */
  | { kind: "picture"; start: Point; original: ImageObject; at: Box; corner: Point | null; anchor: Point }
  /** Ctrl or Cmd pressed on a link or a box in a text: a release within a click opens or ticks it
   * (sticky-notes spec, "Opening a link" and "Ticking a box"). */
  | { kind: "target"; start: Point; target: TextTarget }
  | { kind: "box"; start: Point; end: Point; add: boolean }
  | { kind: "lasso"; points: number[]; add: boolean };

export class SelectTool implements Tool {
  private drag: Drag = { kind: "none" };
  private alt = false;
  /** The last press ticked a box. */
  private ticked = false;
  private hovered: string = "default";
  /** The text or note tool while it has a field open that a double-click opened. */
  private writing: Tool | null = null;
  /** Lines not in the selection whose stuck ends followed the drag, as they were before it. */
  private readonly followed = new Map<string, BoardObject>();
  /** Ctrl is held: the drag does not snap. */
  private freely = false;
  /** The frames that what is moved would go into now (frames spec). */
  private entered: FrameObject[] = [];
  /** Where what is dragged lines up now (layout spec). */
  private guides: Guide[] = [];
  /** The image being cropped: as it was before, and as cropping started, in Crop (images spec). */
  private cropping: { id: string; original: ImageObject; started: ImageObject } | null = null;

  /** `lasso`: every drag on empty space draws a loop (the Lasso tool). */
  constructor(
    private readonly ctx: ToolContext,
    private readonly lasso: boolean,
  ) {}

  get cursor(): string {
    if (this.hovered !== "default") return this.hovered;
    return this.lasso || this.alt ? "crosshair" : "default";
  }

  down(p: Point, e: PointerEvent): void {
    this.ticked = false;
    // The field may have been closed by the field itself (Escape).
    if (this.writing && this.ctx.editing.size === 0) this.writing = null;
    if (this.writing) {
      // A press while writing only finishes the text or note.
      this.finish();
      this.drag = { kind: "swallowed" };
      return;
    }
    if (this.cropping) {
      const image = this.croppedImage();
      const handle = image && (this.handleAt(p, e.shiftKey) ?? this.pictureAt(p, image));
      if (handle) {
        this.drag = handle;
        return;
      }
      // A press elsewhere ends cropping and does what it does.
      this.endCrop();
    }
    const inText = (e.ctrlKey || e.metaKey) && !e.shiftKey ? this.targetIn(p) : null;
    if (inText) {
      this.drag = { kind: "target", start: p, target: inText };
      return;
    }
    const handle = this.handleAt(p, e.shiftKey);
    if (handle) {
      this.drag = handle;
      return;
    }
    const target = this.objectAt(p);
    const { selection } = this.ctx;
    const unit = target && this.unitOf(target);
    if (target && unit && !(this.lasso && !selection.has(target.id))) {
      if (e.shiftKey) {
        const selected = selection.has(target.id);
        if (selected) for (const id of unit) selection.delete(id);
        else selection.pick(unit);
        this.ctx.selectionChanged();
        this.drag = { kind: "swallowed" };
        return;
      }
      const wasSelected = selection.has(target.id);
      if (!wasSelected) this.selectOnly(unit);
      this.drag = { kind: "pressed", start: p, id: target.id, unit, wasSelected };
      return;
    }
    if (!e.shiftKey && selection.size) {
      selection.clear();
      this.ctx.selectionChanged();
    }
    this.drag = this.lasso || e.altKey ? { kind: "lasso", points: [p.x, p.y], add: e.shiftKey } : { kind: "box", start: p, end: p, add: e.shiftKey };
    this.ctx.previewChanged();
  }

  move(points: Point[], e: PointerEvent): void {
    const p = points[points.length - 1];
    const drag = this.drag;
    this.freely = placesFreely(e);
    switch (drag.kind) {
      case "pressed": {
        if (this.distance(drag.start, p) < CLICK_DISTANCE) return;
        const label = this.labelDrag(drag.start, drag.id);
        if (label) {
          this.drag = label;
          this.move(points, e);
          return;
        }
        // A connector stuck at an end is reshaped, not torn off (move-and-resize spec,
        // "Reshape a stuck connector by dragging it").
        const reshape = this.reshapeDrag(drag.start, drag.id);
        if (reshape) {
          this.drag = reshape;
          this.move(points, e);
          return;
        }
        // A frame takes what it holds along.
        const originals = this.originalsOf(withContents(this.ctx.board.objects, this.ctx.selection));
        this.drag = { kind: "move", start: drag.start, originals, targets: this.targetsFor(originals) };
        this.moveTo(p);
        return;
      }
      case "move":
        this.moveTo(p);
        return;
      case "resize":
        drag.shift = e.shiftKey;
        drag.last = p;
        this.resizeTo();
        return;
      case "end":
        drag.shift = e.shiftKey;
        drag.last = p;
        this.endTo();
        return;
      case "elbow": {
        if (!drag.moved && this.distance(drag.start, p) < CLICK_DISTANCE) return;
        drag.moved = true;
        const { axis, segment, place } = drag.handle;
        this.put([elbowSegmentMoved(drag.original, segment, place + p[axis] - drag.start[axis], this.outlines(drag.original), LINE_UP / this.ctx.view().zoom)], false);
        return;
      }
      case "point":
        if (!drag.moved && this.distance(drag.start, p) < CLICK_DISTANCE) return;
        drag.moved = true;
        this.put([withPointMoved(drag.shaped, drag.index, { x: drag.grab.x + p.x - drag.start.x, y: drag.grab.y + p.y - drag.start.y })], false);
        return;
      case "label":
        this.put([withTextAt(drag.original, { x: drag.at.x + p.x - drag.start.x, y: drag.at.y + p.y - drag.start.y }, this.freely ? 0 : MIDDLE_REACH / this.ctx.view().zoom)], false);
        return;
      case "picture":
        this.pictureTo(drag, p);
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
    const { selection } = this.ctx;
    switch (drag.kind) {
      case "pressed":
        // A click on a selected object makes it, or its group, the only selected one.
        if (drag.wasSelected && selection.size > drag.unit.size) this.selectOnly(drag.unit);
        return;
      case "move":
      case "resize":
        // Cropping is one change, made when it ends.
        if (!this.cropping) this.recordChanges(drag.originals);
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
          this.ctx.tick(drag.target.id, drag.target.line);
        }
        return;
      case "elbow":
        if (drag.moved) this.finishElbow(drag.original);
        this.recordChanges([drag.original]);
        return;
      case "end":
      case "point":
      case "label":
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
        // A group is picked when all of it is inside.
        const context = groups.context(selection);
        for (const id of inside) if ([...groups.unit(id, context)].every((x) => inside.has(x))) selection.add(id);
        this.ctx.selectionChanged();
        this.ctx.previewChanged();
        return;
      }
    }
  }

  cancel(): void {
    const drag = this.drag;
    this.drag = { kind: "none" };
    this.guides = [];
    this.entered = [];
    if (drag.kind === "move" || drag.kind === "resize") this.restore(drag.originals);
    else if (drag.kind === "end" || drag.kind === "elbow" || drag.kind === "point" || drag.kind === "label" || drag.kind === "picture") this.restore([drag.original]);
    this.ctx.previewChanged();
  }

  /** `o` without the bindings to objects that do not move with the selection (connectors spec,
   * "Unstick"). */
  private unbindOutside(o: BoardObject, moving: ReadonlySet<string> = this.ctx.selection): BoardObject {
    if (o.type !== "connector") return o;
    let next = o;
    for (const which of ["start", "end"] as const) {
      const binding = next[which];
      if (binding && !moving.has(binding.id)) next = withBinding(next, which, null);
    }
    return next;
  }

  preview(c: CanvasRenderingContext2D): void {
    const drag = this.drag;
    const px = 1 / this.ctx.view().zoom;
    this.drawCropping(c);
    if (drag.kind === "end" && drag.target) drawHighlight(c, drag.target, this.ctx.measure, this.ctx.view().zoom);
    for (const frame of this.entered) drawHighlight(c, frame, this.ctx.measure, this.ctx.view().zoom);
    drawGuides(c, this.guides, this.ctx.view().zoom);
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

  busy(): boolean {
    // Cropping holds its changes until it ends, as a drag does.
    return this.drag.kind !== "none" || this.cropping !== null;
  }

  shiftChanged(shift: boolean): void {
    const drag = this.drag;
    if (drag.kind === "resize") {
      drag.shift = shift;
      this.resizeTo();
    } else if (drag.kind === "end") {
      drag.shift = shift;
      this.endTo();
    }
  }

  altChanged(alt: boolean): void {
    this.alt = alt;
  }

  hover(p: Point): void {
    const handle = this.handleAt(p, false);
    const target = handle ? null : this.targetIn(p);
    this.ctx.targetHovered(target);
    if (target) {
      this.hovered = "pointer";
      return;
    }
    if (handle?.kind === "resize") {
      const { corner, anchor } = handle;
      this.hovered = (corner.x - anchor.x) * (corner.y - anchor.y) > 0 ? "nwse-resize" : "nesw-resize";
    } else if (handle?.kind === "elbow") this.hovered = handle.handle.axis === "x" ? "ew-resize" : "ns-resize";
    else if (handle?.kind === "end" || handle?.kind === "point") this.hovered = "move";
    else if (this.cropping && this.croppedImage()) {
      const picture = this.pictureAt(p, this.croppedImage()!);
      this.hovered = !picture ? "default" : picture.kind === "picture" && picture.corner ? ((picture.corner.x - picture.anchor.x) * (picture.corner.y - picture.anchor.y) > 0 ? "nwse-resize" : "nesw-resize") : "move";
    } else {
      const target = this.objectAt(p);
      this.hovered = target && (!this.lasso || this.ctx.selection.has(target.id)) ? "move" : "default";
    }
  }

  doubleClick(p: Point): void {
    // Two quick ticks are two ticks and do not open the note.
    if (this.ticked) return;
    // A double-click on a control point removes it (move-and-resize spec), but its handle is never
    // under a text (handles.ts).
    if (this.removePointAt(p)) return;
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
    this.finish();
    if (target.type === "frame") {
      this.writing = this.ctx.openFrameName(id);
      return;
    }
    this.ctx.selection.clear();
    this.ctx.selectionChanged();
    // Opened through its middle, so the text tool cannot miss it and start a new text.
    const box = bounds(target, this.ctx.measure);
    this.writing = this.ctx.openForWriting(target.type, { x: box.x + box.w / 2, y: box.y + box.h / 2 });
  }

  /** Opens the text of the shape `id` for writing, with nothing selected (shape-text spec,
   * "Write in a shape"). */
  private writeShape(id: string): void {
    this.finish();
    this.ctx.selection.clear();
    this.ctx.selectionChanged();
    this.writing = this.ctx.openShapeText(id);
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
    const started = o.fit === "crop" && o.crop ? o : croppedTo(o, this.seenPicture(o));
    if (started !== o) this.put([started], false);
    this.cropping = { id, original: o, started };
    this.selectOnly(new Set([id]));
    this.ctx.previewChanged();
  }

  /** The id of the image being cropped, or null. */
  croppingId(): string | null {
    return this.cropping?.id ?? null;
  }

  /** While cropping: the whole picture inside the box, centred, as Fit shows it. */
  resetCrop(): void {
    const o = this.cropping && this.croppedImage();
    const image = o && this.ctx.pictureOf(o);
    if (!o || !image) return;
    this.put([croppedTo(o, pictureBox({ ...o, fit: "fit" }, ...sizeOf(image)))], false);
  }

  /** Ends cropping as one change, or with none when nothing was moved; false when nothing was
   * being cropped. */
  endCrop(): boolean {
    const cropping = this.cropping;
    if (!cropping) return false;
    this.cropping = null;
    const now = this.croppedImage(cropping.id);
    if (now && JSON.stringify(now) === JSON.stringify(cropping.started) && this.followed.size === 0) this.put([cropping.original], false);
    this.recordChanges([cropping.original]);
    this.ctx.selectionChanged();
    return true;
  }

  finish(): void {
    this.endCrop();
    const writing = this.writing;
    this.writing = null;
    writing?.finish?.();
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

  /** The topmost object under `p` that `wanted` accepts, hit as by the eraser, a frame also at its
   * title; a locked one only
   * with `locked`. One that `also` accepts counts as hit too. */
  private objectAt(p: Point, wanted: (o: BoardObject) => boolean = () => true, locked = false, also: (o: BoardObject) => boolean = () => false): BoardObject | null {
    const objects = this.ctx.board.objects;
    const groups = new Groups(objects);
    const { zoom } = this.ctx.view();
    const reach = ERASER_REACH / zoom;
    const onIt = (o: BoardObject) => hits(o, p.x, p.y, reach, this.ctx.measure) || (isFrame(o) && onTitle(o, p.x, p.y, this.ctx.measure, zoom));
    for (let i = objects.length - 1; i >= 0; i--) {
      const o = objects[i];
      if (wanted(o) && (locked || !groups.locked(o.id)) && !this.ctx.editing.has(o.id) && (onIt(o) || also(o))) return o;
    }
    return null;
  }

  /** The link or the box of a checklist under `p`. Boxes count in notes that are not locked. */
  private targetIn(p: Point): TextTarget | null {
    const link = this.linkAt(p);
    if (link) return { kind: "link", ...link };
    const note = this.objectAt(p, () => true, true);
    if (note?.type !== "note" || new Groups(this.ctx.board.objects).locked(note.id)) return null;
    const formatted = noteFormatted(note, this.ctx.measure);
    const check = formatted && checkAt(formatted, p.x, p.y);
    return check && { kind: "check", id: note.id, ...check };
  }

  /** The link under `p` in the topmost object there, locked or not, with its run's box. */
  private linkAt(p: Point): { href: string; box: Box } | null {
    const linkIn = (o: BoardObject) => {
      for (const formatted of definitionOf(o).formatted?.(o, this.ctx.measure) ?? []) {
        const link = linkAt(formatted, p.x, p.y);
        if (link) return link;
      }
      return null;
    };
    // A shape without fill is not hit inside, but a link in it is.
    const target = this.objectAt(p, () => true, true, (o) => linkIn(o) !== null);
    return target && linkIn(target);
  }

  /** The topmost shape that is not locked whose outline `p` is inside. */
  private shapeAround(p: Point): BoardObject | null {
    const objects = this.ctx.board.objects;
    const groups = new Groups(objects);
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
    const near = (q: Point) => this.distance(p, q) <= HANDLE_REACH;
    const line = singleLine(board.objects, selection);
    if (line) {
      for (const which of [2, 1] as const) {
        const end = which === 1 ? { x: line.x1, y: line.y1 } : { x: line.x2, y: line.y2 };
        if (near(end)) return { kind: "end", start: p, original: line, which, shift, last: p, target: null };
      }
      const handles = connectorHandles(line, board.objects, measure, zoom);
      const index = handles.points.findIndex((h) => near(h.shown));
      if (index >= 0) return { kind: "point", start: p, original: line, shaped: line, index, grab: { x: handles.points[index].x, y: handles.points[index].y }, moved: false };
      const segment = handles.segments.find((h) => near(h.shown));
      if (segment) {
        // The point is added only once the handle is dragged.
        const added = withPointAdded(line, segment.segment, 0.5, segment);
        return { kind: "point", start: p, original: line, shaped: added.connector, index: added.index, grab: { x: segment.x, y: segment.y }, moved: false };
      }
      const elbow = handles.elbow.find((h) => near(h.shown));
      return elbow ? { kind: "elbow", start: p, original: line, handle: elbow, moved: false } : null;
    }
    const groups = new Groups(board.objects);
    const box = boundsOf(selectedObjects(board.objects, selection), measure);
    if (!box || [...selection].some((id) => groups.locked(id))) return null;
    // The handles sit on the frame; the scaling goes by the objects' own corners, so the
    // corner of the objects follows the pointer.
    const handles = cornersOf(widen(box, FRAME_GAP, zoom));
    const corners = cornersOf(box);
    for (let i = 0; i < 4; i++) {
      if (!near(handles[i])) continue;
      const originals = this.originalsOf(selection);
      return {
        kind: "resize",
        start: p,
        corner: corners[i],
        anchor: corners[(i + 2) % 4],
        originals,
        targets: this.targetsFor(originals),
        // Texts, diagrams and what keeps its proportions keep the selection's (move-and-resize spec).
        keepRatio: originals.some(keepsRatio),
        shift,
        last: p,
      };
    }
    return null;
  }

  /** The drag that slides the text on the line of the connector `id` pressed at `start`, when that
   * is the only selected object; null when `start` is not on the text. */
  private labelDrag(start: Point, id: string): Drag | null {
    const line = singleLine(this.ctx.board.objects, this.ctx.selection);
    const label = line?.id === id ? labelAt(line, start, this.ctx.measure) : null;
    if (!line || label?.place !== "text") return null;
    const { x, y, w, h } = label.box;
    return { kind: "label", start, original: line, at: { x: x + w / 2, y: y + h / 2 } };
  }

  /** The drag that reshapes the connector `id` pressed at `start`, when it is the only selected
   * object and an end of it sticks: a new control point there, or the segment of an elbow
   * there moved across; null when the drag should move it. */
  private reshapeDrag(start: Point, id: string): Drag | null {
    const { board, selection } = this.ctx;
    const line = singleLine(board.objects, selection);
    if (!line || line.id !== id || (!line.start && !line.end)) return null;
    if (line.route === "elbow") {
      const handle = elbowSegmentAt(line, start, this.outlines(line));
      return handle ? { kind: "elbow", start, original: line, handle, moved: true } : { kind: "swallowed" };
    }
    const { segment, f } = nearestOnLine(line, start);
    const added = withPointAdded(line, segment, f, start);
    return { kind: "point", start, original: line, shaped: added.connector, index: added.index, grab: start, moved: true };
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
    const { board, selection, measure } = this.ctx;
    const line = singleLine(board.objects, selection);
    if (!line) return false;
    const index = connectorHandles(line, board.objects, measure, this.ctx.view().zoom).points.findIndex((q) => this.distance(p, q.shown) <= HANDLE_REACH);
    if (index < 0) return false;
    this.put([withPointRemoved(line, index)], false);
    this.recordChanges([line]);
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
    const box = !this.freely && boundsOf(selectedObjects(drag.originals, this.ctx.selection), this.ctx.measure);
    if (box) {
      const by = snapBox({ ...box, x: box.x + dx, y: box.y + dy }, drag.targets, SNAP_REACH / this.ctx.view().zoom);
      dx += by.x;
      dy += by.y;
    }
    const t = translation(dx, dy);
    const ids = new Set(drag.originals.map((o) => o.id));
    // What goes along with a frame was not picked itself, so its ends hold on to what stays.
    const { selection } = this.ctx;
    this.put(drag.originals.map((o) => (selection.has(o.id) ? this.unbindOutside(transform(o, t), ids) : heldOutside(o, transform(o, t), ids))));
    this.showGuides(selectedObjects(drag.originals, selection), drag.targets);
    this.showEntered(drag.originals);
  }

  /** Shows the frames that `originals` would go into if they were let go here. */
  private showEntered(originals: readonly BoardObject[]): void {
    const objects = this.ctx.board.objects;
    this.entered = [];
    if (!objects.some(isFrame)) return;
    const now = new Map(objects.map((o) => [o.id, o] as [string, BoardObject]));
    const items = originals.flatMap((before) => (now.has(before.id) ? [{ before, after: now.get(before.id)! }] : []));
    const into = new Set(joins(objects, { kind: "update", items }, this.ctx.measure).map((c) => c.after.frame));
    this.entered = objects.filter(isFrame).filter((f) => into.has(f.id));
  }

  /** What `originals` snap to. Connectors alone line up only with the grid. */
  private targetsFor(originals: readonly BoardObject[]): SnapTargets {
    const targets = this.ctx.snapTargets(new Set(originals.map((o) => o.id)));
    return originals.every((o) => o.type === "connector") ? { ...targets, boxes: [] } : targets;
  }

  private showGuides(originals: readonly BoardObject[], targets: SnapTargets): void {
    const ids = new Set(originals.map((o) => o.id));
    const box = !this.freely && targets.boxes.length > 0 && boundsOf(selectedObjects(this.ctx.board.objects, ids), this.ctx.measure);
    this.guides = box ? guidesOf(box, targets.boxes) : [];
  }

  /** The image being cropped as it is now, or null when it is gone or no longer the only one
   * selected. */
  private croppedImage(id = this.cropping?.id): ImageObject | null {
    const o = id === undefined ? undefined : this.ctx.board.objects.find((x) => x.id === id);
    const { selection } = this.ctx;
    return o?.type === "image" && (id !== this.cropping?.id || (selection.size === 1 && selection.has(o.id))) ? o : null;
  }

  /** Where the picture of `o` is seen now, in canvas units. */
  private seenPicture(o: ImageObject): Box {
    const image = this.ctx.pictureOf(o);
    return pictureBox(o, ...(image ? sizeOf(image) : ([0, 0] as [number, number])));
  }

  /** A drag of the picture of `o` being cropped at `p`: by a corner it scales, inside it moves. */
  private pictureAt(p: Point, o: ImageObject): Drag | null {
    const at = this.seenPicture(o);
    const corners = cornersOf(at);
    const i = corners.findIndex((q) => this.distance(p, q) <= HANDLE_REACH);
    if (i >= 0) return { kind: "picture", start: p, original: o, at, corner: corners[i], anchor: corners[(i + 2) % 4] };
    const inside = p.x >= at.x && p.x <= at.x + at.w && p.y >= at.y && p.y <= at.y + at.h;
    return inside ? { kind: "picture", start: p, original: o, at, corner: null, anchor: { x: at.x, y: at.y } } : null;
  }

  private pictureTo(drag: Extract<Drag, { kind: "picture" }>, p: Point): void {
    const [dx, dy] = [p.x - drag.start.x, p.y - drag.start.y];
    const { at, corner, anchor } = drag;
    let to: Box;
    if (!corner) to = { ...at, x: at.x + dx, y: at.y + dy };
    else {
      // The picture keeps its proportions; the side that moved more decides.
      const least = MIN_SIZE / this.ctx.view().zoom / Math.min(at.w, at.h);
      const s = Math.max(least, (corner.x + dx - anchor.x) / (corner.x - anchor.x), (corner.y + dy - anchor.y) / (corner.y - anchor.y));
      const [w, h] = [at.w * s, at.h * s];
      to = { x: corner.x > anchor.x ? anchor.x : anchor.x - w, y: corner.y > anchor.y ? anchor.y : anchor.y - h, w, h };
    }
    this.put([croppedTo(drag.original, to)], false);
  }

  /** While cropping: the whole picture, dimmed outside the box, with its outline and corners. */
  private drawCropping(c: CanvasRenderingContext2D): void {
    const o = this.cropping && this.croppedImage();
    if (!o) return;
    const at = this.seenPicture(o);
    const image = this.ctx.pictureOf(o);
    const px = 1 / this.ctx.view().zoom;
    c.save();
    c.beginPath();
    c.rect(at.x, at.y, at.w, at.h);
    c.rect(o.x, o.y, o.w, o.h);
    c.clip("evenodd");
    c.globalAlpha = 0.35;
    if (image) c.drawImage(image, at.x, at.y, at.w, at.h);
    c.restore();
    c.save();
    c.strokeStyle = "#1971c2";
    c.fillStyle = "#fff";
    c.lineWidth = px;
    c.setLineDash([4 * px, 3 * px]);
    c.strokeRect(at.x, at.y, at.w, at.h);
    c.setLineDash([]);
    const r = 4 * px;
    for (const q of cornersOf(at)) {
      c.beginPath();
      c.arc(q.x, q.y, r, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
    c.restore();
  }

  private resizeTo(): void {
    const drag = this.drag;
    if (drag.kind !== "resize") return;
    const { corner, anchor, start, last } = drag;
    const zoom = this.ctx.view().zoom;
    const scale = (from: number, to: number, size: number) => {
      if (Math.abs(size) < 1e-9) return 1;
      return Math.max((to - from) / size, MIN_SIZE / zoom / Math.abs(size));
    };
    let sx = scale(anchor.x, corner.x + last.x - start.x, corner.x - anchor.x);
    let sy = scale(anchor.y, corner.y + last.y - start.y, corner.y - anchor.y);
    const keepRatio = drag.keepRatio || drag.shift;
    if (keepRatio) sx = sy = Math.max(sx, sy);
    if (!this.freely) {
      const at = { x: anchor.x + (corner.x - anchor.x) * sx, y: anchor.y + (corner.y - anchor.y) * sy };
      const to = snapCorner(at, drag.targets, SNAP_REACH / zoom);
      const [nx, ny] = [scale(anchor.x, to.x, corner.x - anchor.x), scale(anchor.y, to.y, corner.y - anchor.y)];
      if (!keepRatio) [sx, sy] = [nx, ny];
      else {
        // Only one side can lie on a line: the one that needs the smaller change.
        const next = [...(to.x === at.x ? [] : [nx]), ...(to.y === at.y ? [] : [ny])].sort((a, b) => Math.abs(a - sx) - Math.abs(b - sx));
        if (next.length) sx = sy = next[0];
      }
    }
    const t = scalingAbout(anchor.x, anchor.y, sx, sy);
    // A shape that grows stays as tall as its text needs (shape-text spec); a cropped image alone
    // is a window, its picture stays where it is (images spec).
    const alone = drag.originals.length === 1;
    const resized = (o: BoardObject) => (alone && o.type === "image" && o.fit === "crop" ? windowed(o, placed(o, t)) : transform(o, t));
    this.put(drag.originals.map((o) => this.unbindOutside(resized(o))).map((o) => (o.type === "shape" ? grown(o, this.ctx.measure) : o)));
    this.showGuides(drag.originals, drag.targets);
  }

  private endTo(): void {
    const drag = this.drag;
    if (drag.kind !== "end" || drag.original.type !== "connector") return;
    const o = drag.original;
    const [fx, fy] = drag.which === 1 ? [o.x2, o.y2] : [o.x1, o.y1];
    const [ex, ey] = drag.which === 1 ? [o.x1, o.y1] : [o.x2, o.y2];
    // The end keeps its offset from the pointer, so it does not jump when grabbed.
    let dx = ex + drag.last.x - drag.start.x - fx;
    let dy = ey + drag.last.y - drag.start.y - fy;
    if (drag.shift) [dx, dy] = constrainLine(dx, dy);
    let [x, y] = [fx + dx, fy + dy];
    // The end sticks to what it is dropped on, or to nothing (connectors spec).
    const zoom = this.ctx.view().zoom;
    drag.target = targetAt(this.ctx.board.objects, x, y, STICK_REACH / zoom, this.ctx.measure, this.ctx.editing);
    // An end that sticks to nothing goes onto the grid (layout spec).
    if (!drag.target && !drag.shift && !this.freely) ({ x, y } = snapCorner({ x, y }, { ...this.ctx.snapTargets(new Set()), boxes: [] }, 0));
    const binding = drag.target && bindTo(drag.target, x, y, this.ctx.measure);
    const moved = drag.which === 1 ? { ...o, x1: x, y1: y } : { ...o, x2: x, y2: y };
    this.put([withBinding(moved, drag.which === 1 ? "start" : "end", binding)]);
  }

  /** Records the difference between `originals` and the board as one step. */
  private recordChanges(changed: BoardObject[]): void {
    const now = new Map(this.ctx.board.objects.map((o) => [o.id, o] as [string, BoardObject]));
    const originals = [...changed, ...this.followed.values()];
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

function boxBetween(a: Point, b: Point): Box {
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) };
}
