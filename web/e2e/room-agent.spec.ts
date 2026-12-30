// A coding agent in a room (room-agent spec): its tool, agent/malzeit-room/room.py, run as an agent
// runs it, and what a person in the same room sees. agent/tests/ proves the rest of the spec.
import { readFileSync, writeFileSync } from "node:fs";
import { box, type Changed, test } from "./agent";
import { type BoardObject } from "./fixtures";
import { images, pastePicture } from "./pictures";
import { expect, type Person } from "./room";

const read = (path: string): unknown => JSON.parse(readFileSync(new URL(`../../${path}`, import.meta.url), "utf8"));

const find = async (person: Person, id: string): Promise<BoardObject | undefined> => person.find((o) => o.id === id);

test("Claude joins; The agent leaves: it is in the row of people until it leaves, and its drawing stays", async ({ people, agent }) => {
  const stefan = await people.open("Stefan");
  const link = await stefan.share();
  await agent.join(link);
  await expect.poll(() => stefan.row()).toContainEqual(expect.stringContaining("Claude (AI)"));
  await agent.run(["change", "-"], [box("a", 300, 300)]);
  await expect.poll(async () => (await stefan.objects()).length).toBe(1);
  await agent.run(["leave"]);
  await expect.poll(() => stefan.row()).not.toContainEqual(expect.stringContaining("Claude (AI)"));
  expect(await stefan.objects()).toHaveLength(1);
});

test("Two boxes and an arrow: they appear together, and the arrow follows a box that is moved", async ({ people, agent }) => {
  const stefan = await people.open("Stefan");
  await agent.join(await stefan.share());
  const area = await stefan.area();
  const { added } = await agent.run<Changed>(["change", "-"], [
    { add: { id: "line", type: "connector", start: "a", end: "b", endHead: "arrow" } },
    box("a", area.x + 200, area.y + 300),
    box("b", area.x + 600, area.y + 300),
  ]);
  await expect.poll(async () => (await stefan.objects()).length).toBe(3);
  await stefan.frame();
  expect(await stefan.colorAt(260, 325)).toBe("#a5d8ff");
  expect(await stefan.ink(460, 340)).toBeGreaterThan(200);
  await stefan.page.keyboard.press("v");
  await stefan.drag([[660, 325], [660, 525]]);
  const [b, line] = [await find(stefan, added.b), await find(stefan, added.line)];
  expect(b!.y as number).toBeGreaterThan(area.y + 450);
  expect(line!.y2).toBeCloseTo((b!.y as number) + 40);
  expect(line!.y1).toBeCloseTo(area.y + 340);
});

test("A box with an arrow: the agent is told that Stefan moved the box, and nothing about the arrow", async ({ people, agent }) => {
  const stefan = await people.open("Stefan");
  await agent.join(await stefan.share());
  const area = await stefan.area();
  const { added } = await agent.run<Changed>(["change", "-"], [
    { add: { type: "connector", start: "a", end: "b", endHead: "arrow" } },
    box("a", area.x + 200, area.y + 300),
    box("b", area.x + 600, area.y + 300),
  ]);
  await expect.poll(async () => (await stefan.objects()).length).toBe(3);
  await agent.run(["read"]);
  await stefan.page.keyboard.press("v");
  await stefan.drag([[660, 325], [660, 525]]);
  type Told = { added: unknown[]; removed: unknown[]; changed: { id: string; by: string; props: object }[] };
  let told: Told | undefined;
  await expect.poll(async () => (told = await agent.run<Told>(["read", "--changes"])).changed.length).toBeGreaterThan(0);
  const moved = await find(stefan, added.b);
  expect(told).toMatchObject({ added: [], removed: [], changed: [{ id: added.b, by: "Stefan", props: { y: moved!.y } }] });
  expect(told!.changed).toHaveLength(1);
  expect(await agent.run(["read", "--changes"])).toMatchObject({ added: [], changed: [], removed: [] });
});

test("A note becomes Markdown: it is formatted, in its place, size and colour", async ({ people, agent }) => {
  const stefan = await people.open("Stefan");
  await agent.join(await stefan.share());
  const note = { type: "note", x: 0, y: 0, w: 260, h: 260, text: "Release\narrows done", color: "#a5d8ff" };
  const { added } = await agent.run<Changed>(["change", "-"], [{ add: { ...note, id: "n" } }]);
  const text = "# Release\n\n- [x] arrows";
  await agent.run(["change", "-"], [{ set: added.n, props: { text, markdown: true } }]);
  await expect.poll(() => find(stefan, added.n)).toEqual({ ...note, id: added.n, text, markdown: true, font: "sans" });
});

