// Recognizes lines, arrows, lines with corners, rectangles and ellipses in pen strokes, and arrow heads drawn as a
// stroke of their own (shape-recognition spec; design.md, "A geometric recognizer of our own").
// Works on the stroke's points in canvas units; tolerances that matter on screen are in screen
// pixels and divided by the zoom.

export interface RecognitionSettings {
  /** A stroke whose box is smaller than this many screen pixels on both sides is no shape. */
  minSize: number;
  /** A stroke is closed when its end comes this near its first quarter, as a share of its length. */
  closeGap: number;
  /** A line strays from the line between its ends by at most this share of its length. */
  straightness: number;
  /** A rectangle's points lie this near its outline on average, as a share of half its smaller side. */
  rectError: number;
  /** An ellipse's points lie this near it on average, as a share of its radius. */
  ellipseError: number;
  /** A closed stroke is at most this many times as long as the outline it is fitted to. */
  maxLoop: number;
  /** A head is at most this long, as a share of its arrow's shaft. */
  headShare: number;
  /** A head drawn second has its point this many screen pixels from the line's end at most. */
  headReach: number;
  /** The angle between a head's two sides, in degrees, at least and at most. */
  headMinAngle: number;
  headMaxAngle: number;
  /** A line with corners has at most this many corners. */
  maxCorners: number;
  /** Each straight run of a line with corners is at least this long, as a share of the stroke. */
  minRun: number;
  /** Where a line with corners turns by less than this, in degrees, it runs on without a corner. */
  minTurn: number;
}

// Starting points for the prototype; the owner settles them (task 1.3).
export const DEFAULT_RECOGNITION: RecognitionSettings = {
  minSize: 24,
  closeGap: 0.15,
  straightness: 0.06,
  rectError: 0.12,
  ellipseError: 0.1,
  maxLoop: 1.5,
  headShare: 0.5,
  headReach: 24,
  headMinAngle: 20,
  headMaxAngle: 130,
  maxCorners: 4,
  minRun: 0.125,
  minTurn: 30,
};

/** How far each setting may be turned in the tuning panel. */
export const RECOGNITION_LIMITS: Record<keyof RecognitionSettings, { min: number; max: number; step: number }> = {
  minSize: { min: 0, max: 100, step: 2 },
  closeGap: { min: 0.02, max: 0.5, step: 0.01 },
  straightness: { min: 0.01, max: 0.3, step: 0.01 },
  rectError: { min: 0.01, max: 0.4, step: 0.01 },
  ellipseError: { min: 0.01, max: 0.4, step: 0.01 },
  maxLoop: { min: 1, max: 3, step: 0.05 },
  headShare: { min: 0.1, max: 1, step: 0.05 },
  headReach: { min: 4, max: 80, step: 2 },
  headMinAngle: { min: 0, max: 90, step: 5 },
  headMaxAngle: { min: 60, max: 180, step: 5 },
  maxCorners: { min: 0, max: 8, step: 1 },
  minRun: { min: 0.02, max: 0.5, step: 0.01 },
  minTurn: { min: 5, max: 90, step: 5 },
};

/** A line with corners turns back by at most this, in degrees: more is a scribble. */
const MAX_TURN = 150;
/** A closed stroke whose corners all turn by at least this, in degrees, is a line with corners
 * before it is an ellipse. */
const SHARP_TURN = 60;

export type Recognized =
  | { type: "line" | "arrow"; x1: number; y1: number; x2: number; y2: number }
  /** A line from its first point through its corners to its last (issue #120). */
  | { type: "corners"; points: [number, number][] }
  | { type: "rect" | "ellipse"; x: number; y: number; w: number; h: number };

export interface Segment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** The control points of a line with corners, as connectors keep them (ADR-6HRZN130). */
  via?: readonly { t: number; dx: number; dy: number }[];
}

type P = [number, number];

function pairs(points: readonly number[]): P[] {
  const out: P[] = [];
  for (let i = 0; i + 1 < points.length; i += 2) out.push([points[i], points[i + 1]]);
  return out;
}

const dist = (a: P, b: P): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

function pathLength(ps: readonly P[]): number {
  let length = 0;
  for (let i = 1; i < ps.length; i++) length += dist(ps[i - 1], ps[i]);
  return length;
}

/** The largest distance of a point from the line through a and b. */
function maxDeviation(ps: readonly P[], a: P, b: P): number {
  const length = dist(a, b);
  if (length === 0) return Math.max(0, ...ps.map((p) => dist(p, a)));
  let worst = 0;
  for (const p of ps) worst = Math.max(worst, Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / length);
  return worst;
}

/** Whether the points run straight from their first to their last. */
function straight(ps: readonly P[], tolerance: number): boolean {
  const a = ps[0];
  const b = ps[ps.length - 1];
  const chord = dist(a, b);
  if (chord === 0) return false;
  return maxDeviation(ps, a, b) <= tolerance * chord && pathLength(ps) <= chord * (1 + 2 * tolerance + 0.05);
}

