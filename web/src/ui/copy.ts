// Copying text to the clipboard, for room links (rooms spec, "The link to send"; inspector
// spec, "The room link in the inspector").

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
