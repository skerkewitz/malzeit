// The fill and the outline of frames with others in the room, and from the coding agent's tool.
import { readFileSync } from "node:fs";
import { type Changed, test } from "./agent";
import { expect } from "./room";

test("Two people take away both: with None picked for the fill and for the outline, both see the edge", async ({ people }) => {
  const stefan = await people.open("Stefan");
  await stefan.press("f");
  await stefan.drag([[300, 300], [600, 500]]);
  const anna = await people.join("Anna", await stefan.share());
  await expect.poll(async () => (await anna.objects()).length).toBe(1);
  for (const person of [stefan, anna]) {
    await person.press("v");
    await person.press("Control+a");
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
  expect((await stefan.objects())[0]).not.toHaveProperty("fill");
  send();
  for (const person of [stefan, anna]) {
    await expect.poll(async () => (await person.objects())[0]).toMatchObject({ outline: "none", fill: "none" });
    await person.deselect();
    const [frame, view] = [(await person.objects())[0] as unknown as { x: number; y: number }, await person.view()];
    await person.page.mouse.move(900, 700);
    await expect.poll(() => person.ink(frame.x - view.x, frame.y + 100 - view.y, 1)).toBeGreaterThan(0);
  }
});

test("The agent adds a dark frame: the people see it, and its picture shows it", async ({ people, agent }) => {
  const stefan = await people.open("Stefan");
  await agent.join(await stefan.share());
  const { x, y } = await stefan.area();
  const look = { fill: "#1b3a5c", outline: "dashed", color: "red", width: 6 };
  const { added } = await agent.run<Changed>(["change", "-"], [{ add: { id: "f", type: "frame", name: "Screen", x: x + 300, y: y + 300, w: 300, h: 200, ...look } }]);
  await expect.poll(() => stefan.find((o) => o.id === added.f)).toMatchObject({ ...look, color: "#e03131" });
  await stefan.page.mouse.move(900, 700);
  await expect.poll(() => stefan.colorAt(450, 400, 0)).toBe("#1b3a5c");
  const { file } = await agent.run<{ file: string }>(["look"]);
  const png = readFileSync(file).toString("base64");
  const middle = await stefan.page.evaluate(async (png) => {
    const image = new Image();
    image.src = `data:image/png;base64,${png}`;
    await image.decode();
    const canvas = Object.assign(document.createElement("canvas"), { width: image.naturalWidth, height: image.naturalHeight });
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(image, 0, 0);
    return [...ctx.getImageData(canvas.width >> 1, canvas.height >> 1, 1, 1).data];
  }, png);
  expect(middle).toEqual([27, 58, 92, 255]);
});
