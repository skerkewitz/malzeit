// An agent looks at the board (room-agent spec, "See a picture of the board"; ADR-6HZYZN9P): its tool, the
// server, and the open page of a person that draws the picture. agent/tests/test_look.py and
// server/tests/test_looks.py prove the rest.
import { readFileSync } from "node:fs";
import { type Agent, box, test } from "./agent";
import { images, pastePicture } from "./pictures";
import { expect, type Person } from "./room";

interface Looked {
  file: string;
  width: number;
  height: number;
  area: { x: number; y: number; w: number; h: number };
  pixels_per_unit: number;
  grey_boxes?: number;
}

/** Lets the agent look, and reads the PNG it got: `at` gives the darkest colour within `r` pixels of a
 * place on the board. */
async function look(agent: Agent, person: Person, ...args: string[]) {
  const looked = await agent.run<Looked>(["look", ...args]);
  const png = readFileSync(looked.file).toString("base64");
  const at = (x: number, y: number, r = 2) =>
    person.page.evaluate(
      async ([png, px, py, r]) => {
        const image = new Image();
        image.src = `data:image/png;base64,${png}`;
        await image.decode();
        const canvas = Object.assign(document.createElement("canvas"), { width: image.naturalWidth, height: image.naturalHeight });
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(image, 0, 0);
        const d = ctx.getImageData(px - r, py - r, 2 * r + 1, 2 * r + 1).data;
        let best = [255, 255, 255];
        for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] < best[0] + best[1] + best[2]) best = [d[i], d[i + 1], d[i + 2]];
        return "#" + best.map((v) => v.toString(16).padStart(2, "0")).join("");
      },
      [png, Math.round((x - looked.area.x) * looked.pixels_per_unit), Math.round((y - looked.area.y) * looked.pixels_per_unit), r] as const,
    );
  return { ...looked, at };
}

test("Handwriting in a picture; Right after its own change: the strokes and the box are where the board has them", async ({ people, agent }) => {
  const stefan = await people.open("Stefan");
  await agent.join(await stefan.share());
  const { x, y } = await stefan.area();
  await stefan.page.keyboard.press("p");
  await stefan.drag([[300, 300], [360, 420], [420, 300]]);
  await stefan.drag([[460, 300], [460, 420]]);
  await stefan.synced();
  await agent.run(["change", "-"], [box("a", x + 600, y + 320)]);
  const seen = await look(agent, stefan);
  expect(seen.pixels_per_unit).toBe(2);
  expect(seen.width).toBe(Math.round(seen.area.w * 2));
  expect(await seen.at(x + 460, y + 360)).toBe("#1e1e1e");
  expect(await seen.at(x + 330, y + 360, 8)).toBe("#1e1e1e");
  expect(await seen.at(x + 440, y + 360)).toBe("#ffffff");
  expect(await seen.at(x + 660, y + 340)).toBe("#a5d8ff");
  expect(seen.grey_boxes).toBeUndefined();
});

test("One frame: the picture holds its title and what lies in it, and not the frame beside it; an area holds the area", async ({ people, agent }) => {
  const stefan = await people.open("Stefan");
  await agent.join(await stefan.share());
  const frame = { type: "frame", y: 0, w: 400, h: 300 };
  await agent.run(["change", "-"], [
    { add: { ...frame, id: "f1", x: 0, name: "Checkout" } },
    { add: { ...frame, id: "f2", x: 1000, name: "Refund" } },
    box("a", 100, 100),
    box("b", 1100, 100),
  ]);
  const seen = await look(agent, stefan, "--frame", "Checkout");
  expect(seen.area).toEqual({ x: -24.5, y: -44.2, w: 449, h: 368.8 });
  expect(await seen.at(160, 120)).toBe("#a5d8ff");
  // Its title, in grey above the frame.
  expect(await seen.at(20, -12, 14)).not.toBe("#ffffff");
  const part = await look(agent, stefan, "--area", "1090", "90", "100", "50");
  expect([part.width, part.height]).toEqual([200, 100]);
  expect(await part.at(1140, 120)).toBe("#a5d8ff");
});

