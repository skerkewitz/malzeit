// Saving and opening board files in the browser tests.
import { readFile } from "node:fs/promises";
import type { Board, BoardObject } from "./fixtures";

/** Presses `key` (Ctrl+S by default) and returns the downloaded file's name and content. */
export async function save(board: Board, key = "Control+s"): Promise<{ name: string; text: string; data: { malzeit: number; objects: BoardObject[]; images?: Record<string, { type: string; data: string }> } }> {
  const [download] = await Promise.all([board.page.waitForEvent("download"), board.page.keyboard.press(key)]);
  const text = await readFile((await download.path())!, "utf8");
  return { name: download.suggestedFilename(), text, data: JSON.parse(text) };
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
  // Playwright starts catching file choosers when the wait begins, without waiting for the
  // browser to confirm it. A key pressed at once can reach the page first: the chooser then
  // opens uncaught and the wait never ends. The browser answers Playwright in order, so once
  // it has answered the frame below, it is catching.
  const [chooser] = await Promise.all([
    board.page.waitForEvent("filechooser"),
    board.frame().then(() => (options.trigger ? options.trigger() : board.menu("Open"))),
  ]);
  await chooser.setFiles({ name, mimeType: "application/octet-stream", buffer: Buffer.from(content) });
  if (options.answer) await question(board).getByRole("button", { name: options.answer }).click();
  await board.frame();
  await board.frame();
}

export function question(board: Board) {
  return board.page.getByRole("dialog", { name: "Replace the board?" });
}

/** Drags files over the page at (x, y), or away from it, without dropping them. */
export async function dragFiles(board: Board, event: "dragover" | "dragleave", files: { name: string; type: string }[], x = 600, y = 400): Promise<void> {
  await board.page.evaluate(
    ([event, files, x, y]) => {
      const data = new DataTransfer();
      for (const { name, type } of files) data.items.add(new File(["x"], name, { type }));
      document.elementFromPoint(x, y)!.dispatchEvent(new DragEvent(event, { bubbles: true, cancelable: true, clientX: x, clientY: y, dataTransfer: data }));
    },
    [event, files, x, y] as const,
  );
}

/** The line beside the pointer that says what a drop will do, and the edge around the window. */
export const dropLine = (board: Board) => board.page.locator(".hint[role=status]");
export const dropEdge = (board: Board) => board.page.locator(".edge");
