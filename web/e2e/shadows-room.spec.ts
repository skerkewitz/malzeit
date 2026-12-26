// Shadows with others in the room: "Shadows in a room" in shared-board, and "Shadows from the tool" in room-agent.
import { type Changed, test } from "./agent";
import { expect } from "./room";

test("One raises, another fills: both see both", async ({ people }) => {
  const stefan = await people.open("Stefan");
  await stefan.chooseShape("Rectangle");
  await (await stefan.style("Light blue")).click();
  await stefan.drag([[400, 300], [600, 500]]);
  const anna = await people.join("Anna", await stefan.share());
  await expect.poll(async () => (await anna.objects()).length).toBe(1);
  for (const person of [stefan, anna]) {
    await person.press("v");
    await person.press("Control+a");
  }
  // Anna's change waits on its way, so that neither has seen the other's.
  let send = () => {};
  const held = new Promise<void>((resolve) => (send = resolve));
  await anna.page.route("**/api/**", async (route) => {
    if (route.request().method() === "POST") await held;
    await route.continue();
  });
  await (await anna.setting("button", "Raised shadow")).click();
  await (await stefan.style("Light green")).click();
  expect((await stefan.objects())[0]).not.toHaveProperty("shadow");
  send();
  for (const person of [stefan, anna]) await expect.poll(async () => (await person.objects())[0]).toMatchObject({ fill: "#d3f9d8", shadow: "raised" });
});

test("The agent raises a button; A shadow that is none: by a look and by numbers, and an answer that says what one is", async ({ people, agent }) => {
  const stefan = await people.open("Stefan");
  await agent.join(await stefan.share());
  const area = await stefan.area();
  const button = { type: "shape", shape: "rect", x: area.x + 300, y: area.y + 300, w: 120, h: 60, fill: "#ffffff" };
  const own = { x: 0, y: 4, blur: 6, color: "blue" };
  const { added } = await agent.run<Changed>(["change", "-"], [{ add: { id: "one", ...button, shadow: "raised" } }, { add: { id: "two", ...button, y: area.y + 450, shadow: own } }]);
  await expect.poll(async () => stefan.find((o) => o.id === added.one)).toMatchObject({ shadow: "raised" });
  await expect.poll(async () => stefan.find((o) => o.id === added.two)).toMatchObject({ shadow: { ...own, color: "#1971c2" } });
  await expect(agent.run(["change", "-"], [{ add: { id: "wrong", ...button, shadow: "floating" } }])).rejects.toThrow(/"raised", "sunken" or/);
  expect(await stefan.objects()).toHaveLength(2);
});
