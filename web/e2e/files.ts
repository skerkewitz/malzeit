// Saving and opening board files in the browser tests.
import { readFile } from "node:fs/promises";
import type { Board, BoardObject } from "./fixtures";

/** Presses `key` (Ctrl+S by default) and returns the downloaded file's name and content. */
export async function save(board: Board, key = "Control+s"): Promise<{ name: string; data: { malzeit: number; objects: BoardObject[]; images?: Record<string, { type: string; data: string }> } }> {
  const [download] = await Promise.all([board.page.waitForEvent("download"), board.page.keyboard.press(key)]);
  return { name: download.suggestedFilename(), data: JSON.parse(await readFile((await download.path())!, "utf8")) };
}

/** Opens a file with the given name and content through the file chooser, which `trigger`
 * brings up (the Open button by default), and gives `answer` to the question before unsaved
 * changes are replaced. */
export async function openFile(
  board: Board,
  name: string,
  content: string | Buffer,
  options: { trigger?: () => Promise<void>; answer?: "Replace" | "Cancel" } = {},
): Promise<void> {
  const [chooser] = await Promise.all([
    board.page.waitForEvent("filechooser"),
    options.trigger ? options.trigger() : board.button("Open").click(),
  ]);
  await chooser.setFiles({ name, mimeType: "application/octet-stream", buffer: Buffer.from(content) });
  if (options.answer) await question(board).getByRole("button", { name: options.answer }).click();
  await board.frame();
  await board.frame();
}

export function question(board: Board) {
  return board.page.getByRole("dialog", { name: "Replace the board?" });
}
