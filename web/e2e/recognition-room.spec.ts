// Shape recognition in a room (shape-recognition spec, "Recognition in a room").
import { expect, test } from "./room";
import { kindOf } from "./fixtures";

test("A colleague's box: the stroke grows, then a rectangle; the colleague's undo leaves it", async ({ people }) => {
  const anna = await people.open("Anna");
  const link = await anna.share();
  const stefan = await people.join("Stefan", link);
  await expect.poll(() => anna.row()).toEqual(["Anna (you)", "Stefan"]);
  await anna.button("Recognise shapes").click();
  const mouse = anna.page.mouse;
  await mouse.move(300, 300);
  await mouse.down();
  for (const [x, y] of [[500, 300], [500, 450], [300, 450]] as const) await mouse.move(x, y, { steps: 12 });
  // Still drawing: Stefan sees the stroke so far, and it is not on the board yet.
  await expect.poll(() => stefan.ink(500, 375, 3)).toBeGreaterThan(0);
  expect(await stefan.objects()).toEqual([]);
  await mouse.move(300, 304, { steps: 12 });
  await mouse.up();
  await expect.poll(async () => (await stefan.objects()).map(kindOf)).toEqual(["rect"]);
  await expect(stefan.history("Undo")).toBeDisabled();
  await stefan.press("Control+z");
  expect((await stefan.objects()).map(kindOf)).toEqual(["rect"]);
  await anna.synced();
  expect((await anna.objects()).map(kindOf)).toEqual(["rect"]);
});
