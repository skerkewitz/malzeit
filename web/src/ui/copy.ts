// Copying text to the clipboard, for room links (rooms spec, "The link to send"; inspector
// spec, "The room link in the inspector") and links to objects (inspector spec, "Copy a link to an object").

/** Puts `text` on the clipboard from a click, without a field and without a secure context: the copy command fires the copy
 * event, which writes it in place of the board's selection. */
export function copyPlain(text: string): void {
  const write = (e: ClipboardEvent) => {
    e.clipboardData?.setData("text/plain", text);
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  document.addEventListener("copy", write, true);
  document.execCommand("copy");
  document.removeEventListener("copy", write, true);
}

/** Puts `text` on the clipboard. navigator.clipboard needs a secure context; a colleague's
 * page at a network address is not one, and copying the selected text of `field` works there
 * too. */
export async function copyText(text: string, field: HTMLInputElement): Promise<void> {
  try {
    if (!window.isSecureContext || !navigator.clipboard) throw new Error("no clipboard");
    await navigator.clipboard.writeText(text);
  } catch {
    field.select();
    document.execCommand("copy");
  }
}
