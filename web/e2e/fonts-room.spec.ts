// Fonts with several people in a room (drawing-style spec).
import { expect, test } from "./room";

test("Point at a font in a room: the others do not see it until it is picked", async ({ people }) => {
  const anna = await people.open("Anna");
  await anna.press("t");
  await anna.click(400, 300);
  await anna.page.keyboard.type("Quarterly plan");
  await anna.press("Escape");
  await anna.press("v");
  const ben = await people.join("Ben", await anna.share());
  const id = (await anna.ids())[0];
  await anna.click(410, 314);
  expect(await anna.selection()).toEqual([id]);
  const seen = () => ben.page.evaluate(() => document.querySelector("canvas")!.toDataURL());
  const before = await seen();
  const mono = anna.inspector().getByRole("button", { name: "Mono font", exact: true });
  await mono.hover();
  await anna.frame();
  // Something that is sent, after what must not be.
  await anna.page.mouse.move(700, 600);
  await mono.hover();
  await anna.synced();
  await ben.writesDone();
  expect(await ben.find((o) => o.id === id)).toMatchObject({ font: "sans" });
  expect(await seen()).toBe(before);
  await mono.click();
  await expect.poll(async () => (await ben.find((o) => o.id === id))?.font).toBe("mono");
  await expect.poll(seen).not.toBe(before);
});
