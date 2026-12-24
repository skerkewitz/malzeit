// frames, "What a frame holds": a frame that two people work in.
import type { BoardObject } from "./fixtures";
import { titleDrawn } from "./frameTitles";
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

test("Two frames into each other at once: both boards agree, one frame moves the other, and one title is drawn", async ({ people }) => {
  const anna = await people.open("Anna");
  const stefan = await people.join("Stefan", await anna.share());
  type Frame = BoardObject & { x: number; y: number; w: number; h: number };
  const frames = async (who: typeof anna) => (await who.objects()) as Frame[];
  const freely = async (who: typeof anna, points: [number, number][]) => {
    await who.page.keyboard.down("Control");
    await who.drag(points);
    await who.page.keyboard.up("Control");
  };
  await anna.press("f");
  await freely(anna, [[100, 250], [300, 450]]);
  await anna.press("f");
  await freely(anna, [[400, 250], [700, 550]]);
  await anna.synced();
  await expect.poll(async () => (await stefan.objects()).length).toBe(2);
  const [left, right] = (await frames(anna)).sort((a, b) => a.x - b.x);

  // Anna's change waits on its way while Stefan makes the right frame small and puts it into the left one.
  let release!: () => void;
  const released = new Promise<void>((resolve) => (release = resolve));
  await anna.page.route("**/api/rooms/*/messages", async (route) => {
    if (route.request().postData()?.includes('"type":"change"')) await released;
    await route.continue();
  });
  const v = await anna.view();
  await anna.press("Escape");
  await freely(anna, [[left.x - v.x, 400], [left.x - v.x + 350, 430]]);
  expect((await anna.find((o) => o.id === left.id))!.frame).toBe(right.id);

  const s = await stefan.view();
  const at = (x: number, y: number): [number, number] => [x - s.x, y - s.y];
  const [x, y] = [right.x, right.y];
  await stefan.press("v");
  await stefan.click(...at(x, y + 200));
  await freely(stefan, [at(x + right.w + 4, y + right.h + 4), at(x + 104, y + 104)]);
  await freely(stefan, [at(x, y + 70), at(left.x + 50, left.y + 120)]);
  expect((await stefan.find((o) => o.id === right.id))!.frame).toBe(left.id);
  await stefan.synced();
  release();
  await anna.synced();
  await expect.poll(async () => JSON.stringify(await stefan.objects())).toBe(JSON.stringify(await anna.objects()));

  const both = await frames(stefan);
  expect(both.map((o) => typeof o.frame)).toEqual(["string", "string"]);
  const outer = both[0].id < both[1].id ? both[0] : both[1];
  const inner = both.find((o) => o !== outer)!;
  for (const who of [anna, stefan]) {
    const view = await who.view();
    expect(await titleDrawn(who, outer.x - view.x, outer.y - view.y)).toBe(true);
    expect(await titleDrawn(who, inner.x - view.x, inner.y - view.y)).toBe(false);
  }
  await stefan.press("Escape");
  await freely(stefan, [at(outer.x + 10, outer.y - 9), at(outer.x + 40, outer.y + 11)]);
  await stefan.synced();
  const moved = await frames(stefan);
  for (const o of both) {
    const now = moved.find((m) => m.id === o.id)!;
    expect([Math.round(now.x - o.x), Math.round(now.y - o.y)]).toEqual([30, 20]);
  }
});
