// Scaling in a room (move-and-resize spec, "Scale in a room").
import { expect, test } from "./room";

test("Scale in a room: Anna sees it after Enter, and nothing of the percentage before", async ({ people }) => {
  const stefan = await people.open("Stefan");
  await stefan.press("r");
  await stefan.drag([[400, 300], [500, 400]]);
  const anna = await people.join("Anna", await stefan.share());
  await expect.poll(async () => (await anna.objects()).length).toBe(1);
  const [before] = (await anna.objects()) as unknown as { x: number; w: number; width: number }[];
  const changes = await anna.boardChanges();
  await stefan.press("v");
  await stefan.press("Control+a");
  await stefan.quickBar().getByRole("button", { name: "More", exact: true }).click();
  await stefan.page.getByRole("menuitem", { name: "Scale…", exact: true }).click();
  await stefan.page.keyboard.type("200");
  await stefan.page.keyboard.press("Enter");
  await expect.poll(async () => (await anna.objects())[0]).toMatchObject({ x: before.x - before.w / 2, w: before.w * 2, width: before.width * 2 });
  // The one change is the scaling; the typing before it sent none.
  expect(await anna.boardChanges()).toBe(changes + 1);
});

test("Somebody else scales a frame: the numbers of its grid follow, the one being typed stays, and a change starts from the board's", { tag: "@regression" }, async ({ people }) => {
  const anna = await people.open("Anna");
  await anna.press("f");
  await anna.drag([[300, 250], [500, 450]]);
  const stefan = await people.join("Stefan", await anna.share());
  await expect.poll(async () => (await stefan.objects()).length).toBe(1);
  for (const person of [anna, stefan]) {
    await person.press("v");
    await person.press("Control+a");
  }
  await anna.inspector().getByRole("button", { name: "Add grid" }).click();
  const field = (name: string) => anna.setting("spinbutton", name);
  await (await field("Gutter")).fill("10");
  await (await field("Gutter")).press("Enter");
  await (await field("Margin")).fill("6");
  await (await field("Margin")).press("Enter");
  type Framed = { x: number; y: number; w: number; h: number; grids?: { gutter: number; margin: number; count: number }[] };
  const frame = async (person: typeof anna) => (await person.objects())[0] as unknown as Framed;
  await expect.poll(async () => (await frame(stefan)).grids?.[0]).toMatchObject({ gutter: 10, margin: 6 });

  const [o, v] = [await frame(stefan), await stefan.view()];
  const [x, y] = [(o.x + o.w - v.x) * v.zoom + 4, (o.y + o.h - v.y) * v.zoom + 4];
  const { mouse, keyboard } = stefan.page;
  await (await field("Margin")).fill("9");
  await keyboard.down("Alt");
  await mouse.move(x, y);
  await mouse.down();
  await keyboard.down("Control");
  await mouse.move(x + o.w * v.zoom, y + o.h * v.zoom, { steps: 4 });
  await expect.poll(async () => Number(await (await field("Gutter")).inputValue())).toBeCloseTo(20, 0);
  await expect(await field("Margin")).toHaveValue("9");
  expect((await frame(anna)).grids?.[0]).toMatchObject({ gutter: 10, margin: 6 });
  await keyboard.press("Escape");
  await mouse.up();
  await keyboard.up("Control");
  await keyboard.up("Alt");
  await expect(await field("Gutter")).toHaveValue("10");
  await (await field("Margin")).press("Enter");
  await expect.poll(async () => (await frame(stefan)).grids?.[0]).toMatchObject({ gutter: 10, margin: 9 });
});
