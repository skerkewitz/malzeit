// The boxes of checklists for the browser tests: where they are, ticking them, and two people
// whose changes cross.
import type { Board, ConnectorLabel } from "./fixtures";
import type { Person } from "./room";

interface Placed {
  x: number;
  top: number;
  layout: { lines: { top: number; height: number; size: number; marker?: { kind: string; x: number; line?: number } }[] };
}

export const LIST = "- [ ] slides\n- [ ] room";

/** Where the box on line `line` of the object's text is on the page, of a connector's text at `place`. */
export async function boxPoint(board: Board, id: string, line: number, place?: ConnectorLabel["place"]): Promise<[number, number]> {
  const placed = place
    ? ((await board.connectorLabels(id)).find((l) => l.place === place)!.formatted as Placed | null)
    : await board.page.evaluate((id) => (window as unknown as { malzeit: { formattedText(id: string): Placed | null } }).malzeit.formattedText(id), id);
  const { x, top, layout } = placed!;
  const at = layout.lines.find((l) => l.marker?.kind === "check" && l.marker.line === line)!;
  const view = await board.view();
  return [(x + at.marker!.x + 0.45 * at.size - view.x) * view.zoom, (top + at.top + at.height / 2 - view.y) * view.zoom];
}

export async function tick(board: Board, id: string, line: number, place?: ConnectorLabel["place"]): Promise<void> {
  const at = await boxPoint(board, id, line, place);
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
