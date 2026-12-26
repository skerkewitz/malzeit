// A note, shape, text or frame name that was opened and closed without a change shows undo, redo
// and what a colleague changes on it (issue #204). Notes and shapes are changed on the board while
// their field is open; a changed object left there would hide every later change.
import { expect, test, type People, type Person } from "./room";

interface Written {
  /** What the object is called in the test titles. */
  name: string;
  /** Puts one on the board and leaves Select on. */
  make(p: Person): Promise<void>;
  /** Where on the board a double-click opens it for writing and a drag moves it. */
  opens: [number, number];
  grabs: [number, number];
  /** The label of the field it is written in. */
  field: string;
}

const KINDS: Written[] = [
  {
    name: "note",
    make: async (p) => {
      await p.press("n");
      await p.click(400, 400);
      await p.page.keyboard.type("API");
      await p.press("Escape");
    },
    opens: [400, 400],
    grabs: [400, 400],
    field: "Note",
  },
  {
    name: "shape",
    make: async (p) => {
      await p.press("r");
      await p.drag([[300, 300], [500, 400]]);
    },
    opens: [400, 350],
    grabs: [300, 325],
    field: "Shape text",
  },
  {
    name: "text",
    make: async (p) => {
      await p.press("t");
      await p.click(400, 400);
      await p.page.keyboard.type("Some words");
      await p.press("Escape");
    },
    opens: [420, 412],
    grabs: [420, 412],
    field: "Text",
  },
  {
    name: "frame",
    make: async (p) => {
      await p.press("f");
      await p.drag([[300, 300], [600, 500]]);
      await p.press("Escape");
    },
    opens: [315, 290],
    grabs: [315, 290],
    field: "Frame name",
  },
];

/** Where a place on the board is on the person's screen; who joins a room has a view of their own. */
async function onScreen(p: Person, [x, y]: [number, number]): Promise<[number, number]> {
  const v = await p.view();
  return [(x - v.x) * v.zoom, (y - v.y) * v.zoom];
}

async function openAndClose(p: Person, kind: Written): Promise<void> {
  await p.press("v");
  await p.page.mouse.dblclick(...(await onScreen(p, kind.opens)));
  const field = p.page.getByRole("textbox", { name: kind.field, exact: true });
  await expect(field).toBeFocused();
  await p.press("Escape");
  await expect(field).toHaveCount(0);
}

/** Moves the object, which is the only one, well away from where it was. */
async function move(p: Person, kind: Written): Promise<void> {
  const [x, y] = await onScreen(p, kind.grabs);
  await p.press("v");
  await p.drag([[x, y], [x + 60, y + 60], [x + 200, y + 100]]);
}

const x = async (p: Person): Promise<number> => (await p.objects())[0].x as number;

async function together(people: People, make: (p: Person) => Promise<void>): Promise<[Person, Person]> {
  const stefan = await people.open("Stefan");
  await make(stefan);
  const link = await stefan.share();
  const anna = await people.join("Anna", link);
  await expect.poll(async () => (await anna.objects()).length).toBe(1);
  return [stefan, anna];
}

for (const kind of KINDS) {
  test(`undo and redo show on a ${kind.name} opened and closed without a change`, { tag: "@regression" }, async ({ people }) => {
    const stefan = await people.open("Stefan");
    await kind.make(stefan);
    const start = await x(stefan);
    await move(stefan, kind);
    const moved = await x(stefan);
    expect(moved).toBeGreaterThan(start + 100);
    const [ox, oy] = kind.opens;
    await openAndClose(stefan, { ...kind, opens: [ox + 200, oy + 100] });
    await stefan.press("Control+z");
    expect(await x(stefan)).toBe(start);
    await stefan.press("Control+y");
    expect(await x(stefan)).toBe(moved);
  });

  test(`a colleague's change shows on a ${kind.name} opened and closed without a change`, { tag: "@regression" }, async ({ people }) => {
    const [stefan, anna] = await together(people, kind.make);
    const start = await x(stefan);
    await openAndClose(stefan, kind);
    await move(anna, kind);
    const moved = await x(anna);
    expect(moved).toBeGreaterThan(start + 100);
    await expect.poll(() => x(stefan)).toBe(moved);
  });
}

test("undo and a colleague's change show on a note recoloured and coloured back while open", { tag: "@regression" }, async ({ people }) => {
  const note = KINDS[0]!;
  const [stefan, anna] = await together(people, note.make);
  await move(stefan, note);
  await stefan.synced();
  const moved = await x(stefan);
  await stefan.press("n");
  await stefan.click(600, 500);
  await (await stefan.style("Blue")).click();
  await (await stefan.style("Yellow")).click();
  await stefan.deselect();
  await stefan.press("Control+z");
  expect(await x(stefan)).toBe(moved - 200);
  await stefan.synced();
  await expect.poll(() => x(anna)).toBe(moved - 200);
  await move(anna, note);
  await expect.poll(() => x(stefan)).toBe(moved);
});

test("a colleague's change made while a note is open shows once it is closed without a change", { tag: "@regression" }, async ({ people }) => {
  const note = KINDS[0]!;
  const [stefan, anna] = await together(people, note.make);
  const start = await x(stefan);
  await stefan.press("n");
  await stefan.click(...note.opens);
  await (await stefan.style("Blue")).click();
  await (await stefan.style("Yellow")).click();
  await move(anna, note);
  await anna.synced();
  await stefan.deselect();
  await expect.poll(() => x(stefan)).toBe(start + 200);
});
