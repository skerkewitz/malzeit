// The width of a text with several people in a room (board-files spec, "Widths of texts in a file").
import { expect, test } from "./room";

test("A width in a room: the others see the text wrap at the width one gave it by its side", async ({ people }) => {
  const anna = await people.open("Anna");
  await anna.press("t");
  await anna.click(200, 300);
  await anna.page.keyboard.type("The quick brown fox jumps over the lazy dog");
  await anna.press("Escape");
  await anna.press("v");
  const stefan = await people.join("Stefan", await anna.share());
  const [id] = await anna.ids();
  const theirs = async () => (await stefan.find((o) => o.id === id))?.w;
  await anna.click(250, 315);
  const frame = (await anna.selectionBox())!;
  const y = (frame.y1 + frame.y2) / 2;
  await anna.drag([[frame.x2 - 4, y], [frame.x2 - 154, y]]);
  const mine = (await anna.objects())[0].w as number;
  expect(mine).toBeGreaterThan(24);
  await expect.poll(theirs).toBe(mine);
  // Undo takes it away for both.
  await anna.press("Control+z");
  await expect.poll(theirs).toBeUndefined();
});
