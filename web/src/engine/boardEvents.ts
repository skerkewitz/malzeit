/** Whether a key or clipboard event belongs to something other than the board: a text field,
 * or a dialog, where Escape, Delete or a letter must not change the board (board-export
 * spec, "Keys in the dialog"). */
export function notForBoard(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.closest("dialog")) return true;
  if (target.isContentEditable || target instanceof HTMLTextAreaElement) return true;
  return target instanceof HTMLInputElement && !["range", "checkbox", "radio", "button"].includes(target.type);
}

/** Whether an arrow key pressed at `target` is for a control or an open menu, and does not move the selection
 * (move-and-resize spec, "Move with the arrow keys"). */
export function keepsArrows(target: EventTarget | null): boolean {
  if (target instanceof Element && target.closest("a, button, input, select, textarea, [tabindex]")) return true;
  // A menu opened with the mouse leaves the focus where it was.
  return document.querySelector('[role="menu"]') !== null;
}

/** Whether `focused` takes what the user types: a field, a dialog, or an editor on the board such as the
 * mind map's (ADR-6HX1JT4X). */
export function takesTyping(focused: Element | null): boolean {
  return notForBoard(focused) || !!focused?.closest('[role="application"]');
}
