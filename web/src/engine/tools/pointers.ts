// The mouse pointers of malzeit's own, where the browser has none that says what a drag will do.
// Each is a small picture with a dark line on a white rim, so that it shows on every colour.

function pointer(size: number, x: number, y: number, body: string, fallback: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${x} ${y}, ${fallback}`;
}

/** `d` drawn as a dark line on a wider white one. */
const rimmed = (d: string, width = 1.75) =>
  `<path d="${d}" fill="none" stroke="#fff" stroke-width="${width + 2.5}"/><path d="${d}" fill="none" stroke="#1e1e1e" stroke-width="${width}"/>`;

const ARROW = `<path d="M3 2v15l4-3.6 2.6 5.8 2.7-1.2-2.6-5.7h5.4z" fill="#1e1e1e" stroke="#fff" stroke-width="1.5"/>`;
const PLUS = "M21 15v8M17 19h8";

/** A drag adds a corner to the line here. */
export const NEW_CORNER = pointer(28, 3, 2, ARROW + rimmed(PLUS, 2), "copy");
/** A drag slides the text along its line. */
export const SLIDE_TEXT = pointer(32, 16, 16, rimmed("M13 10h6M16 10v12M11 16H3M6 13l-3 3 3 3M21 16h8M26 13l3 3-3 3"), "ew-resize");
/** A drag rotates what is selected. */
export const ROTATE = pointer(32, 16, 16, rimmed("M24 16a8 8 0 1 1-2.6-5.9M22 5v5.5h-5.5"), "grab");
/** A click adds the object to the selection, or takes it out. */
const boxed = (d: string) => `<rect x="15.5" y="14.5" width="11" height="11" rx="2" fill="#1971c2" stroke="#fff" stroke-width="1.5"/><path d="${d}" stroke="#fff" stroke-width="1.75" fill="none"/>`;
export const SELECT_MORE = pointer(28, 3, 2, ARROW + boxed("M21 17.5v5M18.5 20h5"), "default");
export const SELECT_LESS = pointer(28, 3, 2, ARROW + boxed("M18.5 20h5"), "default");
/** The object is locked: a drag here does not move it. */
export const LOCKED = pointer(
  28, 3, 2,
  ARROW + `<path d="M18.5 19v-2.5a2.5 2.5 0 0 1 5 0V19" fill="none" stroke="#fff" stroke-width="4"/><path d="M18.5 19v-2.5a2.5 2.5 0 0 1 5 0V19" fill="none" stroke="#1e1e1e" stroke-width="1.75"/><rect x="16" y="18.5" width="10" height="7.5" rx="1.5" fill="#1e1e1e" stroke="#fff" stroke-width="1.25"/>`,
  "default",
);
/** A click puts a new note here. */
export const NEW_NOTE = pointer(
  28, 3, 2,
  ARROW + `<path d="M15.5 14.5h11v7.5l-3.5 3.5h-7.5z" fill="#ffec99" stroke="#1e1e1e" stroke-width="1.25"/><path d="M21 17v5M18.5 19.5h5" stroke="#1e1e1e" stroke-width="1.5"/>`,
  "copy",
);
/** A click starts a new text here. Its middle is where the text begins. */
export const NEW_TEXT = pointer(32, 11, 14, rimmed("M7.5 5c2 0 3.5 .6 3.5 2 0-1.4 1.5-2 3.5-2M11 7v14M7.5 23c2 0 3.5-.6 3.5-2 0 1.4 1.5 2 3.5 2") + rimmed("M22 16v8M18 20h8", 2), "text");
