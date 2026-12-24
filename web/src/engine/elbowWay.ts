// The way of an elbow round the two objects it connects, where its plain way would run through one
// of them (connectors spec, "An elbow goes round its objects"). It follows from the ends and the outlines alone,
// so every board derives the same. agent/malzeit-room/drawn.py has it as well (ADR-6J145SFH).
import { boxOf, pointInLoop, type Box } from "./box";

type Vec = { x: number; y: number };
type Axis = keyof Vec;
/** From where to where something reaches on each axis. */
type Area = Record<Axis, [number, number]>;

/** An end of an elbow as the way round the boxes needs it. */
export interface ElbowEnd {
  at: Vec;
  /** The direction it leaves in, a unit vector along an axis, and where it may turn first. */
  d: Vec;
  stub: Vec;
  /** The box to go round, null at a free end and where nothing is in the way. */
  box: Box | null;
  /** What the way keeps from that box, and the least it keeps where the two boxes are close. */
  margin: number;
  least: number;
}

/** Places nearer than this are the same. */
const SAME = 1e-6;
/** Ways whose lengths differ by less are as long, or rounding would choose between them. */
const AS_LONG = 1e-3;
/** How far inside an outline a line has to be to run through it. */
const DEEP = 1e-3;
/** Two boxes that are apart need no more. */
const MOST_TURNS = 7;
/** The four directions, each a quarter turn from the one before. */
const TURNS: readonly { axis: Axis; sign: 1 | -1 }[] = [
  { axis: "x", sign: 1 },
  { axis: "y", sign: 1 },
  { axis: "x", sign: -1 },
  { axis: "y", sign: -1 },
];

/** Whether the elbow along `way` runs through the inside of `loop`; along its edge is not through it. */
export function runsThrough(way: readonly number[], loop: number[]): boolean {
  const { x, y, w, h } = boxOf(loop);
  for (let i = 0; i + 3 < way.length; i += 2) {
    const [ax, ay, bx, by] = [way[i], way[i + 1], way[i + 2], way[i + 3]];
    const [left, right, top, bottom] = [Math.min(ax, bx), Math.max(ax, bx), Math.min(ay, by), Math.max(ay, by)];
    if (right <= x + DEEP || left >= x + w - DEEP || bottom <= y + DEEP || top >= y + h - DEEP) continue;
    const level = right - left >= bottom - top;
    const [line, from, to] = level ? [ay, left, right] : [ax, top, bottom];
    // Between two places where it meets the outline a segment is all inside or all outside.
    const cuts = [from, to];
    for (let k = 0; k < loop.length; k += 2) {
      const n = (k + 2) % loop.length;
      const [u, v, nu, nv] = level ? [loop[k], loop[k + 1], loop[n], loop[n + 1]] : [loop[k + 1], loop[k], loop[n + 1], loop[n]];
      if (v > line === nv > line) continue;
      const cut = u + ((line - v) / (nv - v)) * (nu - u);
      if (cut > from && cut < to) cuts.push(cut);
    }
    cuts.sort((p, q) => p - q);
    for (let k = 0; k + 1 < cuts.length; k++) {
      if (cuts[k + 1] - cuts[k] < DEEP) continue;
      const middle = (cuts[k] + cuts[k + 1]) / 2;
      if ([line - DEEP, line + DEEP].every((side) => (level ? pointInLoop(middle, side, loop) : pointInLoop(side, middle, loop)))) return true;
    }
  }
  return false;
}

const areaOf = ({ at, stub, box }: ElbowEnd): Area =>
  box
    ? { x: [box.x, box.x + box.w], y: [box.y, box.y + box.h] }
    : { x: [Math.min(at.x, stub.x), Math.max(at.x, stub.x)], y: [Math.min(at.y, stub.y), Math.max(at.y, stub.y)] };

const gapOn = (axis: Axis, p: Area, q: Area) => Math.max(q[axis][0] - p[axis][1], p[axis][0] - q[axis][1]);

