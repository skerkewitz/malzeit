// Draws shadows on a canvas (ADR-6J5JK3YK). Blurring anew in every frame is too slow for a board with many of them, so the scene keeps
// each object's shadows on one side of its outline as a finished picture, in the pixels of the screen, until the object,
// its angle or the zoom changes. Exports and what a tool previews draw them without one.
import { around, boxOf, corners, type Box } from "./box";
import { tracePath } from "./path";
import { beyond, reachOfShadows, type Caster } from "./shadow";
import type { Shadow } from "./types";

type Canvas2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** The most pixels all pictures have together, 128 MB, and a single one: what is larger is on screen with few others. */
const MOST_PIXELS = 32e6;
const LARGEST = 8e6;
/** How long the pictures of one frame may take to make, in milliseconds. The rest is drawn without one, or stretched. */
const TIME = 8;
/** Empty pixels around a picture, so that its edge stays soft where it is drawn between two pixels. */
const GAP = 2;

interface Kept {
  owner: object;
  /** What it looks like wherever it lies, with the angle. */
  look: string;
  /** Pixels to a canvas unit. */
  scale: number;
  picture: ImageBitmap;
  /** From the top left corner of the object, as it lies on the canvas, to that of the picture. */
  dx: number;
  dy: number;
  frame: number;
}

function outlined(ctx: Canvas2D, { segs }: Pick<Caster, "segs">, within?: Box): void {
  ctx.beginPath();
  if (within) ctx.rect(within.x, within.y, within.w, within.h);
  tracePath(ctx, segs);
}

/** `box` as it lies on the canvas of `ctx`, in its pixels. */
function onCanvas(ctx: Canvas2D, box: Box): Box {
  const { a, b, c, d, e, f } = ctx.getTransform();
  return boxOf(corners(box).flatMap((_, i, p) => (i % 2 ? [] : [a * p[i] + c * p[i + 1] + e, b * p[i] + d * p[i + 1] + f])));
}

function drawShadow(ctx: Canvas2D, of: Caster, s: Shadow): void {
  const room = reachOfShadows([s]) + 2;
  // A frame around the shape, which a shadow inside is thrown by.
  const far = around(of.box, 2 * room);
  const rule = of.evenOdd ? "evenodd" : "nonzero";
  ctx.save();
  if (s.inside) {
    outlined(ctx, { segs: of.within ?? of.segs });
    ctx.clip(rule);
  } else if (of.seeThrough) {
    outlined(ctx, of, far);
    ctx.clip("evenodd");
  }
  // The offset goes by the directions of the canvas, also when the shape is turned: the light stays where it is.
  const { a, b, c, d, e, f } = ctx.getTransform();
  const scale = Math.hypot(a, b);
  if (s.blur === 0) {
    ctx.setTransform(a, b, c, d, e + s.x * scale, f + s.y * scale);
    ctx.fillStyle = s.color;
  } else {
    // What throws the shadow lies to the left of the canvas, so that it is not seen itself.
    const at = onCanvas(ctx, far);
    const away = Math.max(0, Math.ceil(at.x + at.w)) + 10;
    ctx.setTransform(a, b, c, d, e - away, f);
    ctx.shadowColor = s.color;
    ctx.shadowBlur = 2 * s.blur * scale;
    ctx.shadowOffsetX = away + s.x * scale;
    ctx.shadowOffsetY = s.y * scale;
    ctx.fillStyle = "#000000";
  }
  outlined(ctx, of, s.inside && far);
  ctx.fill(s.inside ? "evenodd" : rule);
  ctx.restore();
}

/** The canvases shadows are put together on. Making new ones for each shadow takes several times as long as the drawing. */
const sheets: Canvas2D[] = [];

/** The `i`-th canvas, empty for at least `w` by `h` pixels. */
function sheetOf(i: 0 | 1, w: number, h: number): Canvas2D {
  let sheet = sheets[i];
  if (!sheet || sheet.canvas.width < w || sheet.canvas.height < h) {
    const size = { width: Math.max(w, sheet?.canvas.width ?? 0), height: Math.max(h, sheet?.canvas.height ?? 0) };
    // One for a large export is not kept.
    const keep = size.width * size.height <= LARGEST;
    const { width, height } = keep ? size : { width: w, height: h };
    sheet = typeof OffscreenCanvas === "function" ? new OffscreenCanvas(width, height).getContext("2d")! : Object.assign(document.createElement("canvas"), { width, height }).getContext("2d")!;
    if (keep) sheets[i] = sheet;
  }
  sheet.setTransform(1, 0, 0, 1, 0, 0);
  sheet.globalCompositeOperation = "source-over";
  sheet.clearRect(0, 0, w, h);
  return sheet;
}

