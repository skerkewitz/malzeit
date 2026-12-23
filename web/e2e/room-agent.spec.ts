// A coding agent in a room (room-agent spec): its tool, agent/malzeit-room/room.py, run as an agent
// runs it, and what a person in the same room sees. agent/tests/ proves the rest of the spec.
import { spawn, type ChildProcess } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { type BoardObject } from "./fixtures";
import { images, pastePicture } from "./pictures";
import { expect, type Person, test as base } from "./room";

const TOOL = fileURLToPath(new URL("../../agent/malzeit-room/room.py", import.meta.url));
const read = (path: string): unknown => JSON.parse(readFileSync(new URL(`../../${path}`, import.meta.url), "utf8"));

interface Agent {
  /** Joins the room of `link` as Claude and stays until the test ends or it leaves. */
  join(link: string): Promise<void>;
  /** Runs one command, with `input` as JSON on standard input, and gives its answer. */
  run<T>(command: string[], input?: unknown): Promise<T>;
}

const test = base.extend<{ agent: Agent }>({
  agent: async ({}, use, info) => {
    // A folder of the test's own, so that tests side by side do not find each other's agent.
    const env = { ...process.env, MALZEIT_AGENT_DIR: info.outputPath("agent"), PYTHONDONTWRITEBYTECODE: "1" };
    let joined: ChildProcess | undefined;
    const start = (args: string[]) => spawn("python3", [TOOL, ...args], { env, stdio: ["pipe", "pipe", "pipe"] });
    await use({
      join: (link) =>
        new Promise((resolve, reject) => {
          let said = "";
          joined = start(["join", link, "--name", "Claude"]);
          for (const stream of [joined.stdout!, joined.stderr!]) stream.on("data", (chunk: Buffer) => (said += chunk.toString()).includes("in the room as") && resolve());
          joined.on("exit", (code) => reject(new Error(`join stopped with ${code}: ${said}`)));
        }),
      run: <T>(command: string[], input?: unknown) =>
        new Promise<T>((resolve, reject) => {
          let out = "";
          let errors = "";
          const child = start(command);
          child.stdout.on("data", (chunk: Buffer) => (out += chunk.toString()));
          child.stderr.on("data", (chunk: Buffer) => (errors += chunk.toString()));
          child.on("close", (code) => (code === 0 ? resolve(JSON.parse(out) as T) : reject(new Error(errors))));
          child.stdin.end(input === undefined ? "" : JSON.stringify(input));
        }),
    });
    joined?.kill();
  },
});

interface Changed {
  added: Record<string, string>;
}

const box = (id: string, x: number, y: number) => ({ add: { id, type: "shape", shape: "rect", x, y, w: 120, h: 80, fill: "#a5d8ff" } });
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

test("A note becomes Markdown: it is formatted, in its place, size and colour", async ({ people, agent }) => {
  const stefan = await people.open("Stefan");
  await agent.join(await stefan.share());
  const note = { type: "note", x: 0, y: 0, w: 260, h: 260, text: "Release\narrows done", color: "#a5d8ff" };
  const { added } = await agent.run<Changed>(["change", "-"], [{ add: { ...note, id: "n" } }]);
  const text = "# Release\n\n- [x] arrows";
  await agent.run(["change", "-"], [{ set: added.n, props: { text, markdown: true } }]);
  await expect.poll(() => find(stefan, added.n)).toEqual({ ...note, id: added.n, text, markdown: true });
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