test("An agent adds a note: it is in Sans, or in the font the agent names", async ({ people, agent }) => {
  const stefan = await people.open("Stefan");
  await agent.join(await stefan.share());
  const note = { type: "note", x: 0, y: 0, w: 200, h: 200, text: "Lunch" };
  const { added } = await agent.run<Changed>(["change", "-"], [{ add: { ...note, id: "a" } }, { add: { ...note, id: "b", x: 300, font: "hand" } }]);
  await expect.poll(() => find(stefan, added.a)).toHaveProperty("font", "sans");
  await expect.poll(() => find(stefan, added.b)).toHaveProperty("font", "hand");
});

test("An agent's diagram: without a look it has Board, and with plain none", async ({ people, agent }) => {
  const stefan = await people.open("Stefan");
  await agent.join(await stefan.share());
  const add = (id: string, more: object) => ({ add: { id, type: "mermaid", x: 0, y: 0, w: 300, h: 100, source: "flowchart LR\n  A --> B", ...more } });
  const { added } = await agent.run<Changed>(["change", "-"], [add("new", {}), add("plain", { look: "plain" })]);
  await expect.poll(async () => (await find(stefan, added.new))?.look).toBe("board");
  await expect.poll(async () => (await find(stefan, added.plain))?.type).toBe("mermaid");
  expect(await find(stefan, added.plain)).not.toHaveProperty("look");
});

test("The agent adds a frame in a frame: it moves along with Stefan's", async ({ people, agent }) => {
  const stefan = await people.open("Stefan");
  await agent.join(await stefan.share());
  await stefan.press("f");
  await stefan.drag([[200, 250], [700, 650]]);
  await stefan.synced();
  const outer = (await stefan.objects())[0] as BoardObject & { x: number; y: number };
  const { added } = await agent.run<Changed>(["change", "-"], [{ add: { id: "in", type: "frame", name: "Inner", x: outer.x + 50, y: outer.y + 50, w: 200, h: 200, frame: outer.id } }]);
  await expect.poll(async () => (await find(stefan, added.in))?.frame).toBe(outer.id);
  const v = await stefan.view();
  await stefan.press("Escape");
  await stefan.page.keyboard.press("v");
  const [x, y] = [outer.x - v.x + 10, outer.y - v.y - 9];
  await stefan.drag([[x, y], [x + 60, y + 40]]);
  const [now, inner] = [await find(stefan, outer.id), await find(stefan, added.in)];
  expect(now!.x as number).toBeGreaterThan(outer.x + 30);
  expect((inner!.x as number) - (now!.x as number)).toBeCloseTo(50, 6);
  expect((inner!.y as number) - (now!.y as number)).toBeCloseTo(50, 6);
});

test("Every object the tool takes is drawn: with all its properties, as the person's browser holds it", async ({ people, agent }) => {
  const stefan = await people.open("Stefan");
  await agent.join(await stefan.share());
  await pastePicture(stefan, "screenshot", 400, 300);
  await stefan.synced();
  const { picture } = (await images(stefan))[0];
  // What the cases refer to by these names: two shapes for a connector's ends, and a frame.
  const known = [box("a", 0, 0), box("b", 400, 0), { add: { id: "f", type: "frame", x: -50, y: -50, w: 900, h: 700, name: "Lane" } }];
  const cases = (read("testdata/objects/drawable.json") as { name: string; object: Record<string, unknown> }[]).map(({ name, object }) => ({
    ...object,
    id: name,
    ...(object.type === "image" && { picture }),
  }));
  const { added } = await agent.run<Changed>(["change", "-"], [...known, ...cases.map((add) => ({ add }))]);
  await expect.poll(async () => (await stefan.objects()).length).toBe(1 + known.length + cases.length);
  const objects = new Map((await stefan.objects()).map((o) => [o.id, o]));
  const placed = new Set(["id", "start", "end", "frame", "points", "x1", "y1", "x2", "y2"]);
  for (const { id, ...given } of cases) {
    const seen = objects.get(added[id]);
    for (const [key, value] of Object.entries(given)) {
      if (placed.has(key)) expect(seen, `${id}: ${key}`).toHaveProperty(key);
      else expect(seen?.[key], `${id}: ${key}`).toEqual(value);
    }
  }
});