function box(ps: readonly P[]): { x: number; y: number; w: number; h: number } {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of ps) {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}

/** Whether the stroke's end comes back near its first quarter. */
function closed(ps: readonly P[], length: number, s: RecognitionSettings): boolean {
  const end = ps[ps.length - 1];
  let walked = 0;
  for (let i = 0; i < ps.length - 1; i++) {
    if (i > 0) walked += dist(ps[i - 1], ps[i]);
    if (walked > length / 4) break;
    if (dist(end, ps[i]) <= s.closeGap * length) return true;
  }
  return false;
}

function closedShape(ps: readonly P[], length: number, zoom: number, s: RecognitionSettings): Recognized | null {
  const rect = fitted(ps, length, s, "rect");
  if (rect) return rect;
  // A box drawn with leaning sides can lie close enough to an ellipse; its sharp corners tell it
  // from one, whose turns are gentle wherever it is cut into straight runs.
  const lined = cornered(ps, length, zoom, s);
  if (lined && lined.type === "corners" && sharpestTurn(lined.points) >= SHARP_TURN) return lined;
  return fitted(ps, length, s, "ellipse") ?? lined;
}

/** The smallest turn at a corner of a line through `points`, in degrees. */
function sharpestTurn(points: readonly P[]): number {
  let least = 180;
  for (let i = 1; i + 1 < points.length; i++) least = Math.min(least, turn(points[i - 1], points[i], points[i + 1]));
  return least;
}

/** `ps` as a rectangle or an ellipse filling the box it spans, when it fits that shape and fits
 * it better than the other. */
function fitted(ps: readonly P[], length: number, s: RecognitionSettings, wanted: "rect" | "ellipse"): Recognized | null {
  const b = box(ps);
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const rx = b.w / 2;
  const ry = b.h / 2;
  let rect = 0;
  let ellipse = 0;
  for (const [x, y] of ps) {
    // Distance to the nearest side of the box, against half the smaller side.
    rect += Math.min(x - b.x, b.x + b.w - x, y - b.y, b.y + b.h - y) / Math.min(rx, ry);
    // How far the point is from the ellipse in the box, against its radius in that direction.
    ellipse += Math.abs(Math.hypot((x - cx) / rx, (y - cy) / ry) - 1);
  }
  rect /= ps.length;
  ellipse /= ps.length;
  const rectFits = rect <= s.rectError && length <= s.maxLoop * 2 * (b.w + b.h);
  const ellipseFits = ellipse <= s.ellipseError && length <= s.maxLoop * Math.PI * (rx + ry);
  if (!rectFits && !ellipseFits) return null;
  // A circle lies about 0.1 from its box's outline and a square about 0.15 from its ellipse, so
  // the errors are compared as shares of their thresholds.
  const type = rectFits && (!ellipseFits || rect / s.rectError <= ellipse / s.ellipseError) ? "rect" : "ellipse";
  return type === wanted ? { type, ...b } : null;
}

/** An arrow drawn in one stroke: a straight shaft to its farthest point, then a head there. */
function oneStrokeArrow(ps: readonly P[], s: RecognitionSettings): Recognized | null {
  const start = ps[0];
  let tip = 0;
  for (let i = 1; i < ps.length; i++) if (dist(start, ps[i]) > dist(start, ps[tip])) tip = i;
  // The shaft ends where the stroke, near the tip, first stops moving away from the start: the
  // smoothing rounds the turn into the head, so the farthest point may lie on the way back.
  const far = dist(start, ps[tip]);
  let turn = 0;
  while (turn < tip && !(dist(start, ps[turn]) >= 0.9 * far && dist(start, ps[turn + 1]) < dist(start, ps[turn]))) turn++;
  const shaft = ps.slice(0, turn + 1);
  const head = ps.slice(turn);
  if (shaft.length < 2 || head.length < 3 || !straight(shaft, s.straightness)) return null;
  const T = ps[tip];
  const shaftLength = dist(start, T);
  const ux = (T[0] - start[0]) / shaftLength;
  const uy = (T[1] - start[1]) / shaftLength;
  const size = Math.max(...head.map((p) => dist(p, T)));
  if (size > s.headShare * shaftLength || size < 0.05 * shaftLength) return null;
  let left = 0;
  let right = 0;
  for (const p of head) {
    const along = (p[0] - T[0]) * ux + (p[1] - T[1]) * uy;
    const across = (p[0] - T[0]) * -uy + (p[1] - T[1]) * ux;
    if (along > 0.2 * size) return null;
    left = Math.max(left, across);
    right = Math.min(right, across);
  }
  // Both sides of the head, not a hook to one side.
  if (left < 0.25 * size || -right < 0.25 * size) return null;
  return { type: "arrow", x1: start[0], y1: start[1], x2: T[0], y2: T[1] };
}

