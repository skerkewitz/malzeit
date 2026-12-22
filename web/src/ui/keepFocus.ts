/** For `onmousedown` on a control: keeps the focus where it is, so that a click does not end the
 * text being written through a lost focus, and Space does not press the control again. Buttons
 * have it from Button.svelte; only a control that is no button needs it itself. */
export const keepFocus = (e: MouseEvent): void => e.preventDefault();