test("The agent points into a picture: the arrow's head is at that place in the image", async ({ people, agent }) => {
  const stefan = await people.open("Stefan");
  await agent.join(await stefan.share());
  await pastePicture(stefan, "screenshot", 400, 300);
  await stefan.synced();
  const [image] = await images(stefan);
  const [x, y] = [image.x + 0.7 * image.w, image.y + 0.5 * image.h];
  const end = { id: image.id, fx: 0.7, fy: 0.5, exact: true };
  const { added } = await agent.run<Changed>(["change", "-"], [{ add: { id: "line", type: "connector", x1: image.x - 200, y1: y, end, endHead: "arrow" } }]);
  await expect.poll(() => find(stefan, added.line)).toMatchObject({ end });
  await stefan.frame();
  const view = await stefan.view();
  expect(await stefan.darkPixels((x - view.x) * view.zoom - 8, (y - view.y) * view.zoom, 6)).toBeGreaterThan(5);
});

// A photo of 60 × 40 pixels, red on the left and blue on the right, whose Exif data says that the camera was held
// upright: a browser shows it 40 × 60, red above blue.
const TURNED_PHOTO =
  "/9j/4QAiRXhpZgAATU0AKgAAAAgAAQESAAMAAAABAAYAAAAAAAD/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCAAoADwDAREAAhEBAxEB/8QAFwABAQEBAAAAAAAAAAAAAAAAAAcFCP/EABoQAQABBQAAAAAAAAAAAAAAAAACBAY2g7P/xAAWAQEBAQAAAAAAAAAAAAAAAAAACQf/xAAbEQEAAQUBAAAAAAAAAAAAAAAAAwQHNoOzBf/aAAwDAQACEQMRAD8A50YYqmAAwL8xSu19Itysjn/nbeMjHLv4RX6+0aQqqJrgAAL6hysWAAwL8xSu19Itysjn/nbeMjHLv4RX6+0aQqqJrgAAL6hysWAAwL8xSu19Itysjn/nbeMjHLv4RX6+0aQqqJrgAAL6hysWAAwL8xSu19Itysjn/nbeMjHLv4RX6+0aQqqJrgAAL6hysWAAwL8xSu19Itysjn/nbeMjHLv4RX6+0aQqqJrgAAP/2Q==";

