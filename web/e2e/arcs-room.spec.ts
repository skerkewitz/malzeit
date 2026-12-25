// Arcs with others in the room: "Arcs in a room" in shared-board, and "Arcs and flat ends from the tool" in room-agent.
import { type Changed, test } from "./agent";
import { expect, type Person } from "./room";

test("Two people turn one end each: both see both", async ({ people }) => {
  const stefan = await people.open("Stefan");
  await stefan.chooseShape("Arc");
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
  const type = async (person: Person, name: string, value: string) => {
    await person.inspector().getByRole("spinbutton", { name, exact: true }).fill(value);
    await person.page.keyboard.press("Enter");
  };
  await type(anna, "Arc end", "90");
  await type(stefan, "Arc start", "270");
  expect((await stefan.objects())[0]).not.toHaveProperty("arcEnd");
  send();
  for (const person of [stefan, anna]) await expect.poll(async () => (await person.objects())[0]).toMatchObject({ arcStart: 270, arcEnd: 90 });
});

test("The agent draws a gauge; An arc to 360: with its value, and an answer that says the angles", async ({ people, agent }) => {
  const stefan = await people.open("Stefan");
  await agent.join(await stefan.share());
  const area = await stefan.area();
  const gauge = { type: "shape", shape: "arc", x: area.x + 300, y: area.y + 300, w: 200, h: 200, width: 12, ends: "flat", text: "75 %" };
  const { added } = await agent.run<Changed>(["change", "-"], [{ add: { id: "gauge", arcEnd: 45, ...gauge } }]);
  await expect.poll(async () => stefan.find((o) => o.id === added.gauge)).toMatchObject({ shape: "arc", arcEnd: 45, ends: "flat", text: "75 %" });
  await expect(agent.run(["change", "-"], [{ add: { id: "wrong", arcEnd: 360, ...gauge } }])).rejects.toThrow(/from 0 to below 360/);
  expect(await stefan.objects()).toHaveLength(1);
});
