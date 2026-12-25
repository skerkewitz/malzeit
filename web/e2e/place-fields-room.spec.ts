// The position fields of the inspector while somebody else in the room drags the object (inspector spec,
// "Position and size").
import { expect, test } from "./room";

// Each object is drawn after its key and stays selected.
test.use({ keepTool: false });

test("Somebody else drags it: X follows before the release, and a value being typed stays", async ({ people }) => {
  const anna = await people.open("Anna");
  await anna.press("r");
  await anna.drag([[300, 300], [500, 400]]);
  const stefan = await people.join("Stefan", await anna.share());
  await anna.press("v");
  await anna.click(350, 300);
  await expect(await anna.placeField("X")).toHaveValue("300");
  await stefan.press("v");
  const o = (await stefan.objects())[0] as unknown as { x: number; y: number };
  const v = await stefan.view();
  const [x, y] = [(o.x + 50 - v.x) * v.zoom, (o.y - v.y) * v.zoom];
  await stefan.page.mouse.move(x, y);
  await stefan.page.keyboard.down("Control");
  await stefan.page.mouse.down();
  await stefan.page.mouse.move(x + 100 * v.zoom, y, { steps: 4 });
  await expect(await anna.placeField("X")).toHaveValue("400");
  // Not recorded yet: the shared board has it where it was.
  expect(await anna.objects()).toMatchObject([{ x: 300 }]);

  await (await anna.placeField("Height")).fill("250");
  await stefan.page.mouse.move(x + 150 * v.zoom, y, { steps: 4 });
  await expect(await anna.placeField("X")).toHaveValue("450");
  await expect(await anna.placeField("Height")).toHaveValue("250");
  await (await anna.placeField("X")).fill("7");
  await stefan.page.mouse.move(x + 200 * v.zoom, y, { steps: 4 });
  await stefan.page.mouse.up();
  await stefan.synced();
  await expect.poll(async () => (await anna.objects())[0]).toMatchObject({ x: 500 });
  await expect(await anna.placeField("X")).toHaveValue("7");
  await (await anna.placeField("X")).press("Escape");
  await expect(await anna.placeField("X")).toHaveValue("500");
});
