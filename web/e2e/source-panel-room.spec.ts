// mermaid-diagrams: the source editor in a room, where others change the board under it (issue #192).
import { addDiagram, endlessPause, sourceEditor, sourceOf, sourceText } from "./sources";
import { expect, test, type People, type Person } from "./room";

const STARTER = "flowchart LR\n  A[Start] --> B[End]";
const TYPED = "\n  B --> C";

/** Selects the diagram `id` with a click on its middle. */
async function select(person: Person, id: string): Promise<void> {
  const { x, y, w, h } = (await person.find((o) => o.id === id)) as unknown as { x: number; y: number; w: number; h: number };
  const view = await person.view();
  await person.press("v");
  await person.click((x + w / 2 - view.x) * view.zoom, (y + h / 2 - view.y) * view.zoom);
}

/** Stefan's room with a diagram at (300, 400), and Anna with its source editor open, `text` typed at its
 * end and still on its way to her board. */
async function typing(people: People, text = TYPED): Promise<{ stefan: Person; anna: Person; id: string }> {
  const stefan = await people.open("Stefan");
  const id = await addDiagram(stefan, 300, 400);
  const anna = await people.join("Anna", await stefan.share(), undefined, endlessPause);
  await expect.poll(() => anna.ids()).toEqual([id]);
  await select(anna, id);
  await anna.quickBar().getByRole("button", { name: "Edit source" }).click();
  await expect(sourceText(anna.page)).toBeFocused();
  await anna.page.keyboard.press("Control+End");
  if (text) await anna.page.keyboard.type(text);
  return { stefan, anna, id };
}

test("Close the page while editing: the others in the room get the last keys", async ({ people }) => {
  const { stefan, anna, id } = await typing(people);
  await anna.page.close({ runBeforeUnload: true });
  await expect.poll(() => stefan.row()).toEqual(["Stefan (you)"]);
  await expect.poll(() => sourceOf(stefan, id)).toBe(STARTER + TYPED);
});

test("Leave the room while editing: with New room, the others in the old one get the last keys", async ({ people }) => {
  const { stefan, anna, id } = await typing(people);
  await anna.menu("New room");
  await expect(sourceEditor(anna.page)).toBeHidden();
  await anna.page.getByRole("button", { name: "New room" }).last().click();
  await expect.poll(() => sourceOf(stefan, id)).toBe(STARTER + TYPED);
});

test("Someone deletes the diagram while it is edited: the editor closes, and the next keys are the board's", async ({ people }) => {
  const { stefan, anna, id } = await typing(people);
  await select(stefan, id);
  await stefan.press("Delete");
  await expect(sourceEditor(anna.page)).toBeHidden();
  expect(await anna.ids()).toEqual([]);
  await anna.press("p");
  expect(await anna.tool()).toBe("Pen");
});

test("Someone changes the source while the editor is open: without own keys the editor shows it, and closing keeps it", async ({ people }) => {
  const { stefan, anna, id } = await typing(people, "");
  const theirs = "flowchart LR\n  X --> Y";
  await select(stefan, id);
  const text = stefan.inspector().getByRole("textbox", { name: "Mermaid source" });
  await text.fill(theirs);
  await stefan.click(300, 700);
  await expect(sourceText(anna.page)).toHaveValue(theirs);
  await anna.press("Escape");
  await anna.synced();
  expect(await sourceOf(anna, id)).toBe(theirs);
  expect(await sourceOf(stefan, id)).toBe(theirs);
});

test("Someone locks the diagram while it is edited: the editor closes and the last keys count", { tag: "@regression" }, async ({ people }) => {
  const { stefan, anna, id } = await typing(people);
  await select(stefan, id);
  await stefan.press("Control+Shift+L");
  await expect(sourceEditor(anna.page)).toBeHidden();
  await expect.poll(() => sourceOf(stefan, id)).toBe(STARTER + TYPED);
});

test("Share while editing: the room has the last keys", { tag: "@regression" }, async ({ people }) => {
  const stefan = await people.open("Stefan", undefined, undefined, endlessPause);
  const id = await addDiagram(stefan, 300, 400);
  await stefan.page.mouse.dblclick(300, 400);
  await stefan.page.keyboard.press("Control+End");
  await stefan.page.keyboard.type(TYPED);
  const link = await stefan.share();
  const anna = await people.join("Anna", link);
  await expect.poll(() => sourceOf(anna, id)).toBe(STARTER + TYPED);
});

test("Someone changes the source while mine is too long: the editor keeps the long text, and Discard shows theirs", async ({ people }) => {
  const { stefan, anna, id } = await typing(people, "");
  const long = `${STARTER}\n%% ${"x".repeat(50_000)}`;
  await sourceText(anna.page).fill(long);
  const theirs = "flowchart LR\n  X --> Y";
  await select(stefan, id);
  await stefan.inspector().getByRole("textbox", { name: "Mermaid source" }).fill(theirs);
  await stefan.click(300, 700);
  await expect.poll(() => sourceOf(anna, id)).toBe(theirs);
  await expect(sourceText(anna.page)).toHaveValue(long);
  await sourceEditor(anna.page).getByRole("button", { name: "Discard" }).click();
  await expect(sourceText(anna.page)).toHaveValue(theirs);
});
