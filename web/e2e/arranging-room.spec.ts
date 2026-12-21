// shared-board, "Arranging in a room": groups, locks and the drawing order between two people.
import type { BoardObject } from "./fixtures";
import { expect, type People, type Person, test } from "./room";

async function note(person: Person, x: number, y: number): Promise<string> {
  await person.press("n");
  await person.click(x, y);
  await person.press("Escape");
  return (await person.ids()).at(-1)!;
}

/** Anna and Stefan in a room with two notes, at (300, 300) and (420, 300), both with Select. */
async function room(people: People): Promise<{ anna: Person; stefan: Person; a: string; b: string }> {
  const anna = await people.open("Anna");
  const a = await note(anna, 300, 300);
  const b = await note(anna, 420, 300);
  const stefan = await people.join("Stefan", await anna.share());
  for (const p of [anna, stefan]) await p.press("v");
  return { anna, stefan, a, b };
}

/** Where the middle of the object `id` is on `person`'s page, away from the other note. */
async function spot(person: Person, id: string, side: -1 | 1): Promise<[number, number]> {
  const o = (await person.find((x) => x.id === id)) as BoardObject & { x: number; y: number; w: number; h: number };
  const v = await person.view();
  return [(o.x + o.w / 2 + (side * o.w) / 3 - v.x) * v.zoom, (o.y + o.h / 2 - v.y) * v.zoom];
}

async function same(anna: Person, stefan: Person): Promise<BoardObject[]> {
  await anna.synced();
  await stefan.synced();
  await expect.poll(async () => JSON.stringify(await stefan.objects())).toBe(JSON.stringify(await anna.objects()));
  return anna.objects();
}

test("Both bring something to the front: both boards show the same one on top", async ({ people }) => {
  const { anna, stefan, a, b } = await room(people);
  const back = await note(anna, 360, 450);
  await anna.press("v");
  await same(anna, stefan);
  await anna.click(...(await spot(anna, a, -1)));
  await stefan.click(...(await spot(stefan, b, 1)));
  await Promise.all([anna.press("PageUp"), stefan.press("PageUp")]);
  await expect.poll(async () => (await anna.objects()).filter((o) => o.order).length).toBe(2);
  const objects = await same(anna, stefan);
  expect(objects[0].id).toBe(back);
});

test("Locked by someone else: a drag leaves the note, and Stefan can unlock it", async ({ people }) => {
  const { anna, stefan, a } = await room(people);
  await anna.click(...(await spot(anna, a, -1)));
  await anna.press("Control+Shift+l");
  await expect.poll(async () => (await stefan.find((o) => o.id === a))?.locked).toBe(true);
  const [x, y] = await spot(stefan, a, -1);
  const before = await stefan.find((o) => o.id === a);
  await stefan.drag([[x, y], [x, y + 150]]);
  expect(await stefan.find((o) => o.id === a)).toEqual(before);
  await stefan.click(x, y);
  await stefan.quickBar().getByRole("button", { name: "Unlock" }).click();
  await expect.poll(async () => (await anna.find((o) => o.id === a))?.locked).toBeUndefined();
});

test("Grouped while moved: the note is where Anna put it and in the group", async ({ people }) => {
  const { anna, stefan, a, b } = await room(people);
  const [x, y] = await spot(anna, a, -1);
  const before = (await anna.find((o) => o.id === a))!;
  await anna.page.mouse.move(x, y);
  await anna.page.mouse.down();
  await anna.page.mouse.move(x, y + 100, { steps: 4 });
  await stefan.press("Control+a");
  await stefan.press("Control+g");
  await expect.poll(async () => (await anna.find((o) => o.id === b))?.groups).toBeTruthy();
  await anna.page.mouse.up();
  await anna.frame();
  const objects = await same(anna, stefan);
  const [na, nb] = [objects.find((o) => o.id === a)!, objects.find((o) => o.id === b)!];
  expect(na.groups).toEqual(nb.groups);
  expect(na.y).toBe((before.y as number) + 100 / (await anna.view()).zoom);
});
