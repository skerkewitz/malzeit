// A look that is ready during a drag, in a room where others change the diagrams meanwhile (clipboard spec,
// "What a late style is applied to").
import type { BoardObject } from "./fixtures";
import { openFile } from "./files";
import { holdScripts, waitForDragEnd } from "./late";
import { expect, type Person, test } from "./room";
import { settled, sourceEditor, sourceText } from "./sources";

type Diagram = BoardObject & { x: number; y: number; w: number; h: number; look?: string };

const FLOW = "flowchart LR\n  A[Start] --> B[End]";
const TALL = "flowchart TD\n  A[Start] --> B[Middle] --> C[End]";
const diagram = (id: string, y: number) => ({ id, type: "mermaid", x: 300, y, w: 400, h: 100, source: FLOW, look: "board" });
const get = async (person: Person, id: string) => (await person.objects()).find((o) => o.id === id) as Diagram | undefined;

async function middle(person: Person, id: string): Promise<[number, number]> {
  const [o, v] = [(await get(person, id))!, await person.view()];
  return [(o.x + o.w / 2 - v.x) * v.zoom, (o.y + o.h / 2 - v.y) * v.zoom];
}

/** Width by height of Mermaid's drawing of the diagram `id`. */
async function proportion(person: Person, id: string): Promise<number> {
  const svg = await person.page.evaluate((id) => (window as unknown as { malzeit: { drawing(id: string): string } }).malzeit.drawing(id), id);
  const size = (name: string) => Number(new RegExp(`^<svg[^>]*? ${name}="([\\d.]+)`).exec(svg)![1]);
  return size("width") / size("height");
}

test("Others change diagrams while a look is on its way: it is given to what is there when the stroke ends", async ({ people }) => {
  const anna = await people.open("Anna");
  const come = await holdScripts(anna.page);
  await openFile(anna, "b.malzeit", JSON.stringify({ malzeit: 19, objects: [diagram("changed", 100), diagram("deleted", 300), diagram("locked", 500)] }));
  await expect.poll(async () => (await anna.objects()).length).toBe(3);
  const stefan = await people.join("Stefan", await anna.share());
  for (const id of ["changed", "deleted", "locked"]) await expect.poll(() => settled(stefan.page, id)).toBe(true);

  await anna.press("v");
  await anna.press("Control+a");
  await anna.inspector().getByRole("group", { name: "Look", exact: true }).getByRole("button", { name: "Mermaid", exact: true }).click();
  await anna.press("p");
  await anna.page.mouse.move(200, 700);
  await anna.page.mouse.down();
  await anna.page.mouse.move(300, 720, { steps: 3 });
  come();
  await waitForDragEnd(anna);

  await stefan.press("v");
  await stefan.click(...(await middle(stefan, "deleted")));
  await stefan.press("Delete");
  await stefan.click(...(await middle(stefan, "locked")));
  await stefan.press("Control+Shift+l");
  await stefan.page.mouse.dblclick(...(await middle(stefan, "changed")));
  await sourceText(stefan.page).fill(TALL);
  await stefan.press("Escape");
  await expect(sourceEditor(stefan.page)).toBeHidden();
  await expect.poll(async () => (await get(anna, "changed"))?.source).toBe(TALL);
  await expect.poll(async () => (await get(anna, "locked"))?.locked).toBe(true);
  await stefan.synced();
  expect((await get(anna, "changed"))?.look).toBe("board");
  await anna.page.mouse.up();

  await expect.poll(async () => (await get(stefan, "changed"))?.look).toBe("mermaid");
  expect((await get(anna, "locked"))?.look).toBe("board");
  expect(await get(anna, "deleted")).toBeUndefined();
  await expect.poll(() => settled(anna.page, "changed")).toBe(true);
  const changed = (await get(anna, "changed"))!;
  expect(changed.w / changed.h).toBeCloseTo(await proportion(anna, "changed"), 3);

  // The look and the stroke are two steps of Anna's; what Stefan did stays.
  await anna.press("Control+z");
  await expect.poll(async () => (await get(stefan, "changed"))?.look).toBe("board");
  expect((await get(anna, "changed"))?.source).toBe(TALL);
  expect(await anna.find((o) => o.type === "stroke")).toBeDefined();
  await anna.press("Control+z");
  await expect.poll(() => stefan.find((o) => o.type === "stroke")).toBeUndefined();
});
