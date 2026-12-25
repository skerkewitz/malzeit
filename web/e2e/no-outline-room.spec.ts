// Shapes without an outline with others in the room: "No shape vanishes" in drawing-style, and "Shapes without an
// outline from the tool" in room-agent.
import { type Changed, test } from "./agent";
import { expect, type Person } from "./room";

/** Whether a line shows on the left edge of a shape at the board's (x, y): each person has a view of their own. */
const lined = async (person: Person, x: number, y: number) => {
  await person.frame();
  const view = await person.view();
  return (await person.ink(x - 4 - view.x, y - view.y, 0)) > 200;
};

test("Two people take away one half each: with neither fill nor outline picked, both see a solid line", async ({ people }) => {
  const stefan = await people.open("Stefan");
  await stefan.press("r");
  await (await stefan.style("Light blue")).click();
  await stefan.width(12);
  await stefan.drag([[400, 300], [600, 500]]);
  const anna = await people.join("Anna", await stefan.share());
  await expect.poll(async () => (await anna.objects()).length).toBe(1);
  for (const person of [stefan, anna]) {
    await person.press("v");
    await person.click(500, 400);
  }
  // Anna's change waits on its way, so that Stefan still sees the fill when he picks None.
  let send = () => {};
  const held = new Promise<void>((resolve) => (send = resolve));
  await anna.page.route("**/api/**", async (route) => {
    if (route.request().method() === "POST") await held;
    await route.continue();
  });
  await (await anna.style("No fill")).click();
  await (await stefan.style("No outline")).click();
  await expect.poll(async () => (await anna.objects())[0]).toMatchObject({ outline: "none" });
  expect((await stefan.objects())[0]).toHaveProperty("fill");
  send();
  for (const person of [stefan, anna]) {
    await expect.poll(async () => (await person.objects())[0]).toMatchObject({ outline: "none" });
    await expect.poll(async () => (await person.objects())[0]).not.toHaveProperty("fill");
    await person.press("Escape");
    await expect.poll(() => lined(person, 400, 400)).toBe(true);
  }
});

test("The agent adds an area without an outline: the fill shows without a line around it", async ({ people, agent }) => {
  const stefan = await people.open("Stefan");
  await agent.join(await stefan.share());
  const area = await stefan.area();
  const { added } = await agent.run<Changed>(["change", "-"], [{ add: { id: "bar", type: "shape", shape: "rect", x: area.x + 300, y: area.y + 300, w: 200, h: 100, width: 12, fill: "#a5d8ff", outline: "none" } }]);
  await expect.poll(async () => stefan.find((o) => o.id === added.bar)).toMatchObject({ outline: "none" });
  await expect.poll(() => stefan.colorAt(302, 350, 0)).toBe("#a5d8ff");
  expect(await lined(stefan, area.x + 300, area.y + 350)).toBe(false);
});