/** The indices of the points Ramer–Douglas–Peucker keeps of `ps` at `tolerance`. */
function simplified(ps: readonly P[], tolerance: number): number[] {
  const keep = new Set([0, ps.length - 1]);
  const stack: [number, number][] = [[0, ps.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    let worst = -1;
    let at = -1;
    for (let i = a + 1; i < b; i++) {
      const d = maxDeviation([ps[i]], ps[a], ps[b]);
      if (d > worst) {
        worst = d;
        at = i;
      }
    }
    if (at >= 0 && worst > tolerance) {
      keep.add(at);
      stack.push([a, at], [at, b]);
    }
  }
  return [...keep].sort((x, y) => x - y);
}

/** How far the way turns at b, coming from a and going on to c, in degrees. */
function turn(a: P, b: P, c: P): number {
  const ux = b[0] - a[0];
  const uy = b[1] - a[1];
  const vx = c[0] - b[0];
  const vy = c[1] - b[1];
  const cos = (ux * vx + uy * vy) / (Math.hypot(ux, uy) * Math.hypot(vx, vy) || 1);
  return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
}

/** The line that fits the middle of `ps` best: a point on it and its direction. */
function fitLine(ps: readonly P[]): { p: P; d: P } {
  const from = Math.floor(ps.length * 0.2);
  const to = Math.max(from + 2, Math.ceil(ps.length * 0.8));
  const middle = ps.slice(from, to);
  const n = middle.length;
  const mx = middle.reduce((sum, p) => sum + p[0], 0) / n;
  const my = middle.reduce((sum, p) => sum + p[1], 0) / n;
  let xx = 0;
  let xy = 0;
  let yy = 0;
  for (const [x, y] of middle) {
    xx += (x - mx) ** 2;
    xy += (x - mx) * (y - my);
    yy += (y - my) ** 2;
  }
  const angle = Math.atan2(2 * xy, xx - yy) / 2;
  return { p: [mx, my], d: [Math.cos(angle), Math.sin(angle)] };
}

/** Where two fitted lines cross, or null when they run nearly parallel. */
function crossingOf(a: { p: P; d: P }, b: { p: P; d: P }): P | null {
  const denominator = a.d[0] * b.d[1] - a.d[1] * b.d[0];
  if (Math.abs(denominator) < 1e-6) return null;
  const t = ((b.p[0] - a.p[0]) * b.d[1] - (b.p[1] - a.p[1]) * b.d[0]) / denominator;
  return [a.p[0] + a.d[0] * t, a.p[1] + a.d[1] * t];
}

function projected(p: P, line: { p: P; d: P }): P {
  const t = (p[0] - line.p[0]) * line.d[0] + (p[1] - line.p[1]) * line.d[1];
  return [line.p[0] + line.d[0] * t, line.p[1] + line.d[1] * t];
}

/** A stroke of a few straight runs with clear corners, open or closed: the line from its first
 * point through its corners to its last, each run straightened (shape-recognition spec, "Lines
 * with corners"). Null for a stroke with a curved run, too many corners, a run too short, or a
 * turn so sharp that it doubles back. */
function cornered(ps: readonly P[], length: number, zoom: number, s: RecognitionSettings): Recognized | null {
  if (s.maxCorners < 1 || ps.length < 6) return null;
  const b = box(ps);
  let keep = simplified(ps, s.straightness * Math.max(b.w, b.h));
  // Corners where the way hardly turns are no corners.
  for (let changed = true; changed && keep.length > 2; ) {
    changed = false;
    for (let k = 1; k + 1 < keep.length; k++) {
      if (turn(ps[keep[k - 1]], ps[keep[k]], ps[keep[k + 1]]) < s.minTurn) {
        keep = [...keep.slice(0, k), ...keep.slice(k + 1)];
        changed = true;
        break;
      }
    }
  }
  const corners = keep.length - 2;
  if (corners < 1 || corners > s.maxCorners) return null;
  const runs: P[][] = [];
  for (let k = 0; k + 1 < keep.length; k++) {
    const run = ps.slice(keep[k], keep[k + 1] + 1);
    // The smoothing rounds each corner, so the ends of a run are left out of its straightness.
    const trim = Math.floor(run.length * 0.1);
    const middle = run.slice(trim, run.length - trim);
    // Runs shorter than twice a shape's smallest size on screen are handwriting, a tick or a
    // head drawn on its own.
    const runLength = pathLength(run);
    if (runLength < s.minRun * length || runLength * zoom < 2 * s.minSize || middle.length < 2 || !straight(middle, s.straightness)) return null;
    if (k > 0 && turn(ps[keep[k - 1]], ps[keep[k]], ps[keep[k + 1]]) > MAX_TURN) return null;
    runs.push(run);
  }
  // Each run straightened along the line that fits it, the corners where neighbours cross.
  const lines = runs.map(fitLine);
  const points: P[] = [projected(ps[0], lines[0])];
  for (let k = 1; k < lines.length; k++) {
    const corner = ps[keep[k]];
    const crossing = crossingOf(lines[k - 1], lines[k]);
    // A crossing far from the stroke's own corner means the fit went astray; keep the stroke's.
    points.push(crossing && dist(crossing, corner) <= 0.25 * Math.min(pathLength(runs[k - 1]), pathLength(runs[k])) ? crossing : corner);
  }
  points.push(projected(ps[ps.length - 1], lines[lines.length - 1]));
  return { type: "corners", points };
}

/** The shape a stroke looks like, or null. */
export function recognize(points: readonly number[], zoom: number, s: RecognitionSettings = DEFAULT_RECOGNITION): Recognized | null {
  const ps = pairs(points);
  if (ps.length < 2) return null;
  const b = box(ps);
  if (Math.max(b.w, b.h) * zoom < s.minSize) return null;
  const length = pathLength(ps);
  if (ps.length >= 8 && closed(ps, length, s)) {
    if (Math.min(b.w, b.h) * zoom < s.minSize / 2) return null;
    // A closed stroke that is no rectangle or ellipse may still be a line with corners, such as
    // a box drawn with leaning sides; its gap stays.
    return closedShape(ps, length, zoom, s);
  }
  const a = ps[0];
  const z = ps[ps.length - 1];
  if (straight(ps, s.straightness)) return { type: "line", x1: a[0], y1: a[1], x2: z[0], y2: z[1] };
  return oneStrokeArrow(ps, s) ?? cornered(ps, length, zoom, s);
}

/** The end of `line` that `points`, drawn as an arrow head, points at; null when they are no
 * head of it: a V whose point is near one end and which opens back along the segment of the
 * line at that end. */
export function headEnd(points: readonly number[], line: Segment, zoom: number, s: RecognitionSettings = DEFAULT_RECOGNITION): "start" | "end" | null {
  const ps = pairs(points);
  if (ps.length < 3) return null;
  const first = ps[0];
  const last = ps[ps.length - 1];
  // The point of the V: the one farthest from the line between the stroke's ends.
  let vertex = 1;
  let far = -1;
  for (let i = 1; i < ps.length - 1; i++) {
    const d = maxDeviation([ps[i]], first, last);
    if (d > far) {
      far = d;
      vertex = i;
    }
  }
  const V = ps[vertex];
  const armA = ps.slice(0, vertex + 1);
  const armB = ps.slice(vertex);
  const lengthA = dist(first, V);
  const lengthB = dist(last, V);
  if (lengthA === 0 || lengthB === 0) return null;
  if (maxDeviation(armA, first, V) > 0.25 * lengthA || maxDeviation(armB, V, last) > 0.25 * lengthB) return null;
  if (lengthA > 2.5 * lengthB || lengthB > 2.5 * lengthA) return null;
  const ax = (first[0] - V[0]) / lengthA;
  const ay = (first[1] - V[1]) / lengthA;
  const bx = (last[0] - V[0]) / lengthB;
  const by = (last[1] - V[1]) / lengthB;
  const angle = (Math.acos(Math.max(-1, Math.min(1, ax * bx + ay * by))) * 180) / Math.PI;
  if (angle < s.headMinAngle || angle > s.headMaxAngle) return null;
  // The node next to each end: its nearest control point, or the other end.
  const corners: P[] = (line.via ?? []).map((v) => [line.x1 + v.t * (line.x2 - line.x1) + v.dx, line.y1 + v.t * (line.y2 - line.y1) + v.dy]);
  const ends: ["start" | "end", P, P][] = [
    ["end", [line.x2, line.y2], corners[corners.length - 1] ?? [line.x1, line.y1]],
    ["start", [line.x1, line.y1], corners[0] ?? [line.x2, line.y2]],
  ];
  let best: "start" | "end" | null = null;
  let bestDistance = Infinity;
  for (const [which, end, other] of ends) {
    const d = dist(V, end);
    if (d * zoom > s.headReach || d >= bestDistance) continue;
    const segmentLength = dist(end, other);
    if (segmentLength === 0 || Math.max(lengthA, lengthB) > s.headShare * segmentLength) continue;
    // The V opens back along the line, towards its other end.
    const mx = ax + bx;
    const my = ay + by;
    const m = Math.hypot(mx, my);
    const ox = other[0] - end[0];
    const oy = other[1] - end[1];
    if (m === 0 || (mx * ox + my * oy) / (m * Math.hypot(ox, oy)) < Math.cos(Math.PI / 4)) continue;
    best = which;
    bestDistance = d;
  }
  return best;
}
