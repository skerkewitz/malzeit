// Hidden titles of frames with others in the room, and from the coding agent's tool.
import { type Changed, test } from "./agent";
import { titleDrawn } from "./frameTitles";
import { expect } from "./room";

test("A hidden title in a room: Anna hides it, and Stefan's board has no tab either", async ({ people }) => {
  const stefan = await people.open("Stefan");
  await stefan.press("f");
  await stefan.drag([[300, 300], [600, 500]]);
  const anna = await people.join("Anna", await stefan.share());
  await expect.poll(async () => (await anna.objects()).length).toBe(1);
  await stefan.deselect();
  await stefan.page.mouse.move(900, 700);
  await expect.poll(() => titleDrawn(stefan, 300, 300)).toBe(true);
  await anna.press("v");
  await anna.press("Control+a");
  await anna.inspector().getByRole("button", { name: "Hide title" }).click();
  await expect.poll(async () => (await stefan.objects())[0]).toMatchObject({ hideTitle: true });
  await expect.poll(() => titleDrawn(stefan, 300, 300)).toBe(false);
});

test("The agent hides a title: the people see no tab, and its picture has none", async ({ people, agent }) => {
  const stefan = await people.open("Stefan");
  await agent.join(await stefan.share());
  const { x, y } = await stefan.area();
  const { added } = await agent.run<Changed>(["change", "-"], [{ add: { id: "f", type: "frame", name: "Screen", x: x + 300, y: y + 300, w: 300, h: 200 } }]);
  await stefan.page.mouse.move(900, 700);
  await expect.poll(() => titleDrawn(stefan, 300, 300)).toBe(true);
  type Look = { area: { h: number } };
  const before = await agent.run<Look>(["look", "--frame", "Screen"]);
  await agent.run(["change", "-"], [{ set: added.f, props: { hideTitle: true } }]);
  await expect.poll(() => stefan.find((o) => o.id === added.f)).toMatchObject({ hideTitle: true });
  await expect.poll(() => titleDrawn(stefan, 300, 300)).toBe(false);
  const after = await agent.run<Look>(["look", "--frame", "Screen"]);
  expect(before.area.h - after.area.h).toBeCloseTo(22, 0);
});