/** Draws the shadows of an outline with a line. Fill and line throw one shadow together, and one inside is thrown by all but what the
 * line leaves of the fill. No path is that, so it is drawn on a sheet, which then throws the shadow. */
function drawLined(ctx: Canvas2D, of: Caster, line: NonNullable<Caster["line"]>, shadows: readonly Shadow[]): void {
  const inside = !!shadows[0].inside;
  const { a, b, c, d, e, f } = ctx.getTransform();
  const scale = Math.hypot(a, b);
  // What lies further away than the shadows reach is not seen on the canvas.
  const room = Math.ceil(reachOfShadows(shadows) * scale) + 2;
  const at = onCanvas(ctx, around(of.box, beyond(of)));
  const left = Math.floor(Math.max(at.x, -room)) - room;
  const top = Math.floor(Math.max(at.y, -room)) - room;
  const w = Math.ceil(Math.min(at.x + at.w, ctx.canvas.width + room)) + room - left;
  const h = Math.ceil(Math.min(at.y + at.h, ctx.canvas.height + room)) + room - top;
  if (w <= 2 * room || h <= 2 * room) return;
  const thrower = sheetOf(0, w, h);
  if (inside) {
    thrower.fillRect(0, 0, w, h);
    thrower.globalCompositeOperation = "destination-out";
  }
  thrower.setTransform(a, b, c, d, e - left, f - top);
  outlined(thrower, of);
  thrower.fill(of.evenOdd ? "evenodd" : "nonzero");
  thrower.globalCompositeOperation = "source-over";
  thrower.lineWidth = line.width;
  thrower.lineCap = line.flat ? "butt" : "round";
  thrower.lineJoin = "round";
  thrower.setLineDash(line.dash);
  thrower.stroke();
  // Where a shadow would be seen on what throws it, or through its line, it is cut out, on a sheet of its own.
  const cut = (inside ? !of.within : of.seeThrough) ? sheetOf(1, w, h) : null;
  const on = cut ?? ctx;
  const [x, y] = cut ? [0, 0] : [left, top];
  // The sheet lies to the left of the canvas, so that only its shadow is seen.
  const away = w + Math.max(0, x) + 10;
  on.save();
  if (inside && of.within) {
    outlined(on, { segs: of.within });
    on.clip(of.evenOdd ? "evenodd" : "nonzero");
  }
  on.setTransform(1, 0, 0, 1, 0, 0);
  for (const s of [...shadows].reverse()) {
    on.shadowColor = s.color;
    on.shadowBlur = 2 * s.blur * scale;
    on.shadowOffsetX = away + s.x * scale;
    on.shadowOffsetY = s.y * scale;
    on.drawImage(thrower.canvas, 0, 0, w, h, x - away, y, w, h);
  }
  on.restore();
  if (!cut) return;
  cut.globalCompositeOperation = "destination-out";
  cut.drawImage(thrower.canvas, 0, 0, w, h, 0, 0, w, h);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(cut.canvas, 0, 0, w, h, left, top, w, h);
  ctx.restore();
}

/** Draws `shadows`, which all lie on one side of the outline, without a picture. */
export function drawShadows(ctx: Canvas2D, of: Caster, shadows: readonly Shadow[]): void {
  if (of.line) {
    drawLined(ctx, of, of.line, shadows);
    return;
  }
  for (const s of [...shadows].reverse()) drawShadow(ctx, of, s);
}

/** The outline of `of`, and what else its shadows go by, but not where it lies. */
function lookOf({ segs, box, line, within, evenOdd, seeThrough }: Caster, shadows: readonly Shadow[], angle: number): string {
  const outline = segs.map((seg) => (seg.op === "Z" ? "Z" : seg.op + seg.p.map((v, i) => Math.round((v - (i % 2 ? box.y : box.x)) * 100)).join()));
  return `${angle} ${evenOdd} ${seeThrough} ${JSON.stringify([shadows, line, !!within])} ${outline.join("")}`;
}

