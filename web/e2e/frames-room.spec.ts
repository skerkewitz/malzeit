// frames, "What a frame holds": a frame that two people work in.
import type { BoardObject } from "./fixtures";
import { expect, test } from "./room";

test("A frame in a room: a rectangle Stefan draws in Anna's frame moves with it on both boards", async ({ people }) => {
  const anna = await people.open("Anna");
  const stefan = await people.join("Stefan", await anna.share());
  await anna.press("f");
  await anna.drag([[150, 250], [500, 550]]);
  await anna.synced();
  await expect.poll(async () => (await stefan.objects()).length).toBe(1);
  await stefan.press("r");
  await stefan.drag([[250, 350], [350, 420]]);
  await stefan.synced();
  await expect.poll(async () => (await anna.objects()).length).toBe(2);
  const [frame, rect] = (await anna.objects()) as (BoardObject & { x: number; y: number })[];
  expect(rect.frame).toBe(frame.id);
  await anna.press("Escape");
  const v = await anna.view();
  const [x, y] = [frame.x - v.x + 10, frame.y - v.y - 9];
  await anna.drag([[x, y], [x + 100, y + 50]]);
  await anna.synced();
  await expect.poll(async () => JSON.stringify(await stefan.objects())).toBe(JSON.stringify(await anna.objects()));
  const [movedFrame, movedRect] = (await stefan.objects()) as (BoardObject & { x: number; y: number })[];
  expect(movedFrame.x).toBeGreaterThan(frame.x + 50);
  expect(movedRect.x - rect.x).toBeCloseTo(movedFrame.x - frame.x, 6);
  expect(movedRect.y - rect.y).toBeCloseTo(movedFrame.y - frame.y, 6);
});
