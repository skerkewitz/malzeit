// Escape during a drag with someone else in the room (giving-up spec, "Giving up in a room").
import { expect, type Person, test } from "./room";

/** Where the place (x, y) of the board is in the window of `person`: joining shows the whole board in its middle. */
async function on(person: Person, x: number, y: number): Promise<[number, number]> {
  const view = await person.view();
  return [(x - view.x) * view.zoom, (y - view.y) * view.zoom];
}
const ink = async (person: Person, x: number, y: number) => person.ink(...(await on(person, x, y)), 2);

test("The others see it go back: a rectangle that moved and a line that was erased, with the button still held", async ({ people }) => {
  const stefan = await people.open("Stefan");
  await stefan.press("r");
  await stefan.drag([[300, 300], [400, 400]]);
  await stefan.press("l");
  await stefan.drag([[300, 600], [500, 600]]);
  const anna = await people.join("Anna", await stefan.share());
  const { mouse } = stefan.page;
  await stefan.press("v");
  await mouse.move(300, 350);
  await mouse.down();
  await mouse.move(600, 350, { steps: 3 });
  await expect.poll(() => ink(anna, 300, 350)).toBe(0);
  // Its right side, away from Stefan's pointer.
  await expect.poll(() => ink(anna, 700, 370)).toBeGreaterThan(100);
  await stefan.press("Escape");
  await expect.poll(() => ink(anna, 300, 350)).toBeGreaterThan(100);
  await expect.poll(() => ink(anna, 700, 370)).toBe(0);
  await mouse.up();
  await stefan.press("e");
  await mouse.move(400, 550);
  await mouse.down();
  await mouse.move(400, 650, { steps: 3 });
  await expect.poll(() => ink(anna, 350, 600)).toBe(0);
  await stefan.press("Escape");
  await expect.poll(() => ink(anna, 350, 600)).toBeGreaterThan(100);
  await mouse.up();
  await stefan.synced();
  expect(await anna.objects()).toEqual(await stefan.objects());
  expect(await anna.objects()).toMatchObject([{ x: 300, y: 300 }, { type: "connector" }]);
});

test("Changes of others stay: the rectangle is blue and back in its place, and Anna's note is there", async ({ people }) => {
  const stefan = await people.open("Stefan");
  await stefan.press("r");
  await stefan.drag([[300, 300], [400, 400]]);
  const anna = await people.join("Anna", await stefan.share());
  const [{ color }] = await anna.objects();
  const { mouse } = stefan.page;
  await stefan.press("v");
  await mouse.move(300, 350);
  await mouse.down();
  await mouse.move(600, 350, { steps: 3 });
  await anna.press("v");
  // Where it is for everyone, though it shows where Stefan drags it.
  await anna.click(...(await on(anna, 300, 350)));
  await anna.lineColour("Blue");
  await anna.press("n");
  await anna.click(...(await on(anna, 500, 550)));
  await anna.press("Escape");
  await anna.synced();
  // The note is ordered behind the colour.
  await expect.poll(async () => (await stefan.objects()).length).toBe(2);
  await stefan.press("Escape");
  await mouse.up();
  const [rect] = await stefan.objects();
  expect(rect).toMatchObject({ x: 300, y: 300 });
  expect(rect.color).not.toBe(color);
  expect(await stefan.objects()).toEqual(await anna.objects());
});