/** The areas `raw` with the room the way keeps from each. Where they are too close for all of it, they share what is
 * between them, on the axis they are farther apart on. */
function withRoom(raw: readonly [Area, Area], ends: readonly [ElbowEnd, ElbowEnd], same: boolean): [Area, Area] {
  const margins = ends.map((e) => (e.box ? e.margin : 0));
  const grown = raw.map(({ x, y }, i): Area => ({ x: [x[0] - margins[i], x[1] + margins[i]], y: [y[0] - margins[i], y[1] + margins[i]] })) as [Area, Area];
  const axis = gapOn("x", ...raw) >= gapOn("y", ...raw) ? "x" : "y";
  const gap = gapOn(axis, ...raw);
  const wanted = margins[0] + margins[1];
  if (same || gap < 0 || gap >= wanted) return grown;
  const first = raw[0][axis][1] <= raw[1][axis][0] ? 0 : 1;
  for (const i of [0, 1]) {
    if (!ends[i].box) continue;
    const room = Math.max(ends[i].least, (margins[i] * gap) / wanted);
    if (i === first) grown[i][axis][1] = raw[i][axis][1] + room;
    else grown[i][axis][0] = raw[i][axis][0] - room;
  }
  return grown;
}

/** Whether the segment from `p` to `q`, along an axis, runs through the inside of `area`. */
const enters = (p: Vec, q: Vec, { x, y }: Area) =>
  Math.max(p.x, q.x) > x[0] + SAME && Math.min(p.x, q.x) < x[1] - SAME && Math.max(p.y, q.y) > y[0] + SAME && Math.min(p.y, q.y) < y[1] - SAME;

/** Where an end may turn first: beyond the room kept from its box. */
function firstTurn({ at, d, stub, box, least }: ElbowEnd, area: Area): Vec {
  if (!box) return stub;
  if (d.x !== 0) return { x: d.x > 0 ? Math.max(area.x[1], at.x + least) : Math.min(area.x[0], at.x - least), y: at.y };
  return { x: at.x, y: d.y > 0 ? Math.max(area.y[1], at.y + least) : Math.min(area.y[0], at.y - least) };
}

/** The places on `axis` where a way may turn, in order, and which of them is halfway between the areas, -1 for none. */
function linesOn(axis: Axis, a: Vec, b: Vec, areas: readonly [Area, Area], blocks: readonly Area[]): { places: number[]; halfway: number } {
  const [p, q] = [areas[0][axis], areas[1][axis]];
  const middle = gapOn(axis, ...areas) > SAME ? (Math.max(p[0], q[0]) + Math.min(p[1], q[1])) / 2 : null;
  const places: number[] = [];
  for (const v of [a[axis], b[axis], ...blocks.flatMap((block) => block[axis]), ...(middle === null ? [] : [middle])]) {
    if (indexOf(places, v) < 0) places.push(v);
  }
  places.sort((v, w) => v - w);
  return { places, halfway: middle === null ? -1 : indexOf(places, middle) };
}

const indexOf = (places: readonly number[], v: number) => places.findIndex((place) => Math.abs(place - v) < SAME);
const turnOf = (d: Vec) => TURNS.findIndex(({ axis, sign }) => d[axis] === sign);

/** A way as far as a crossing of the grid. */
interface Reached {
  i: number;
  j: number;
  turn: number;
  length: number;
  /** How many of its segments do not run halfway between the boxes. */
  aside: number;
  before: Reached | null;
}

const isBetter = (p: Reached, q: Reached | undefined) => !q || p.length < q.length - AS_LONG || (p.length < q.length + AS_LONG && p.aside < q.aside);

/**
 * The corners of the way from `start` to `end` that leaves both boxes outwards and runs through neither: the one with
 * the fewest turns, of these the shortest, of these the one halfway between the boxes, and else the first in a
 * fixed order. Null where there is no room: the boxes overlap, or one is in the way of the other's end. `same` when
 * both ends stick to one object.
 */