test("A screenshot from the project; A photo taken upright: the agent adds a photo that lies on its side, and it shows upright, in Crop and in an SVG too", async ({
  people,
  agent,
}, info) => {
  const stefan = await people.open("Stefan");
  await agent.join(await stefan.share());
  const area = await stefan.area();
  const file = info.outputPath("photo.jpg");
  writeFileSync(file, Buffer.from(TURNED_PHOTO, "base64"));
  await agent.run(["change", "-"], [{ add: { type: "image", file, x: area.x + 300, y: area.y + 200, h: 240 } }]);
  const [image] = await images(stefan);
  expect(image).toMatchObject({ w: 160, h: 240, keepRatio: true });
  const upright = async () => {
    await expect.poll(() => stefan.colorAt(380, 230)).toMatch(/^#f[c-f]0/);
    expect(await stefan.colorAt(380, 410)).toMatch(/f[c-f]$/);
  };
  await upright();

  const box = { x: 0, y: 0, w: 160, h: 240 };
  await stefan.page.keyboard.press("v");
  await stefan.page.mouse.click(380, 320);
  await stefan.inspector().getByRole("group", { name: "Mode" }).getByRole("button", { name: "Crop", exact: true }).click();
  await expect.poll(async () => (await images(stefan))[0]).toMatchObject({ fit: "crop", crop: box });
  await stefan.page.keyboard.press("Escape");
  await upright();

  await stefan.inspector().getByRole("group", { name: "Mode" }).getByRole("button", { name: "Fill", exact: true }).click();
  await stefan.press("Control+Shift+E");
  const [svg] = await Promise.all([
    stefan.page.waitForEvent("download"),
    stefan.page.getByRole("dialog", { name: "Export" }).getByRole("button", { name: "Download SVG" }).click(),
  ]);
  expect(readFileSync((await svg.path())!, "utf8")).toContain('<image x="0" y="0" width="160" height="240"');
});

/** What `undo` answers. */
interface TakenBack {
  left_as_it_is: string[];
}

test("Stefan only selected it; Stefan moved a box with an arrow: undo keeps only what was moved", async ({ people, agent }) => {
  const stefan = await people.open("Stefan");
  await agent.join(await stefan.share());
  const { x, y } = await stefan.area();
  const { added } = await agent.run<Changed>(["change", "-", "--no-warnings"], [
    { add: { id: "f", type: "frame", name: "Lane", x: x + 150, y: y + 230, w: 700, h: 200 } },
    ...[box("a", x + 200, y + 300), box("b", x + 600, y + 300)].map(({ add }) => ({ add: { ...add, frame: "f" } })),
    { add: { id: "line", type: "connector", start: "a", end: "b", endHead: "arrow", frame: "f" } },
    { add: { id: "n", type: "note", x: x + 200, y: y + 480, w: 160, h: 160, text: "Lunch" } },
    { add: { ...box("grows", x + 400, y + 480).add, h: 20, fit: "grow", text: "A text\nof more lines\nthan fit" } },
    { add: { id: "t", type: "text", x: x + 560, y: y + 480, text: "Words" } },
    { add: { id: "m", type: "mermaid", x: x + 700, y: y + 480, w: 150, h: 100, source: "flowchart LR\n  A --> B" } },
  ]);
  await expect.poll(async () => (await stefan.objects()).length).toBe(8);
  await stefan.page.keyboard.press("v");
  await stefan.page.keyboard.press("ControlOrMeta+a");
  await stefan.page.mouse.dblclick(280, 560);
  await expect(stefan.page.locator("textarea")).toBeFocused();
  await stefan.press("Escape");
  await stefan.press("Escape");
  await stefan.drag([[660, 325], [660, 700]]);
  await stefan.synced();
  const moved = await find(stefan, added.b);
  expect(moved!.y as number).toBeGreaterThan(y + 600);
  const { left_as_it_is: left } = await agent.run<TakenBack>(["undo"]);
  expect(left).toEqual([expect.stringMatching(`^${added.b}: kept, as somebody else changed its .*y`)]);
  await expect.poll(async () => (await stefan.objects()).map((o) => o.id)).toEqual([added.b]);
  expect((await find(stefan, added.b))!.y).toBe(moved!.y);
});

test("Stefan wrote in a note the agent added; Stefan's arrow to the agent's box; Stefan's note in the agent's frame: undo keeps them", async ({ people, agent }) => {
  const stefan = await people.open("Stefan");
  await agent.join(await stefan.share());
  const { x, y } = await stefan.area();
  await agent.run(["change", "-"], [{ add: { id: "x", type: "text", x, y, text: "Earlier" } }]);
  const { added } = await agent.run<Changed>(["change", "-"], [
    { add: { id: "f", type: "frame", name: "Lane", x: x + 500, y: y + 300, w: 350, h: 350 } },
    { add: { id: "in", type: "note", x: x + 520, y: y + 320, w: 100, h: 100, text: "In", frame: "f" } },
    { add: { id: "n", type: "note", x: x + 200, y: y + 150, w: 120, h: 120, text: "Lunch" } },
    box("a", x + 200, y + 300),
    box("b", x + 200, y + 420),
  ]);
  await expect.poll(async () => (await stefan.objects()).length).toBe(6);
  await stefan.page.keyboard.press("v");
  await stefan.page.mouse.dblclick(260, 210);
  await expect(stefan.page.locator("textarea")).toBeFocused();
  await stefan.page.keyboard.type(" at one");
  await stefan.press("Escape");
  await stefan.press("Escape");
  await stefan.press("n");
  await stefan.page.mouse.click(700, 180);
  await stefan.page.keyboard.type("His");
  await stefan.press("Escape");
  await stefan.press("Escape");
  await stefan.page.keyboard.press("v");
  const note = (await stefan.find((o) => o.text === "His")) as BoardObject & { x: number; y: number; w: number; h: number };
  expect(note.frame).toBeUndefined();
  const [px, py] = [note.x - x + note.w / 2, note.y - y + note.h / 2];
  await stefan.drag([[px, py], [740, 530]]);
  await stefan.press("Escape");
  await stefan.press("a");
  await stefan.drag([[260, 340], [700, 560]]);
  await stefan.synced();
  const his = (await stefan.objects()).filter((o) => !Object.values(added).includes(o.id) && o.text !== "Earlier");
  expect(his.map((o) => o.type).sort()).toEqual(["connector", "note"]);
  expect((await find(stefan, note.id))!.frame).toBe(added.f);
  expect((his.find((o) => o.type === "connector")!.start as { id: string }).id).toBe(added.a);
  const { left_as_it_is: left } = await agent.run<TakenBack>(["undo"]);
  expect([...left].sort()).toEqual([
    `${added.n}: kept, as somebody else changed its text`,
    `${added.a}: kept, as somebody else stuck a connector to it`,
    `${added.f}: kept, as somebody else put something into it`,
  ].sort());
  await expect.poll(async () => (await stefan.objects()).length).toBe(6);
  for (const o of his) expect(await find(stefan, o.id)).toEqual(o);
});
