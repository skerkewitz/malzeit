// What lies over the board, for what has to keep clear of it (page-layout spec): the bands at the top
// and bottom, and the quick bars and lines of keys, which a notice and the message about a lost connection
// give way to, and that message, which a notice gives way to as well, and the overview map and the panel of the search, which all of them
// keep clear of, and the docked hierarchy panel, beside which they go. App.svelte keeps the top band in step with the toolbar, and says where the map and the panel are.
import { SvelteMap } from "svelte/reactivity";
import { BANDS, type Bands, type Rect } from "./placement";

/** What the toolbar at the top and the zoom at the bottom take now. */
export const bands: Bands = $state({ ...BANDS });

/** Where the overview map is, null while it does not show. */
export const overviewMap: { at: Rect | null } = $state({ at: null });

/** Where the panel of the search is, null while it does not show. */
export const searchPanel: { at: Rect | null } = $state({ at: null });

/** Where the docked hierarchy panel is, null while it does not show. */
export const hierarchyPanel: { at: Rect | null } = $state({ at: null });

const taken = new SvelteMap<object, Rect>();

/** Where the quick bars, the lines of keys, the message about a lost connection, the overview map and the panel of the search are, on the board,
 * without the place reported under `own`. */
export const takenPlaces = (own?: object): Rect[] => [...taken].filter(([key]) => key !== own).map(([, rect]) => rect);

/** Reports the place of a component as taken, as long as it is there; null while it does not show.
 * Call it while the component is made. Returns what `takenPlaces` leaves this place out by. */
export function takesPlace(rect: () => Rect | null): object {
  const key = {};
  $effect(() => {
    const now = rect();
    // Without a size it is not laid out yet.
    if (now?.w) taken.set(key, now);
    else taken.delete(key);
  });
  $effect(() => () => void taken.delete(key));
  return key;
}
