// Gradients with others in the room: "Gradients in a room" in shared-board, and "Gradients from the tool" in room-agent.
import { type Changed, test } from "./agent";
import { expect } from "./room";

test("One turns the gradient, another picks the first colour: both see both", async ({ people }) => {
  const stefan = await people.open("Stefan");
  await stefan.chooseShape("Rectangle");
  await (await stefan.style("Light blue")).click();
  await (await stefan.setting("button", "Linear fill")).click();
  await stefan.drag([[400, 300], [600, 500]]);
  const anna = await people.join("Anna", await stefan.share());
  await expect.poll(async () => (await anna.objects())[0]).toMatchObject({ fill: "#d0ebff", gradient: { kind: "linear", to: [0.5, 1] } });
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
  const angle = await anna.setting("spinbutton", "Gradient angle");
  await angle.fill("90");
  await anna.page.keyboard.press("Enter");
  await (await stefan.style("Set the first colour")).click();
  await (await stefan.style("Light green")).click();
  expect((await stefan.objects())[0]).toMatchObject({ gradient: { to: [0.5, 1] } });
  send();
  for (const person of [stefan, anna]) await expect.poll(async () => (await person.objects())[0]).toMatchObject({ fill: "#d3f9d8", gradient: { from: [0, 0.5], to: [1, 0.5] } });
});

test("The agent draws a knob; A gradient that is none: with its light from above, and an answer that says what one is", async ({ people, agent }) => {
  const stefan = await people.open("Stefan");
  await agent.join(await stefan.share());
  const area = await stefan.area();
  const gradient = { kind: "radial", from: [0.35, 0.3], to: [1, 0.6], stops: [[1, "grey"]] };
  const knob = { type: "shape", shape: "ellipse", x: area.x + 300, y: area.y + 300, w: 120, h: 120, fill: "#ffffff" };
  const { added } = await agent.run<Changed>(["change", "-"], [{ add: { id: "knob", ...knob, gradient } }]);
  await expect.poll(async () => stefan.find((o) => o.id === added.knob)).toMatchObject({ gradient: { ...gradient, stops: [[1, "#868e96"]] } });
  await expect(agent.run(["change", "-"], [{ add: { id: "wrong", ...knob, gradient: { ...gradient, kind: "conic" } } }])).rejects.toThrow(/"linear" or "radial"/);
  expect(await stefan.objects()).toHaveLength(1);
});
