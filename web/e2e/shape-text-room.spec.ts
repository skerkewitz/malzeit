// Shape text in a room (shape-text spec, "Shape text and resizing"): a shape that grows with its
// text has the same height for everyone, because the height travels with the text.
import { expect, test } from "./room";

test("A growing shape written by a colleague has the same height for both", { tag: "@regression" }, async ({ people }) => {
  const anna = await people.open("Anna");
  const link = await anna.share();
  const stefan = await people.join("Stefan", link);
  await expect.poll(() => anna.row()).toEqual(["Anna (you)", "Stefan"]);
  await anna.press("r");
  await anna.drag([[300, 300], [500, 350]]);
  await anna.press("v");
  await anna.page.mouse.dblclick(400, 325);
  await anna.page.keyboard.type("one");
  await anna.press("Escape");
  await anna.click(300, 325);
  await (await anna.style("Grow")).click();
  await anna.page.mouse.dblclick(400, 325);
  await anna.page.keyboard.press("End");
  await anna.page.keyboard.type("\ntwo\nthree\nfour");
  await anna.press("Escape");
  await anna.synced();
  const [mine] = await anna.objects();
  expect(mine.h as number).toBeGreaterThan(50);
  await expect.poll(async () => (await stefan.objects())[0]).toEqual(mine);
});
