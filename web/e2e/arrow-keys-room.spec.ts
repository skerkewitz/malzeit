// The arrow keys in a room (move-and-resize spec, "A run of arrow keys"; ADR-6J3HXCZ2).
import { expect, test } from "./room";

test("Steps in a room: Anna sees the note move while Stefan holds the key, and gets one change", async ({ people }) => {
  const stefan = await people.open("Stefan");
  await stefan.press("n");
  await stefan.click(400, 300);
  await stefan.press("Escape");
  const anna = await people.join("Anna", await stefan.share());
  await expect.poll(async () => (await anna.objects()).length).toBe(1);
  const [{ x }] = (await anna.objects()) as unknown as { x: number }[];
  await stefan.press("v");
  await stefan.click(330, 230);
  await stefan.synced();
  // Joining showed her the whole board, in another place than his; the spots are away from his pointer.
  const view = await anna.view();
  const spot = (bx: number): [number, number] => [(bx - view.x) * view.zoom, (370 - view.y) * view.zoom];
  const changes = await anna.boardChanges();
  const { keyboard } = stefan.page;
  await keyboard.down("Shift");
  for (let i = 0; i < 30; i++) await keyboard.down("ArrowRight");
  // The key is still down, and nothing is recorded yet.
  await expect.poll(() => anna.colorAt(...spot(x + 450))).toBe("#ffec99");
  expect(await anna.ink(...spot(x + 50))).toBe(0);
  expect((await anna.objects())[0]).toMatchObject({ x });
  await keyboard.up("ArrowRight");
  await keyboard.up("Shift");
  await expect.poll(async () => (await anna.objects())[0]).toMatchObject({ x: x + 300 });
  expect(await anna.boardChanges()).toBe(changes + 1);
});
