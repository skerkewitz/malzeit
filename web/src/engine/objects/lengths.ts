// The lengths an object has besides its box and its points: line widths, text sizes, corner radii. Resizing leaves
// them, and scaling multiplies them (scale.ts, ADR-6J4X1K7F). Each type lists its own as `lengths`, by the property,
// so that a new property that is a length is one entry there. This file imports nothing: the modules with the limits import
// the types of objects, so the entries ask for them only when they are needed.

/** `V` is what it holds, `T` the type of object it belongs to. */
export interface Length<V, T = unknown> {
  /** The `value` of `o`, `by` times as large, within its limits. */
  times(value: V, by: number, o: T): V;
  /** What an object without the property has. */
  usual?: () => V;
}

export type Lengths<T> = { readonly [K in keyof T]?: Length<NonNullable<T[K]>, T> };

/** `value` times `by`, but not past `least` and `most`. One that is past them already stays there and does not jump
 * to the limit. */
export function timesWithin(value: number, by: number, least: number, most: number): number {
  return Math.min(Math.max(value, most), Math.max(Math.min(value, least), value * by));
}

/** A number between the two `limits` of the object, `usual` where the property is left out. */
export function within<T>(limits: (o: T) => readonly [least: number, most: number], usual?: () => number): Length<number, T> {
  return { times: (value, by, o) => timesWithin(value, by, ...limits(o)), ...(usual && { usual }) };
}
