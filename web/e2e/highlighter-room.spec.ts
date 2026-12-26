// The highlighter with others in the room: "In a room" in highlighter, "The agent marks a text" in room-agent.
import { type Changed, test } from "./agent";
import { expect } from "./room";

test("Others see the mark grow: as ink before the release and after it", async ({ people }) => {
  const stefan = await people.open("Stefan");
  await stefan.press("r");
  await (await stefan.style("Light blue")).click();
  await stefan.drag([[300, 300], [500, 400]]);
  const anna = await people.join("Anna", await stefan.share());
  await expect.poll(async () => (await anna.objects()).length).toBe(1);
  const colour = async () => {
    const view = await anna.view();
    return anna.colorAt(400 - view.x, 350 - view.y, 0);
  };
  await stefan.press("h");
  await stefan.page.mouse.move(250, 350);
  await stefan.page.mouse.down();
  await stefan.page.mouse.move(600, 350, { steps: 5 });
  await expect.poll(colour).toBe("#d0d83b");
  expect(await anna.objects()).toHaveLength(1);
  await stefan.page.mouse.up();
  await expect.poll(async () => (await anna.objects()).at(-1)).toMatchObject({ type: "stroke", highlight: true });
  await expect.poll(colour).toBe("#d0d83b");
});

test("The agent marks a text: its mark is yellow, broad and readable", async ({ people, agent }) => {
  const stefan = await people.open("Stefan");
  await agent.join(await stefan.share());
  const { x, y } = await stefan.area();
  const { added } = await agent.run<Changed>(["change", "-"], [{ add: { id: "mark", type: "stroke", points: [x + 200, y + 300, x + 500, y + 300], highlight: true } }]);
  await expect.poll(async () => stefan.find((o) => o.id === added.mark)).toMatchObject({ highlight: true, color: "#ffeb3b", width: 30 });
  await expect.poll(() => stefan.colorAt(300, 300, 0)).toBe("#ffeb3b");
});
