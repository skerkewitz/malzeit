// frames, "What a frame holds": a frame that two people work in.
import type { BoardObject } from "./fixtures";
import { expect, test } from "./room";

// The frame tool goes back to Select, and each object is drawn after its key.
test.use({ keepTool: false });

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

test("Grids in a room: the columns Anna adds show on Stefan's frame", async ({ people }) => {
  const anna = await people.open("Anna");
  const stefan = await people.join("Stefan", await anna.share());
  await anna.press("f");
  await anna.page.keyboard.down("Control");
  await anna.drag([[100, 200], [500, 500]]);
  await anna.page.keyboard.up("Control");
  await anna.quickBar().getByRole("button", { name: "Grids", exact: true }).click();
  await anna.page.getByRole("dialog", { name: "Frame grids" }).getByRole("button", { name: "Add grid" }).click();
  await anna.synced();
  await expect.poll(async () => ((await stefan.objects())[0] as BoardObject & { grids?: unknown[] }).grids).toEqual([
    { kind: "columns", count: 12, align: "stretch", gutter: 20, margin: 20, size: 60, offset: 0, color: "#e03131", opacity: 0.1 },
  ]);
  // The first column of 11.67 from 120 shows on Stefan's board, the margin before it does not.
  await stefan.frame();
  expect(await stefan.colorAt(125, 350, 0)).not.toBe("#ffffff");
  expect(await stefan.colorAt(110, 350, 0)).toBe("#ffffff");
});
