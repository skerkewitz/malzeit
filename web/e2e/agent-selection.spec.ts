// An agent asks what a person has selected (room-agent spec, "Know what a person has selected"; ADR-6J3ZCCPQ): its tool,
// the server and the open pages. agent/tests/test_selection.py and server/tests/test_looks.py prove the rest.
import { box, type Changed, test } from "./agent";
import { type BoardObject } from "./fixtures";
import { expect } from "./room";

interface Selected {
  person: string;
  objects: BoardObject[];
  nothing_selected?: true;
}

test("This note; Nothing selected: the agent gets what the person has selected, and that it is nothing", async ({ people, agent }) => {
  const stefan = await people.open("Stefan");
  await agent.join(await stefan.share());
  const { x, y } = await stefan.area();
  const { added } = await agent.run<Changed>(["change", "-"], [box("a", x + 300, y + 300), box("b", x + 600, y + 300)]);
  await expect.poll(async () => (await stefan.objects()).length).toBe(2);
  expect(await agent.run<Selected>(["selection", "Stefan"])).toEqual({ person: "Stefan", objects: [], nothing_selected: true });
  await stefan.page.keyboard.press("v");
  await stefan.page.mouse.click(660, 340);
  await expect.poll(() => stefan.selection()).toEqual([added.b]);
  const { objects } = await agent.run<Selected>(["selection", "Stefan"]);
  expect(objects).toHaveLength(1);
  expect(objects[0]).toMatchObject({ id: added.b, goes_by: "b", type: "shape", fill: "#a5d8ff", w: 120, h: 80 });
  // Also when the page is hidden and no animation frame comes.
  await stefan.page.evaluate(() => (window.requestAnimationFrame = () => 0));
  expect((await agent.run<Selected>(["selection", "Stefan"])).objects).toEqual(objects);
});

test("Claude asks for Stefan's selection: he sees the eye and the time, and Anna sees neither", async ({ people, agent }) => {
  const stefan = await people.open("Stefan");
  const link = await stefan.share();
  const anna = await people.join("Anna", link);
  await agent.join(link);
  const claude = (person: typeof stefan) => person.page.getByRole("button", { name: "Claude (AI)" });
  for (const person of [stefan, anna]) await expect(claude(person)).toBeVisible();
  await agent.run<Selected>(["selection", "Stefan"]);
  const eye = claude(stefan).locator(".looked");
  await expect(eye).toBeVisible();
  expect(await stefan.tip(claude(stefan))).toMatch(/^Follow Claude \(AI\) Saw what you have selected at \d/);
  await eye.evaluate((el) => el.getAnimations().forEach((a) => a.finish()));
  await expect(eye).toBeHidden();
  // A later change of the agent has reached Anna, so an eye would have come before it.
  await agent.run(["change", "-"], [box("a", 0, 0)]);
  await expect.poll(async () => (await anna.objects()).length).toBe(1);
  await expect(claude(anna).locator(".looked")).toHaveCount(0);
  expect(await anna.tip(claude(anna))).toBe("Follow Claude (AI)");
  // A picture has a time of its own beside that of the selection.
  await agent.run(["look"]);
  await expect.poll(() => stefan.tip(claude(stefan))).toMatch(/Looked at a picture of the board at .*Saw what you have selected at/);
  await expect(eye).toBeVisible();
});
