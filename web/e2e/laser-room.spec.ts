// The laser pointer with others in the room (laser-pointer spec, ADR-6J41JTXY).
import { readFileSync } from "node:fs";
import { test } from "./agent";
import { hold, stopClock } from "./laser";
import { expect, type Person } from "./room";
import { zen } from "./zen";

/** The strongest colour near the place (x, y) of the board on `person`'s page, "" for nothing on the live layer. */
async function trailOn(person: Person, x: number, y: number): Promise<string> {
  const view = await person.view();
  return person.page.evaluate(
    ([x, y]) => {
      const c = document.querySelectorAll("canvas")[1]!;
      const dpr = c.width / c.clientWidth;
      const d = c.getContext("2d")!.getImageData(Math.round(x * dpr) - 2, Math.round(y * dpr) - 2, 5, 5).data;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) return "#" + [d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, "0")).join("");
      return "";
    },
    [(x - view.x) * view.zoom, (y - view.y) * view.zoom],
  );
}

const colourOf = async (person: Person) => (await person.room())!.you!.colour;

test("Anna sees the circle: in Zen Mode, and Tom on his phone, in Stefan's colour until it fades", async ({ people }) => {
  const stefan = await people.open("Stefan");
  await stefan.press("n");
  await stefan.click(400, 400);
  await stefan.press("Escape");
  const link = await stefan.share();
  const [anna, tom] = [await people.join("Anna", link), await people.join("Tom", link, { width: 390, height: 800 }, undefined, true)];
  await zen(anna);
  await expect.poll(async () => (await tom.objects()).length).toBe(1);
  const colour = await colourOf(stefan);
  const clocks = await Promise.all([stefan, anna, tom].map(stopClock));
  await stefan.press("k");
  await hold(stefan, [[280, 280], [520, 280], [520, 520], [280, 520], [280, 300]]);
  await Promise.all([anna, tom].map((p) => expect.poll(() => trailOn(p, 400, 520)).toBe(colour)));
  expect(await trailOn(stefan, 400, 520)).toBe(colour);
  await stefan.page.mouse.up();
  await Promise.all(clocks.map((clock) => clock.go()));
  await Promise.all([anna, tom].map((p) => expect.poll(() => trailOn(p, 400, 520)).toBe("")));
  for (const p of [stefan, anna, tom]) expect(await p.objects()).toHaveLength(1);
});

test("Join while a trail is drawn: Anna sees only what comes after", async ({ people }) => {
  const stefan = await people.open("Stefan");
  const link = await stefan.share();
  // For Stefan nothing fades, so what Anna does not see was not sent to her.
  await stopClock(stefan);
  await stefan.press("k");
  await hold(stefan, [[250, 300], [450, 300]]);
  const anna = await people.join("Anna", link);
  await stopClock(anna);
  await hold(stefan, [[500, 400], [800, 400]]);
  await expect.poll(() => trailOn(anna, 700, 400)).not.toBe("");
  expect(await trailOn(anna, 350, 300)).toBe("");
  // Nor is what she sees joined to where the trail was before.
  expect(await trailOn(anna, 475, 350)).toBe("");
  expect(await trailOn(stefan, 350, 300)).not.toBe("");
});

test("Give up a trail: it is gone for both at once, and the next Escape picks Select", async ({ people }) => {
  const stefan = await people.open("Stefan");
  const anna = await people.join("Anna", await stefan.share());
  // The trail does not fade meanwhile: what takes it away is the key.
  const [, clock] = await Promise.all([stefan, anna].map(stopClock));
  // Stefan's pointer has the colour of his trail and glides by the same clock, so while that stands still the dot can rest on
  // the trail's way (issue #510). A little time for each look, far less than a trail stays, brings it to its place; and it
  // never covers both places at once.
  const annaSees = async () => {
    await clock!.pass(50);
    return [await trailOn(anna, 380, 300), await trailOn(anna, 450, 300)];
  };
  const colour = await colourOf(stefan);
  await stefan.press("k");
  await hold(stefan, [[300, 300], [600, 300]]);
  await expect.poll(annaSees).toEqual([colour, colour]);
  await stefan.press("Escape");
  await stefan.frame();
  expect(await trailOn(stefan, 450, 300)).toBe("");
  await expect.poll(annaSees).toEqual(["", ""]);
  await stefan.page.mouse.up();
  expect(await stefan.tool()).toBe("Laser pointer");
  await stefan.press("Escape");
  expect(await stefan.tool()).toBe("Select");
});

test("No trail in the agent's picture: it is the same as without one", async ({ people, agent }) => {
  const stefan = await people.open("Stefan");
  await stefan.press("r");
  await stefan.drag([[300, 300], [600, 500]]);
  await agent.join(await stefan.share());
  const look = async () => readFileSync((await agent.run<{ file: string }>(["look"])).file).toString("base64");
  const without = await look();
  await stopClock(stefan);
  await stefan.press("k");
  await hold(stefan, [[350, 400], [550, 400]]);
  const during = await look();
  expect(await trailOn(stefan, 450, 400)).not.toBe("");
  expect(during).toBe(without);
});
