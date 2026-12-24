// What lies over the board, for what has to keep clear of it (page-layout spec): the bands at the top
// and bottom, and the quick bars and lines of keys, which a notice gives way to. App.svelte keeps the
// top band in step with the toolbar.
import { SvelteMap } from "svelte/reactivity";
import { BANDS, type Bands, type Rect } from "./placement";

/** What the toolbar at the top and the zoom at the bottom take now. */
export const bands: Bands = $state({ ...BANDS });

const taken = new SvelteMap<object, Rect>();

/** Where the quick bars and the lines of keys are, on the board. */
export const takenPlaces = (): Rect[] => [...taken.values()];

/** Reports the place of a component as taken, as long as it is there; null while it does not show.
 * Call it while the component is made. */
export function takesPlace(rect: () => Rect | null): void {
  const key = {};
  $effect(() => {
    const now = rect();
    // Without a size it is not laid out yet.
    if (now?.w) taken.set(key, now);
    else taken.delete(key);
  });
  $effect(() => () => void taken.delete(key));
}
