// Copy, cut, paste and duplicate on the board (clipboard spec); clipboard.ts has the formats.
// The document's copy, cut and paste events work without a secure context, unlike
// navigator.clipboard, and a paste from the Windows clipboard history arrives as one too.
import type { Arrivals } from "./arrivals";
import type { Board } from "./board";
import type { BoardDiagrams } from "./boardDiagrams";
import { notForBoard } from "./boardEvents";
import { copiesAt, duplicatesOf, fromHtml, toClipboard } from "./clipboard";
import { withContents } from "./frameTree";
import { Groups } from "./groups";
import { newId } from "./ids";
import { worthAsking } from "./mermaid";
import type { Pictures } from "./picture";
import type { Selection } from "./selection";
import { newTextIn, type Style } from "./style";
import type { Measure } from "./text";
import { bounds } from "./transform";
import type { BoardObject, TextObject } from "./types";

/** The kinds of picture file malzeit takes (images spec, "Drop a picture"). */
export const PICTURE_FILE_TYPES: readonly string[] = ["image/png", "image/jpeg", "image/gif", "image/webp", "image/bmp"];

export interface BoardClipboardContext {
  readonly board: Board;
  readonly selection: Selection;
  readonly pictures: Pictures;
  readonly diagrams: BoardDiagrams;
  measure: Measure;
  /** The style of new texts. */
  style(): Style;
  /** Whether a drag is in progress, during which nothing is copied or pasted. */
  dragging(): boolean;
  /** Whether the board is only looked at, and takes nothing pasted. */
  viewOnly(): boolean;
  finishWriting(): void;
  /** Brings what is being typed into a diagram's source to the board. */
  takeTyped(): void;
  /** Where on the board pasted things go. */
  placeFor(): [number, number];
  addSelected(added: BoardObject[]): void;
  /** Adds what Mermaid is asked about first. */
  readonly arrivals: Arrivals;
  /** Makes images of pasted picture files. */
  addFiles(files: Blob[]): Promise<void>;
  /** Removes the objects `ids` as one change. */
  remove(ids: ReadonlySet<string>): void;
}

export interface BoardClipboard {
  /** The objects `ids` and what the frames among them hold, in drawing order. */
  wholeObjects(ids: Iterable<string>): BoardObject[];
  /** See Engine. */
  copyObjects(ids: string[], cut: boolean): void;
  duplicate(ids: string[]): void;
  destroy(): void;
}

/** Listens for the document's copy, cut and paste until `destroy`. */
export function createBoardClipboard(context: BoardClipboardContext): BoardClipboard {
  const { board, selection, pictures, diagrams, measure } = context;

  /** The objects `ids` and what the frames among them hold, in drawing order. */
  function wholeObjects(ids: Iterable<string>): BoardObject[] {
    context.takeTyped();
    const all = withContents(board.objects, ids);
    return board.objects.filter((o) => all.has(o.id));
  }

  /** The objects copyObjects asks the copy event to write in place of the selection, until it
   * has written them. */
  let copying: Set<string> | null = null;

  /** Writes the selection, or the objects of copyObjects, to the clipboard of `e`; false when
   * there is nothing to copy. */
  function copy(e: ClipboardEvent): boolean {
    const wanted = copying;
    copying = null;
    if ((!wanted && notForBoard(e.target)) || !e.clipboardData || context.dragging()) return false;
    const objects = wholeObjects(wanted ?? selection);
    if (objects.length === 0) return false;
    const { text, html } = toClipboard(new Groups(board.objects).forCopy(objects), (name) => pictures.get(name));
    e.clipboardData.setData("text/plain", text);
    e.clipboardData.setData("text/html", html);
    e.preventDefault();
    return true;
  }

  function onCopy(e: ClipboardEvent): void {
    copy(e);
  }

  function onCut(e: ClipboardEvent): void {
    if (copy(e)) context.remove(selection);
  }

  /** Copies the objects `ids` from a click: the copy command fires the copy event, which works
   * without a secure context, unlike navigator.clipboard. A cut command is not used, since
   * browsers fire no cut event without text to cut; removing the objects does that part. */
  function copyObjects(ids: string[], cut: boolean): void {
    if (context.dragging()) return;
    const wanted = new Set(ids);
    copying = wanted;
    document.execCommand("copy");
    const copied = copying === null;
    copying = null;
    if (copied && cut) context.remove(wanted);
  }

  /** Copies of the objects `ids` to the right of them, selected (clipboard spec, "Duplicate").
   * An image's copy uses the same picture, which the picture store and the room have already. */
  function duplicate(ids: string[]): void {
    if (context.dragging()) return;
    context.finishWriting();
    const copies = duplicatesOf(new Groups(board.objects).forCopy(wholeObjects(ids)), measure);
    if (copies.length) context.addSelected(copies);
  }

  function onPaste(e: ClipboardEvent): void {
    // A field takes the paste itself (spec: "Paste while writing").
    if (notForBoard(e.target) || !e.clipboardData || context.dragging() || context.viewOnly()) return;
    const [x, y] = context.placeFor();
    const content = fromHtml(e.clipboardData.getData("text/html"));
    if (content) {
      e.preventDefault();
      for (const picture of content.pictures) pictures.add(picture);
      context.addSelected(copiesAt(content.objects, x, y, measure));
      return;
    }
    // A picture wins over text; a picture given only as an address in HTML is not loaded
    // (images spec, "Paste a picture"; ADR-6J5CE00M).
    const files = [...e.clipboardData.files].filter((f) => PICTURE_FILE_TYPES.includes(f.type));
    if (files.length) {
      e.preventDefault();
      void context.addFiles(files);
      return;
    }
    const text = e.clipboardData.getData("text/plain").replace(/\r\n?/g, "\n").replace(/\s+$/, "");
    if (!text.trim()) return;
    e.preventDefault();
    // Only text of more than one word goes to Mermaid, which takes a moment; a word is added at once.
    if (worthAsking(text)) void context.arrivals.add(textOrDiagram(text, x, y));
    else context.addSelected([newText(text, x, y)]);
  }

  /** A text object with `text` in the style of new texts, its middle at (x, y) as with everything pasted. */
  function newText(text: string, x: number, y: number): TextObject {
    const style = context.style();
    const made: TextObject = { id: newId(), type: "text", x, y, text, size: style.textSize, color: style.color, ...newTextIn(style) };
    const { w, h } = bounds(made, measure);
    return { ...made, x: x - w / 2, y: y - h / 2 };
  }

  /** Pasted text becomes a diagram when Mermaid reads it as one, else a text (clipboard spec). */
  async function textOrDiagram(text: string, x: number, y: number): Promise<BoardObject[]> {
    return [(await diagrams.isDiagram(text)) ? await diagrams.create(x, y, text) : newText(text, x, y)];
  }

  document.addEventListener("copy", onCopy);
  document.addEventListener("cut", onCut);
  document.addEventListener("paste", onPaste);

  return {
    wholeObjects,
    copyObjects,
    duplicate,
    destroy() {
      document.removeEventListener("copy", onCopy);
      document.removeEventListener("cut", onCut);
      document.removeEventListener("paste", onPaste);
    },
  };
}