export function wayRound(start: ElbowEnd, end: ElbowEnd, same: boolean): Vec[] | null {
  const ends = [start, end] as const;
  const raw: [Area, Area] = [areaOf(start), areaOf(end)];
  if (!same && start.box && end.box && gapOn("x", ...raw) < 0 && gapOn("y", ...raw) < 0) return null;
  const areas = withRoom(raw, ends, same);
  const [a, b] = [firstTurn(start, areas[0]), firstTurn(end, areas[1])];
  if (!same && ((end.box && enters(start.at, a, areas[1])) || (start.box && enters(end.at, b, areas[0])))) return null;
  const blocks = areas.filter((_, i) => ends[i].box);

  // The way turns only on the lines through its first turns, beside the boxes and halfway between them.
  const lines = { x: linesOn("x", a, b, areas, blocks), y: linesOn("y", a, b, areas, blocks) };
  const [xs, ys] = [lines.x.places, lines.y.places];
  const count = xs.length * ys.length * TURNS.length;
  const keyOf = (i: number, j: number, turn: number) => (i * ys.length + j) * TURNS.length + turn;
  const placeOf = (r: Reached): Vec => ({ x: xs[r.i], y: ys[r.j] });

  /** Goes on from `from` in the direction `turn` as far as nothing is in the way, into the ways of as many turns. */
  const run = (from: Reached, turn: number, into: (Reached | undefined)[], done: Uint8Array) => {
    const { axis, sign } = TURNS[turn];
    const level = axis === "x";
    const aside = from.aside + ((level ? from.j === lines.y.halfway : from.i === lines.x.halfway) ? 0 : 1);
    const first = placeOf(from);
    let at = first;
    for (let [i, j] = [from.i, from.j]; ; ) {
      if (level) i += sign;
      else j += sign;
      if (i < 0 || j < 0 || i >= xs.length || j >= ys.length) return;
      const next = { x: xs[i], y: ys[j] };
      for (const block of blocks) if (enters(at, next, block)) return;
      const key = keyOf(i, j, turn);
      const reached = { i, j, turn, aside, length: from.length + Math.abs(next.x - first.x) + Math.abs(next.y - first.y), before: from };
      if (!done[key] && isBetter(reached, into[key])) into[key] = reached;
      at = next;
    }
  };

  const goal = { i: indexOf(xs, b.x), j: indexOf(ys, b.y) };
  const arriving = turnOf({ x: -end.d.x, y: -end.d.y });
  const first: Reached = { i: indexOf(xs, a.x), j: indexOf(ys, a.y), turn: turnOf(start.d), length: 0, aside: 0, before: null };
  let earlier: (Reached | undefined)[] = [];
  let now: (Reached | undefined)[] = new Array(count);
  const done = new Uint8Array(count);
  now[keyOf(first.i, first.j, first.turn)] = first;
  run(first, first.turn, now, done);
  for (let turns = 0; turns <= MOST_TURNS; turns++) {
    // At its goal the way runs on into the object, or makes its last turn there.
    let best = now[keyOf(goal.i, goal.j, arriving)];
    for (const quarter of [1, 3]) {
      const beside = earlier[keyOf(goal.i, goal.j, (arriving + quarter) % 4)];
      if (beside && isBetter({ ...beside, aside: beside.aside + 1 }, best)) best = beside;
    }
    if (best) {
      const way = [end.at];
      for (let r: Reached | null = best; r; r = r.before) way.push(placeOf(r));
      return [...way, start.at].reverse();
    }
    const next: (Reached | undefined)[] = new Array(count);
    for (let key = 0; key < count; key++) if (now[key]) done[key] = 1;
    for (let key = 0; key < count; key++) {
      const reached = now[key];
      if (!reached) continue;
      run(reached, (reached.turn + 1) % 4, next, done);
      run(reached, (reached.turn + 3) % 4, next, done);
    }
    [earlier, now] = [now, next];
  }
  return null;
}
