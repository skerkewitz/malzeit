// The trail of the laser pointer (laser-pointer spec, ADR-6J41JTXY): points with the time each was drawn, which fade by
// themselves. It is never on the board: the board, files, exports, the history and the pictures of agents know nothing
// of it. Times are those of performance.now(), in milliseconds.
import type { Point } from "./tools/tool";
import type { View } from "./types";

/** How long the end of a trail stays once the button is up, before it fades. */
export const HOLD = 1000;
/** How long a point stays while the button is held, so that a circle is seen whole when it closes. */
export const HELD = 3000;
/** How long fading takes. */
export const FADE = 1000;
/** After this time a point is gone, whatever happened to its trail. */
const LIFE = HELD + FADE;
/** The colour of the trail of a person who is in no room. */
export const LASER_RED = "#f0142f";
/** How wide a trail is, in screen pixels. */
const WIDTH = 6;
/** The part of its width that is left when it is gone. */
const THINNEST = 0.4;
/** In how many steps a trail fades: neighbouring points in the same step are drawn as one line. */
const STEPS = 20;
/** The longest time that the points of one move are spread over. */
const MOVE = 16;

/** The most points and pieces of trails in one message; the server refuses more (rooms.py, MAX_TRAIL_POINTS and
 * MAX_TRAILS). What is left over goes with the next one. */
export const MAX_TRAIL_POINTS = 500;
export const MAX_TRAILS = 8;

interface TrailPoint extends Point {
  at: number;
}

export interface Trail {
  id: number;
  points: TrailPoint[];
  /** When the button came up, or null while it is held. */
  ended: number | null;
}

/** What was added to a trail since the last message, as a room's message carries it. */
export interface TrailPiece {
  id: number;
  /** x, y and age of each point after the other; the age is in milliseconds when the message goes, so that clocks
   * that differ do not matter. */
  points: number[];
  /** The button came up. */
  ended?: true;
  /** Escape gave it up: it goes at once. */
  dropped?: true;
}

/** How much of the point of `trail` drawn at `at` is left: 1 before it fades, 0 once it is gone. When the button comes
 * up, the time a point still has is shortened in proportion, so that nothing jumps and the start goes before the end. */
export function strengthAt(trail: Pick<Trail, "ended">, at: number, now: number): number {
  const { ended } = trail;
  const fades = ended === null ? at + HELD : Math.min(at + HELD, ended + HOLD * (1 - (ended - at) / HELD));
  return Math.min(1, Math.max(0, 1 - (now - fades) / FADE));
}

/** The trails of one person. */
export class Trails {
  private trails: Trail[] = [];

  /** Adds `points` to the trail `id`, which begins when there is none. */
  extend(id: number, points: readonly TrailPoint[]): void {
    const trail = this.trails.find((t) => t.id === id);
    if (trail) trail.points.push(...points);
    else if (points.length) this.trails.push({ id, points: [...points], ended: null });
  }

  end(id: number, now: number): void {
    const trail = this.trails.find((t) => t.id === id);
    if (trail) trail.ended ??= now;
  }

  drop(id: number): void {
    this.trails = this.trails.filter((t) => t.id !== id);
  }

  /** The trails that can still be seen, without what is gone of them. */
  visible(now: number): readonly Trail[] {
    for (const trail of this.trails) {
      const first = trail.points.findIndex((p) => strengthAt(trail, p.at, now) > 0);
      trail.points.splice(0, first < 0 ? trail.points.length : first);
    }
    this.trails = this.trails.filter((t) => t.points.length > 0);
    return this.trails;
  }

  /** Takes what a message says of this person's trails; what is not a piece of one is left out. */
  receive(pieces: unknown, now: number): void {
    // A page in the background draws nothing, and so has to forget here.
    this.visible(now);
    if (!Array.isArray(pieces)) return;
    for (const piece of pieces.filter(isPiece)) {
      let last = this.trails.find((t) => t.id === piece.id)?.points.at(-1)?.at ?? -Infinity;
      const points: TrailPoint[] = [];
      for (let i = 0; i + 2 < piece.points.length; i += 3) {
        // A message that was faster than the one before it does not make a trail run backwards.
        last = Math.max(last, now - Math.max(0, piece.points[i + 2]!));
        points.push({ x: piece.points[i]!, y: piece.points[i + 1]!, at: last });
      }
      this.extend(piece.id, points);
      if (piece.ended) this.end(piece.id, now);
      if (piece.dropped) this.drop(piece.id);
    }
  }
}

