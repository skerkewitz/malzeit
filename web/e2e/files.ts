// Saving and opening board files in the browser tests.
import { readFile } from "node:fs/promises";
import type { Board, BoardObject } from "./fixtures";

/** What the tests write into the dialog that asks for a description. */
export const DESCRIPTION = "A board of the tests";

/** The dialog Description and tags. */
export const descriptionDialog = (board: Board) => board.page.getByRole("dialog", { name: "Description and tags" });

/** Describes the board from the main menu, so that the next save asks for nothing: for a test in which that would be one
 * more change of the board between two others. */
export async function describe(board: Board, description = DESCRIPTION, ...tags: string[]): Promise<void> {
  const dialog = descriptionDialog(board);
  await board.menu("Description and tags");
  await dialog.getByRole("textbox", { name: "Description" }).fill(description);
  for (const tag of tags) {
    await dialog.getByRole("textbox", { name: "Tags" }).fill(tag);
    await dialog.getByRole("textbox", { name: "Tags" }).press("Enter");
  }
  await dialog.getByRole("button", { name: "Done" }).click();
  await dialog.waitFor({ state: "detached" });
}

type Entry = BoardObject & Record<string, unknown>;
interface Saved {
  name: string;
  /** The file as it is, with the line of the description. */
  text: string;
  /** What the file holds, its description and tags apart from the other entries. */
  data: { malzeit: number; objects: BoardObject[]; about: Entry | undefined; images?: Record<string, { type: string; data: string }> };
}

/** Saves the board with `key` or by what `key` does (Ctrl+S by default) and returns the downloaded file's name
 * and content. The one place where the tests answer the dialog that asks for a description: it shows
 * exactly when the board has none, and gets DESCRIPTION. */
export async function save(board: Board, key: string | (() => Promise<void>) = "Control+s"): Promise<Saved> {
  const missing = !(await board.about()).description;
  const downloaded = board.page.waitForEvent("download");
  await (typeof key === "string" ? board.page.keyboard.press(key) : key());
  if (missing) {
    await descriptionDialog(board).getByRole("textbox", { name: "Description" }).fill(DESCRIPTION);
    await descriptionDialog(board).getByRole("button", { name: "Save" }).click();
  }
  const download = await downloaded;
  const text = await readFile((await download.path())!, "utf8");
  const { objects, ...rest } = JSON.parse(text) as { malzeit: number; objects: Entry[] };
  const isAbout = (o: Entry) => (o.type as string) === "about";
  return { name: download.suggestedFilename(), text, data: { ...rest, objects: objects.filter((o) => !isAbout(o)), about: objects.find(isAbout) } };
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