/** The pictures of one canvas. `begin` stands before a frame and `end` after it. */
export class ShadowPictures {
  /** By object and side, the one drawn longest ago first. */
  private readonly kept = new Map<string, Kept>();
  private pixels = 0;
  private frame = 0;
  private zooming = false;
  private spent = 0;
  private waiting = false;

  /** While `zooming`, pictures of another zoom are stretched and no new ones made. */
  begin(zooming: boolean): void {
    this.frame++;
    this.zooming = zooming;
    this.spent = 0;
    this.waiting = false;
  }

  /** Whether a picture is still to be made, for which there has to be another frame. */
  end(): boolean {
    return this.waiting;
  }

  /** How many pictures there are, and their pixels. */
  get size(): { pictures: number; pixels: number } {
    return { pictures: this.kept.size, pixels: this.pixels };
  }

  draw(ctx: CanvasRenderingContext2D, of: Caster, shadows: readonly Shadow[]): void {
    const inside = !!shadows[0].inside;
    const box = inside ? of.box : around(of.box, beyond(of) + reachOfShadows(shadows));
    const at = onCanvas(ctx, box);
    const { canvas } = ctx;
    if (at.x > canvas.width || at.y > canvas.height || at.x + at.w < 0 || at.y + at.h < 0) return;
    const { a, b, c, d, e, f } = ctx.getTransform();
    const scale = Math.hypot(a, b);
    const key = `${inside ? "in" : "out"} ${of.owner.id}`;
    const known = this.kept.get(key);
    const angle = Math.round(Math.atan2(b, a) * 1e5);
    const look = known?.owner === of.owner && known.look.startsWith(`${angle} `) ? known.look : lookOf(of, shadows, angle);
    const same = known?.look === look ? known : undefined;
    const corner = { x: a * of.box.x + c * of.box.y + e, y: b * of.box.x + d * of.box.y + f };
    let shown = same;
    if (!same || Math.abs(same.scale / scale - 1) > 1e-6) {
      const w = Math.ceil(at.w) + 2 * GAP;
      const h = Math.ceil(at.h) + 2 * GAP;
      const made = this.canMake(key, w * h) ? this.make(ctx, of, shadows, at, w, h) : null;
      if (made) {
        shown = { owner: of.owner, look, scale, picture: made, dx: at.x - GAP - corner.x, dy: at.y - GAP - corner.y, frame: this.frame };
        this.forget(key);
        this.pixels += w * h;
      } else if (!(this.zooming || this.waiting)) shown = undefined;
    }
    if (!shown) {
      drawShadows(ctx, of, shadows);
      return;
    }
    shown.owner = of.owner;
    shown.frame = this.frame;
    this.kept.delete(key);
    this.kept.set(key, shown);
    const by = scale / shown.scale;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(shown.picture, corner.x + shown.dx * by, corner.y + shown.dy * by, shown.picture.width * by, shown.picture.height * by);
    ctx.restore();
  }

  /** Whether a picture of `pixels` can be made now, after taking away those that were drawn neither in this
   * frame nor in the last: others can still be in view, and would push out each other in turn. */
  private canMake(key: string, pixels: number): boolean {
    if (this.zooming || pixels > LARGEST || typeof OffscreenCanvas !== "function") return false;
    if (this.spent > TIME) {
      this.waiting = true;
      return false;
    }
    const own = this.kept.get(key);
    const free = () => MOST_PIXELS - this.pixels + (own ? own.picture.width * own.picture.height : 0);
    for (const [other, { frame }] of this.kept) {
      if (free() >= pixels || frame >= this.frame - 1) break;
      if (other !== key) this.forget(other);
    }
    return free() >= pixels;
  }

  private make(ctx: CanvasRenderingContext2D, of: Caster, shadows: readonly Shadow[], at: Box, w: number, h: number): ImageBitmap {
    const start = performance.now();
    const sheet = new OffscreenCanvas(w, h);
    const c = sheet.getContext("2d")!;
    const m = ctx.getTransform();
    c.setTransform(m.a, m.b, m.c, m.d, m.e + GAP - at.x, m.f + GAP - at.y);
    drawShadows(c, of, shadows);
    // Not the canvas itself, which the browser copies each time it is drawn.
    const picture = sheet.transferToImageBitmap();
    this.spent += performance.now() - start;
    return picture;
  }

  private forget(key: string): void {
    const old = this.kept.get(key);
    if (!old) return;
    this.pixels -= old.picture.width * old.picture.height;
    old.picture.close();
    this.kept.delete(key);
  }
}
