// The source editor of a Mermaid diagram in the browser tests.
import type { Locator, Page } from "@playwright/test";
import { type Board, expect } from "./fixtures";

export function sourceEditor(page: Page): Locator {
  return page.getByRole("dialog", { name: "Mermaid source" });
}

export function sourceText(page: Page): Locator {
  return sourceEditor(page).getByRole("textbox", { name: "Mermaid source" });
}

/** The cursor of the source editor: the line it is in, and the text behind it there. */
export async function cursor(page: Page): Promise<string> {
  return sourceText(page).evaluate((el: HTMLTextAreaElement) => {
    const before = el.value.slice(0, el.selectionEnd);
    return `${before.split("\n").length}: ${el.value.slice(el.selectionEnd).split("\n")[0]}`;
  });
}

/** Opens the source editor by a double-click on the part of a diagram at (x, y) of the page, and waits until
 * the cursor stands at the part's place, `there` as `cursor` gives it. The cursor goes there a moment after the
 * editor opened, so a test that fills in a text before that races with it (issue #356). */
export async function openAt(page: Page, x: number, y: number, there: string): Promise<void> {
  await page.mouse.dblclick(x, y);
  await expect(sourceEditor(page)).toBeVisible();
  await expect.poll(() => cursor(page)).toBe(there);
}

/** For an init script: the pause after a key in a text box never ends, so that what a test types stays
 * on its way to the board until something fetches it. */
export function endlessPause(): void {
  const real = window.setTimeout.bind(window);
  window.setTimeout = ((run: () => void, ms?: number, ...more: unknown[]) => (window.event?.type === "input" ? 0 : real(run, ms, ...more))) as typeof window.setTimeout;
}

/** Adds a diagram of `source` with its middle at (x, y) and closes its editor; gives its id. */
export async function addDiagram(board: Board, x: number, y: number, source?: string): Promise<string> {
  const { page } = board;
  const before = await board.ids();
  await page.mouse.move(x, y);
  await board.press("m");
  await expect(sourceEditor(page)).toBeVisible();
  const id = (await board.ids()).find((i) => !before.includes(i))!;
  if (source) await sourceText(page).fill(source);
  await board.press("Escape");
  await expect(sourceEditor(page)).toBeHidden();
  await expect.poll(() => settled(page, id)).toBe(true);
  expect(await drawn(page, id)).toBe("drawn");
  return id;
}

export async function drawn(page: Page, id: string): Promise<string | null> {
  return page.evaluate((id) => (window as unknown as { malzeit: { diagramState(id: string): string | null } }).malzeit.diagramState(id), id);
}

/** Whether Mermaid is done with the source the diagram `id` has now. Until then the diagram counts as drawn
 * with its earlier drawing, so wait for this before looking at the drawing of a new source. */
export async function settled(page: Page, id: string): Promise<boolean> {
  return page.evaluate((id) => (window as unknown as { malzeit: { diagramSettled(id: string): boolean } }).malzeit.diagramSettled(id), id);
}

export async function sourceOf(board: Board, id: string): Promise<string | undefined> {
  return (await board.objects()).find((o) => o.id === id)?.source as string | undefined;
}
