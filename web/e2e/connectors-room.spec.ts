// Arrows stuck to shapes while two people change them in one room (connectors spec). The
// unit tests in tests/connectors.test.ts check the same on two boards without a browser.
import { expect, test, type People, type Person } from "./room";
import { kindOf, type BoardObject } from "./fixtures";

/** Anna shares an empty board and Ben joins it. */
async function pair(people: People): Promise<{ anna: Person; ben: Person }> {
  const anna = await people.open("Anna");
  const link = await anna.share();
  const ben = await people.join("Ben", link);
  await expect.poll(() => anna.row()).toEqual(["Anna (you)", "Ben"]);
  return { anna, ben };
}

/** A rectangle from (300, 300) to (400, 400), on both boards. */
async function rectangle(anna: Person, ben: Person): Promise<string> {
  await anna.press("r");
  await anna.drag([[300, 300], [400, 400]]);
  await anna.synced();
  const [id] = await anna.ids();
  await expect.poll(async () => (await ben.ids()).length).toBe(1);
  return id;
}

/** Holds the person's batch that carries a change until `release` is called. `held` resolves
 * once that batch is on its way and held. */
async function holdNextChange(person: Person): Promise<{ held: Promise<void>; release: () => void }> {
  let release!: () => void;
  const released = new Promise<void>((resolve) => (release = resolve));
  let holding!: () => void;
  const held = new Promise<void>((resolve) => (holding = resolve));
  let armed = true;
  await person.page.route("**/api/rooms/*/messages", async (route) => {
    if (armed && route.request().postData()?.includes('"type":"change"')) {
      armed = false;
      holding();
      await released;
    }
    await route.continue();
  });
  return { held, release };
}

async function arrowOf(person: Person): Promise<BoardObject | undefined> {
  return person.find((o) => kindOf(o) === "arrow");
}

async function shape(person: Person, id: string): Promise<BoardObject | undefined> {
  return person.find((o) => o.id === id);
}

test("Move and stick at the same time: both see the arrow end on the moved rectangle", async ({ people }) => {
  const { anna, ben } = await pair(people);
  const id = await rectangle(anna, ben);
  // Ben sticks an arrow to the middle of the left side; his change waits on the way.
  const hold = await holdNextChange(ben);
  await ben.press("a");
  await ben.drag([[100, 350], [300, 350]]);
  expect((await arrowOf(ben))?.end).toMatchObject({ id, fx: 0, fy: 0.5 });
  await hold.held;
  // Anna moves the rectangle 300 pixels to the right, by its top side, and the server has it
  // before Ben's change.
  await anna.press("v");
  await anna.drag([[350, 300], [650, 300]]);
  await anna.synced();
  expect(await shape(anna, id)).toMatchObject({ x: 600, y: 300 });
  expect(await arrowOf(anna)).toBeUndefined();
  hold.release();
  await ben.synced();
  for (const person of [anna, ben]) {
    await expect.poll(() => arrowOf(person)).toMatchObject({ x1: 100, y1: 350, x2: 600, y2: 350, end: { id, fx: 0, fy: 0.5 } });
    expect(await shape(person, id)).toMatchObject({ x: 600, y: 300 });
  }
});

test("A move undone after a colleague stuck an arrow to it: the arrow end goes back with the rectangle", async ({ people }) => {
  const { anna, ben } = await pair(people);
  const id = await rectangle(anna, ben);
  // Anna moves the rectangle 300 pixels to the right.
  await anna.press("v");
  await anna.drag([[350, 300], [650, 300]]);
  await anna.synced();
  await expect.poll(() => shape(ben, id)).toMatchObject({ x: 600 });
  // Ben sticks an arrow to its left side in the new place, a little above the middle.
  await ben.press("a");
  await ben.drag([[100, 330], [600, 330]]);
  expect((await arrowOf(ben))?.end).toMatchObject({ id, fx: 0 });
  await ben.synced();
  await expect.poll(async () => (await arrowOf(anna))?.end).toMatchObject({ id });
  // Anna undoes her move: the server orders it after Ben's arrow.
  await anna.press("Control+z");
  await anna.synced();
  for (const person of [anna, ben]) {
    await expect.poll(() => shape(person, id)).toMatchObject({ x: 300, y: 300 });
    await expect.poll(() => arrowOf(person)).toMatchObject({ x1: 100, y1: 330, x2: 300, y2: 330, end: { id, fx: 0 } });
  }
});
