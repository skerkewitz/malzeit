// Opacity with others in the room: a coding agent's group, and two people at once (object-opacity and room-agent specs).
import { type Changed, test } from "./agent";
import { expect } from "./room";

test("An agent fades a group: everyone sees it pale, and the inspector says 40%", async ({ people, agent }) => {
  const stefan = await people.open("Stefan");
  await agent.join(await stefan.share());
  const { x, y } = await stefan.area();
  const shape = (id: string, dx: number, w: number, fill: string) => ({ add: { id, type: "shape", shape: "rect", x: x + 300 + dx, y: y + 300 + dx, w, h: w, fill, outline: "none", groups: ["panel"], groupOpacity: { panel: 0.4 } } });
  const { added } = await agent.run<Changed>(["change", "-"], [shape("low", 0, 200, "#1e1e1e"), shape("top", 50, 50, "#ffffff")]);
  await expect.poll(async () => stefan.find((o) => o.id === added.top)).toBeTruthy();
  await expect.poll(() => stefan.ink(480, 480)).toBeGreaterThan(95);
  expect(await stefan.ink(480, 480)).toBeLessThan(110);
  // White all the way: nothing of what is below it in the group.
  expect(await stefan.colorAt(375, 375, 0)).toBe("#ffffff");
  await stefan.press("v");
  await stefan.click(480, 480);
  expect(await stefan.selection()).toHaveLength(2);
  await expect(await stefan.setting("spinbutton", "Opacity in percent")).toHaveValue("40");
});

test("Others see a group fade, and when its objects say different things both see the lowest one's", { tag: "@regression" }, async ({ people }) => {
  const stefan = await people.open("Stefan");
  await stefan.press("r");
  await (await stefan.style("Light blue")).click();
  await stefan.drag([[300, 300], [400, 400]]);
  await stefan.press("r");
  await stefan.drag([[500, 300], [600, 400]]);
  await stefan.press("Control+a");
  await stefan.press("Control+g");
  const anna = await people.join("Anna", await stefan.share());
  await expect.poll(async () => (await anna.objects()).length).toBe(2);
  const field = (person: typeof stefan) => person.setting("spinbutton", "Opacity in percent");
  await stefan.press("Control+a");
  await (await field(stefan)).fill("40");
  await (await field(stefan)).press("Enter");
  await stefan.synced();
  await anna.press("v");
  await anna.press("Control+a");
  await expect(await field(anna)).toHaveValue("40");
  // Anna locks nothing and groups nothing: only the upper one's value goes, as when it came into the group just then.
  await stefan.press("Escape");
  await stefan.click(550, 350);
  await stefan.page.mouse.dblclick(550, 350);
  await expect.poll(async () => (await stefan.selection()).length).toBe(1);
  await (await field(stefan)).fill("50");
  await (await field(stefan)).press("Enter");
  await stefan.synced();
  await expect.poll(async () => (await anna.objects()).map((o) => [o.opacity ?? 1, Object.values(o.groupOpacity as Record<string, number>)[0]])).toEqual([[1, 0.4], [0.5, 0.4]]);
  await expect(await field(anna)).toHaveValue("40");
});