test("Text outside a shape in a picture: all the lines are in it", async ({ people, agent }) => {
  const stefan = await people.open("Stefan");
  await agent.join(await stefan.share());
  await agent.run(["change", "-"], [{ add: { type: "shape", shape: "rect", x: 0, y: 0, w: 200, h: 60, width: 3, fit: "overflow", text: "HHHH\nHHHH\nHHHH\nHHHH\nHHHH\nHHHH\nHHHH\nHHHH" } }]);
  const seen = await look(agent, stefan);
  // Eight lines of 30 around the middle of the shape.
  expect(seen.area).toEqual({ x: -25.5, y: -114, w: 251, h: 288 });
  for (const y of [-75, 135]) expect(await seen.at(100, y, 14)).not.toBe("#ffffff");
});

test("A tab in the background; A large board: it draws what changed while no frame came, a diagram too, within 1568 pixels", async ({ people, agent }) => {
  const stefan = await people.open("Stefan");
  await agent.join(await stefan.share());
  // What a hidden page has: no animation frames. The board on screen stands still.
  await stefan.page.evaluate(() => (window.requestAnimationFrame = () => 0));
  await agent.run(["change", "-"], [
    box("a", 0, 0),
    { add: { ...box("b", 9880, 0).add, fill: "#ffa8a8" } },
    { add: { type: "mermaid", x: 1000, y: 0, w: 3000, h: 1500, source: "flowchart LR\n  A[One] --> B[Two]" } },
  ]);
  const seen = await look(agent, stefan);
  expect(await stefan.objects()).toEqual([]);
  expect(seen.width).toBe(1568);
  expect(seen.grey_boxes).toBeUndefined();
  expect(await seen.at(60, 40)).not.toBe("#ffffff");
  expect(await seen.at(9940, 40)).not.toBe("#ffffff");
  expect(await seen.at(2500, 750, 200)).not.toMatch(/^#(ffffff|f1f3f5|e9ecef)$/);
});

test("An image that is missing: the picture comes, and the tool says that one object is a grey box", async ({ people, agent }) => {
  const anna = await people.open("Anna");
  const link = await anna.share();
  await pastePicture(anna, "screenshot", 400, 300);
  await anna.synced();
  await agent.join(link);
  // Anna's page has it.
  const [{ x, y, w }] = await images(anna);
  const seen = await look(agent, anna);
  expect(seen.grey_boxes).toBeUndefined();
  expect(await seen.at(x + w / 2, y + 10)).toBe("#1971c2");
  const stefan = await people.join("Stefan", link, undefined, () => {
    // The pictures of the room never come to this page.
    const fetched = window.fetch.bind(window);
    window.fetch = (input, init) => (String(input).includes("/pictures/") ? Promise.reject(new TypeError("no picture")) : fetched(input, init));
  });
  await anna.page.close();
  expect((await look(agent, stefan)).grey_boxes).toBe(1);
});

test("Claude looks at the board: an eye shows at Claude's avatar and goes, and the tooltip keeps the time", async ({ people, agent }) => {
  const stefan = await people.open("Stefan");
  await agent.join(await stefan.share());
  await agent.run(["change", "-"], [box("a", 0, 0)]);
  const claude = stefan.page.getByRole("button", { name: "Claude (AI)" });
  const eye = claude.locator(".looked");
  await expect(claude).toBeVisible();
  await expect(eye).toHaveCount(0);
  await look(agent, stefan);
  await expect(eye).toBeVisible();
  expect(await stefan.tip(claude)).toMatch(/^Follow Claude \(AI\) Looked at a picture of the board at \d/);
  // Ten seconds later.
  await eye.evaluate((el) => el.getAnimations().forEach((a) => a.finish()));
  await expect(eye).toBeHidden();
  expect(await stefan.tip(claude)).toContain("Looked at a picture of the board at");
});

test("The files go with the agent; Nobody has the board open: no picture without a page, and none left after leaving", async ({ people, agent }) => {
  const stefan = await people.open("Stefan");
  await agent.join(await stefan.share());
  await agent.run(["change", "-"], [box("a", 0, 0)]);
  const { file } = await agent.run<Looked>(["look"]);
  expect(readFileSync(file).length).toBeGreaterThan(100);
  await stefan.page.close();
  await expect(agent.run(["look"])).rejects.toThrow("nobody in the room has it open in a browser");
  await agent.run(["leave"]);
  await expect.poll(() => { try { return readFileSync(file).length; } catch { return "gone"; } }).toBe("gone");
});
