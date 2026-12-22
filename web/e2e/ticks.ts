// The boxes of checklists for the browser tests: where they are, ticking them, and two people
// whose changes cross.
import type { Board } from "./fixtures";
import type { Person } from "./room";

interface Placed {
  x: number;
  top: number;
  layout: { lines: { top: number; height: number; size: number; marker?: { kind: string; x: number; line?: number } }[] };
}

export const LIST = "- [ ] slides\n- [ ] room";

/** Where the box on line `line` of the note's text is on the page. */
export async function boxPoint(board: Board, id: string, line: number): Promise<[number, number]> {
  const { x, top, layout } = (await board.page.evaluate((id) => (window as unknown as { malzeit: { formattedText(id: string): Placed | null } }).malzeit.formattedText(id), id))!;
  const at = layout.lines.find((l) => l.marker?.kind === "check" && l.marker.line === line)!;
  const view = await board.view();
  return [(x + at.marker!.x + 0.45 * at.size - view.x) * view.zoom, (top + at.top + at.height / 2 - view.y) * view.zoom];
}

export async function tick(board: Board, id: string, line: number): Promise<void> {
  const at = await boxPoint(board, id, line);
  await board.page.keyboard.down("Control");
  await board.click(...at);
  await board.page.keyboard.up("Control");
}

/** Holds back what `person` sends until the returned function is called; what the room sends them
 * still arrives. */
export async function held(person: Person): Promise<() => void> {
  let release = () => {};
  const gate = new Promise<void>((resolve) => (release = resolve));
  await person.page.route("**/api/rooms/**", async (route) => {
    if (route.request().method() === "POST") await gate;
    await route.continue();
  });
  return release;
}