function isPiece(v: unknown): v is TrailPiece {
  if (typeof v !== "object" || v === null) return false;
  const p = v as Record<string, unknown>;
  return typeof p.id === "number" && Array.isArray(p.points) && p.points.every((n) => typeof n === "number" && Number.isFinite(n));
}

/** What the others have not been sent yet of a trail, and when something was last added to it. */
interface Unsent extends Omit<TrailPiece, "points"> {
  points: TrailPoint[];
  touched: number;
}

/** The user's own trails, and what of them the others in a room have not been sent yet. */
export class OwnTrails {
  readonly shown = new Trails();
  private unsent: Unsent[] = [];
  private id = 0;
  private last = 0;

  begin(p: Point, now: number): void {
    this.id++;
    this.last = now;
    this.append([{ ...p, at: now }], now);
  }

  /** Adds the points of one move of the pointer, which the browser put together. */
  add(points: readonly Point[], now: number): void {
    const from = Math.max(this.last, now - MOVE);
    this.last = now;
    this.append(points.map((p, i) => ({ ...p, at: from + ((now - from) * (i + 1)) / points.length })), now);
  }

  end(now: number): void {
    this.shown.end(this.id, now);
    this.pending(now).ended = true;
  }

  drop(now: number): void {
    this.shown.drop(this.id);
    const pending = this.pending(now);
    pending.points = [];
    pending.dropped = true;
  }

  /** What to send now, which then counts as sent: no more than a message may hold, and nothing that is gone. */
  take(now: number): TrailPiece[] {
    this.forget(now);
    const pieces: TrailPiece[] = [];
    let room = MAX_TRAIL_POINTS;
    while (this.unsent.length && room > 0 && pieces.length < MAX_TRAILS) {
      const { touched: _, points, ...rest } = this.unsent[0]!;
      const sent = points.splice(0, room);
      room -= sent.length;
      const numbers = sent.flatMap((p) => [hundredth(p.x), hundredth(p.y), Math.max(0, Math.round(now - p.at))]);
      if (points.length) pieces.push({ id: rest.id, points: numbers });
      else {
        pieces.push({ ...rest, points: numbers });
        this.unsent.shift();
      }
    }
    return pieces;
  }

  private append(points: TrailPoint[], now: number): void {
    this.shown.extend(this.id, points);
    this.pending(now).points.push(...points);
    // Without a room nobody takes them.
    this.forget(now);
  }

  private pending(now: number): Unsent {
    let last = this.unsent.at(-1);
    if (last?.id !== this.id) this.unsent.push((last = { id: this.id, points: [], touched: now }));
    last.touched = now;
    return last;
  }

  private forget(now: number): void {
    this.unsent = this.unsent.filter((u) => now - u.touched < LIFE);
    for (const u of this.unsent) {
      const first = u.points.findIndex((p) => now - p.at < LIFE);
      u.points.splice(0, first < 0 ? u.points.length : first);
    }
  }
}

const hundredth = (v: number): number => Math.round(v * 100) / 100;

/** Draws `trail` as it is at `now` on a context that maps CSS pixels and holds nothing but trails: where a line crosses
 * itself, the newer part takes the place of the older one, so that nothing looks darker there. */
export function drawTrail(ctx: CanvasRenderingContext2D, { points, ended }: Trail, now: number, view: View, color: string): void {
  const at = points.map((p) => ({ x: (p.x - view.x) * view.zoom, y: (p.y - view.y) * view.zoom }));
  const middle = (i: number) => ({ x: (at[i]!.x + at[i + 1]!.x) / 2, y: (at[i]!.y + at[i + 1]!.y) / 2 });
  const steps = points.map((p) => Math.ceil(strengthAt({ ended }, p.at, now) * STEPS));
  ctx.save();
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.strokeStyle = color;
  for (let from = 0, to; from < at.length; from = to + 1) {
    to = from;
    while (to + 1 < at.length && steps[to + 1] === steps[from]) to++;
    const left = steps[from]! / STEPS;
    if (left === 0) continue;
    ctx.beginPath();
    const start = from > 0 ? middle(from - 1) : at[0]!;
    ctx.moveTo(start.x, start.y);
    for (let i = from; i <= to; i++) {
      const next = i + 1 < at.length ? middle(i) : at[i]!;
      ctx.quadraticCurveTo(at[i]!.x, at[i]!.y, next.x, next.y);
    }
    ctx.lineWidth = WIDTH * (THINNEST + (1 - THINNEST) * left);
    ctx.globalCompositeOperation = "destination-out";
    ctx.globalAlpha = 1;
    ctx.stroke();
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = left;
    ctx.stroke();
  }
  ctx.restore();
}
