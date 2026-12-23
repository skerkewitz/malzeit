// The palette of the board that is open (drawing-style spec, "The palette of the board"), for every
// control that offers colours or names one. App.svelte keeps it in step with the engine.
import { DEFAULT_PALETTE, type PaletteEntry } from "../engine";

let palette: PaletteEntry = $state.raw(DEFAULT_PALETTE);
let change: (to: PaletteEntry) => void = () => {};

export const boardPalette = (): PaletteEntry => palette;

export function showPalette(next: PaletteEntry): void {
  palette = next;
}

/** Changes the palette for everybody, as one change that can be undone. */
export const changePalette = (to: PaletteEntry): void => change(to);

export function onPaletteChange(listener: (to: PaletteEntry) => void): void {
  change = listener;
}
