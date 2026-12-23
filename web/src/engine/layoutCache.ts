// Layouts of text kept per object, as a changed object is a new one. They hold until a font arrives
// that they were measured without (fonts.ts); then all of them are made again.

/** What a cache of layouts needs of a WeakMap. */
export interface LayoutCache<K extends object, V> {
  get(key: K): V | undefined;
  set(key: K, value: V): void;
}

const resets: (() => void)[] = [];

/** A cache that forgetLayouts() empties; one per kind of layout, made once with its module. */
export function layoutCache<K extends object, V>(): LayoutCache<K, V> {
  let kept = new WeakMap<K, V>();
  resets.push(() => (kept = new WeakMap()));
  return {
    get: (key) => kept.get(key),
    set: (key, value) => void kept.set(key, value),
  };
}

export function forgetLayouts(): void {
  for (const reset of resets) reset();
}
