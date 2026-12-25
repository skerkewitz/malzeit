// What a field shows while nobody types in it (inspector spec, "Settings follow a drag"). Apart from
// typedField.ts, as effects need a file that Svelte compiles.

/** Whether a number is being typed that is no change yet, for what must not move meanwhile (inspector spec, "The page
 * stays while a number is typed"). */
export const typing = $state({ number: false });

type Field = HTMLInputElement | HTMLTextAreaElement;

/** Gives `field` another value, and keeps what is selected in it selected, for the next key to replace: a new value
 * alone puts the cursor behind it, and a digit typed over the 8 of a moment ago made 83 of it. */
export function setShown(field: Field, value: string): void {
  const changes = field.value !== value;
  // A field for a number does not say what is selected, so there the whole number is.
  const all = field.selectionStart === null || (field.selectionStart === 0 && field.selectionEnd === field.value.length);
  // Also the same value: a lone "-" in a field for a number counts as empty, and goes with it.
  field.value = value;
  if (changes && all && document.activeElement === field) field.select();
}

/** Keeps `field` at what `shown` gives, whenever that changes, except while something is `typed` in it. For use in an
 * attachment. */
export function keepShown(field: Field, shown: () => string, typed: () => boolean): void {
  $effect(() => {
    const value = shown();
    if (!typed()) setShown(field, value);
  });
}
