/** Whether a key or clipboard event belongs to something other than the board: a text field,
 * or a dialog, where Escape, Delete or a letter must not change the board (board-export
 * spec, "Keys in the dialog"). */
export function notForBoard(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.closest("dialog")) return true;
  if (target.isContentEditable || target instanceof HTMLTextAreaElement) return true;
  return target instanceof HTMLInputElement && !["range", "checkbox", "radio", "button"].includes(target.type);
}

/** Whether `focused` takes what the user types: a field, a dialog, or an editor on the board such as the
 * mind map's (ADR-6HX1JT4X). */
export function takesTyping(focused: Element | null): boolean {
  return notForBoard(focused) || !!focused?.closest('[role="application"]');
}
