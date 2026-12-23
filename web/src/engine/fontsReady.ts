// Whether malzeit's fonts are there (fonts.ts loads them): apart from that, so that what only lays text
// out does not bring the files along.

/** How long the page, an image or a picture of the board waits for the fonts at most, in milliseconds. */
export const FONTS_WAIT = 3000;

const listeners = new Set<() => void>();
let loading: Promise<void> | null = null;
let loaded = false;

/** Fonts are on their way until `coming` resolves. */
export function waitForFonts(coming: Promise<void>): void {
  loading = coming.then(() => {
    loaded = true;
    for (const listener of listeners) listener();
    listeners.clear();
  });
}

/** Whether what a text measures now is what it measures from then on. Where nobody loads fonts, as in
 * the unit tests, nothing changes any more either. */
export const fontsReady = (): boolean => loaded || loading === null;

/** Calls `listener` once the fonts are there, if they are not yet; returns a function to stop. */
export function onFontsReady(listener: () => void): () => void {
  if (!fontsReady()) listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Resolves once the fonts are there, or after `most` milliseconds, if given. */
export function whenFontsReady(most?: number): Promise<void> {
  if (fontsReady()) return Promise.resolve();
  return most === undefined ? loading! : Promise.race([loading!, new Promise<void>((resolve) => setTimeout(resolve, most))]);
}
