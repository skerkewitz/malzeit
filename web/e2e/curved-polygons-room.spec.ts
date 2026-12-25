// Smooth corners changed by two people (shared-board spec, "Smooth corners in a room").
import { openFile } from "./files";
import { expect, test } from "./room";

test("Two change the corners of a polygon: Ben adds a corner before the one that Anna made smooth", async ({ people }) => {
  const anna = await people.open("Anna");
  await openFile(anna, "p.malzeit", JSON.stringify({ malzeit: 20, objects: [{ id: "p", type: "shape", shape: "polygon", x: 300, y: 300, w: 200, h: 200, color: "#1e1e1e", width: 3, corners: [[0, 0], [1, 0], [1, 1], [0, 1]] }] }));
  const ben = await people.join("Ben", await anna.share());
  for (const person of [anna, ben]) {
    const { x, y } = await person.view();
    await person.drag([[600, 400], [600 + x, 400 + y]], { button: "middle" });
    await expect.poll(() => person.view()).toEqual({ x: 0, y: 0, zoom: 1 });
  }
  const smooth = async () => ((await ben.objects())[0] as { smooth?: number[] }).smooth;
  await anna.press("v");
  await anna.press("Control+a");
  await anna.page.keyboard.down("Alt");
  await anna.click(500, 500);
  await anna.page.keyboard.up("Alt");
  await expect.poll(smooth).toEqual([2]);
  await ben.press("v");
  await ben.press("Control+a");
  await ben.drag([[400, 300], [400, 250], [400, 220]]);
  await ben.synced();
  expect((await ben.objects())[0]).toMatchObject({ corners: [[0, expect.any(Number)], [0.5, 0], [1, expect.any(Number)], [1, 1], [0, 1]], smooth: [3] });
  await expect.poll(() => anna.objects()).toEqual(await ben.objects());
});
