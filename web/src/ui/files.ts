// Saving the board and its images as downloads (board-files and board-export specs). A
// download and a file input work without a secure context, unlike the File System Access API,
// so they work over plain HTTP too.

export const EXTENSION = ".malzeit";

/** The name of a board never saved or opened: malzeit-YYYY-MM-DD-HHMM, in local time. */
export function defaultName(date: Date): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return `malzeit-${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}-${two(date.getHours())}${two(date.getMinutes())}`;
}

/** A file's name without its extension: the board's name. */
export function boardName(fileName: string): string {
  const dot = fileName.lastIndexOf(".");
  return dot > 0 ? fileName.slice(0, dot) : fileName;
}

/** A board file's content as a Blob: octet-stream, so that no browser swaps the extension
 * for .json. */
export function boardBlob(text: string): Blob {
  return new Blob([text], { type: "application/octet-stream" });
}

/** Hands `blob` to the browser as a download named `fileName`. */
export function download(fileName: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.style.display = "none";
  document.body.append(link);
  link.click();
  link.remove();
  // Some browsers read the URL only after the click has returned.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
