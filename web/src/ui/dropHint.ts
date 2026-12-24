// What dropping the files that are being dragged over the page would do (board-files spec, "Say what a
// drop will do", "Kinds of dragged files"). Until the drop a page learns only how many files there are and their types, and of
// a board file not even that: its type is empty, as for any file the browser does not know.
import { PICTURE_FILE_TYPES } from "../engine";

/** The types that say nothing about the file: Firefox gives the first for every file during a drag. */
const UNTOLD: readonly string[] = ["application/x-moz-file", "application/octet-stream"];
/** The types a board file can have, when it is not named `.malzeit`. */
const BOARD_FILE_TYPES: readonly string[] = ["application/json"];

export interface DropHint {
  text: string;
  /** Whether the whole board is concerned, not only the place under the pointer. */
  board: boolean;
}

/** `types`: those of the files, "" where the browser gives none. `board`: what a board file would replace. */
export function dropHint(types: readonly string[], board: "empty" | "own" | "room"): DropHint {
  const pictures = types.filter((t) => PICTURE_FILE_TYPES.includes(t)).length;
  if (pictures) return { text: pictures > 1 ? `Add ${pictures} pictures here` : "Add the picture here", board: false };
  const opens = { empty: "A board file opens here", own: "A board file replaces this board", room: "A board file replaces the board for everyone in the room" }[board];
  // Without a picture the drop opens the first file. Some browsers do not tell a picture from another
  // file before the drop.
  const first = types[0];
  if (first === undefined || types.some((t) => UNTOLD.includes(t)) || BOARD_FILE_TYPES.includes(first)) return { text: `${opens}, a picture is added to it`, board: false };
  if (first === "") return { text: opens, board: board !== "empty" };
  return { text: "malzeit cannot open this kind of file", board: false };
}
