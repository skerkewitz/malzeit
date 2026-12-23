// What dropping the files that are being dragged over the page would do (board-files spec, "Say what a
// drop will do"). Until the drop a page learns only how many files there are and their types, and of
// a board file not even that: its type is empty, as for any file the browser does not know.
import { PICTURE_FILE_TYPES } from "../engine";

export interface DropHint {
  text: string;
  /** Whether the whole board is concerned, not only the place under the pointer. */
  board: boolean;
}

/** `types`: those of the files, "" where the browser gives none. `board`: what a board file would replace. */
export function dropHint(types: readonly string[], board: "empty" | "own" | "room"): DropHint {
  const pictures = types.filter((t) => PICTURE_FILE_TYPES.includes(t)).length;
  if (pictures) return { text: pictures > 1 ? `Add ${pictures} pictures here` : "Add the picture here", board: false };
  if (types.length > 0 && types.every((t) => /^(image|audio|video)\//.test(t) || t === "application/pdf")) return { text: "malzeit cannot open this kind of file", board: false };
  const opens = { empty: "A board file opens here", own: "A board file replaces this board", room: "A board file replaces the board for everyone in the room" }[board];
  // Some browsers do not tell a picture from another file before the drop.
  if (types.length > 0 && types.every((t) => t === "")) return { text: opens, board: board !== "empty" };
  return { text: `${opens}, a picture is added to it`, board: false };
}
