// Cropping an image with the Select tool (images spec, "Cropping"): its picture shows whole and is
// moved and scaled inside the box. The tool takes the drags and puts what comes out on the board.
import type { Box } from "../box";
import { croppedTo, pictureBox } from "../objects/image";
import { sizeOf } from "../render";
import { angleOf, middleOf, turnedPlace } from "../turn";
import type { ImageObject } from "../types";
import { cornersOf, HANDLE_REACH, MIN_SIZE, sameSpot } from "./handles";
import type { KeyHint } from "./keyHints";
import type { Point, ToolContext } from "./tool";

/** The picture of the image being cropped, moved (no `corner`) or scaled by a corner about the
 * opposite one, `anchor`. */
export interface PictureDrag {
  kind: "picture";
  start: Point;
  original: ImageObject;
  at: Box;
  corner: Point | null;
  anchor: Point;
}

/** The keys that end it (keyboard.ts). */
const CROP_HINT: KeyHint = { keys: ["enter", "escape"], does: "finish cropping", always: true };

export class Cropping {
  /** The image being cropped: as it was before, and as cropping started, in Crop. */
  private open: { id: string; original: ImageObject; started: ImageObject } | null = null;

  constructor(private readonly ctx: ToolContext) {}

  /** The id of the image being cropped, or null. */
  get id(): string | null {
    return this.open?.id ?? null;
  }

  /** Starts with `o` and gives it in Crop, showing what it showed. */
  start(o: ImageObject): ImageObject {
    const started = o.fit === "crop" && o.crop ? o : croppedTo(o, this.seenPicture(o));
    this.open = { id: o.id, original: o, started };
    return started;
  }

  /** The image with the whole picture inside its box, centred, as Fit shows it; null while there is
   * no picture. */
  whole(): ImageObject | null {
    const o = this.image();
    const image = o && this.ctx.pictureOf(o);
    return o && image ? croppedTo(o, pictureBox({ ...o, fit: "fit" }, ...sizeOf(image))) : null;
  }

  /** Ends it, and gives the image as it was before and whether it looks as cropping started, so that
   * nothing was moved; null when nothing was being cropped. */
  end(): { original: ImageObject; untouched: boolean } | null {
    const ended = this.open;
    if (!ended) return null;
    this.open = null;
    const now = this.image(ended.id);
    return { original: ended.original, untouched: now !== null && JSON.stringify(now) === JSON.stringify(ended.started) };
  }

  /** The image being cropped as it is now, or null when it is gone or no longer the only one
   * selected. */
  image(id = this.open?.id): ImageObject | null {
    const o = id === undefined ? undefined : this.ctx.board.objects.find((x) => x.id === id);
    const { selection } = this.ctx;
    return o?.type === "image" && (id !== this.open?.id || (selection.size === 1 && selection.has(o.id))) ? o : null;
  }

  hints(): KeyHint[] {
    return this.image() ? [CROP_HINT] : [];
  }

  /** Where the picture of `o` is seen now, in canvas units. */
  private seenPicture(o: ImageObject): Box {
    const image = this.ctx.pictureOf(o);
    return pictureBox(o, ...(image ? sizeOf(image) : ([0, 0] as [number, number])));
  }

  /** The corners of the picture where they are on the board. */
  corners(): Point[] {
    const o = this.image();
    return o ? cornersOf(this.seenPicture(o)).map((p) => turnedPlace(p, middleOf(o), angleOf(o))) : [];
  }

  /** `p` on the board as it is to `o` before that turns, in whose terms all of the drag is. */
  private within(o: ImageObject, p: Point): Point {
    return turnedPlace(p, middleOf(o), -angleOf(o));
  }

  /** A drag of the picture at `pointer`: by a corner it scales, inside it moves; null elsewhere. */
  grab(pointer: Point): PictureDrag | null {
    const o = this.image();
    if (!o) return null;
    const p = this.within(o, pointer);
    const at = this.seenPicture(o);
    const corners = cornersOf(at);
    const { zoom } = this.ctx.view();
    const i = corners.findIndex((q) => Math.hypot(p.x - q.x, p.y - q.y) * zoom <= HANDLE_REACH);
    if (i >= 0) return { kind: "picture", start: p, original: o, at, corner: corners[i], anchor: corners[(i + 2) % 4] };
    const inside = p.x >= at.x && p.x <= at.x + at.w && p.y >= at.y && p.y <= at.y + at.h;
    return inside ? { kind: "picture", start: p, original: o, at, corner: null, anchor: { x: at.x, y: at.y } } : null;
  }

  /** The image with its picture where `drag` has it with the pointer at `pointer`. */
  dragged(drag: PictureDrag, pointer: Point): ImageObject {
    const p = this.within(drag.original, pointer);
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
    return croppedTo(drag.original, to);
  }

  /** While cropping: the whole picture, dimmed outside the box, with its outline and corners. */
  draw(c: CanvasRenderingContext2D, pointed: Point | null): void {
    const o = this.image();
    if (!o) return;
    const hot = pointed && this.within(o, pointed);
    const { x, y } = middleOf(o);
    c.save();
    c.translate(x, y);
    c.rotate((angleOf(o) * Math.PI) / 180);
    c.translate(-x, -y);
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
    for (const q of cornersOf(at)) {
      const isHot = sameSpot(q, hot, this.ctx.view().zoom);
      c.fillStyle = isHot ? "#1971c2" : "#fff";
      c.beginPath();
      c.arc(q.x, q.y, (isHot ? 6 : 4) * px, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
    c.restore();
    c.restore();
  }
}

/** The pointer for a corner that is dragged about the opposite one, `anchor`, of something turned by `angle`. */
export function cornerCursor(corner: Point, anchor: Point, angle = 0): string {
  const falling = (corner.x - anchor.x) * (corner.y - anchor.y) > 0;
  return sideCursor(angle + (falling ? 45 : 135));
}

/** The pointer for the right or the left side of something turned by `angle`. */
export function sideCursor(angle: number): string {
  return ["ew-resize", "nwse-resize", "ns-resize", "nesw-resize"][Math.round(angle / 45) % 4];
}
