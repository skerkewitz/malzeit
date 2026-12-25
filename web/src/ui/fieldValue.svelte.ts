// What a field for a number shows while nobody types in it (inspector spec, "Settings follow a drag"). Apart from
// typedField.ts, as effects need a file that Svelte compiles.

/** Keeps `field` at what `shown` gives, whenever that changes, except while something is `typed` in it. For use in an
 * attachment. */
export function keepShown(field: HTMLInputElement | HTMLTextAreaElement, shown: () => string, typed: () => boolean): void {
  $effect(() => {
    const value = shown();
    if (!typed() && field.value !== value) field.value = value;
  });
}
