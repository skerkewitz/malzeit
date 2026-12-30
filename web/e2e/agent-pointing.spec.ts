// An agent points at something (room-agent spec, "Point at something"; ADR-6JDZVTSS): what a real page shows of its pointer and its trail.
// agent/tests/test_pointing.py proves the rest.
import { box, type Changed, test } from "./agent";
import { expect, type Person } from "./room";

interface Pointed {
  pointed_at: { object: string; outside_the_view_of: string[] }[];
  view_not_known_of: string[];
}

/** Whether something of the live layer, where pointers and trails are, lies near the place (x, y) of the board. */
async function shows(person: Person, x: number, y: number): Promise<boolean> {
  const view = await person.view();
  return person.page.evaluate(
    ([x, y]) => {
      const c = document.querySelectorAll("canvas")[1]!;
      const dpr = c.width / c.clientWidth;
      const { data } = c.getContext("2d")!.getImageData(Math.round(x * dpr) - 8, Math.round(y * dpr) - 8, 17, 17);
      return data.some((v, i) => i % 4 === 3 && v > 200);
    },
    [(x - view.x) * view.zoom, (y - view.y) * view.zoom],
  );
}

test("Point at a box; Anna looks elsewhere: the trail goes round it and is gone afterwards, and no view moves", async ({ people, agent }) => {
  const stefan = await people.open("Stefan");
  const link = await stefan.share();
  const anna = await people.join("Anna", link);
  await agent.join(link);
  const { x, y } = await stefan.area();
  await agent.run<Changed>(["change", "-"], [box("a", x + 400, y + 300)]);
  await expect.poll(async () => (await stefan.objects()).length).toBe(1);
  // Both move, so that the agent knows their views; Anna goes away from the box.
  await stefan.page.mouse.move(300, 600);
  await anna.page.mouse.move(300, 600);
  await anna.page.mouse.move(300, 700);
  await anna.page.mouse.down({ button: "middle" });
  await anna.page.mouse.move(300, 100);
  await anna.page.mouse.up({ button: "middle" });
  await expect.poll(async () => (await anna.area()).y).toBeGreaterThan(y + 500);
  await anna.frame();
  const views = [await stefan.view(), await anna.view()];
  const board = await stefan.objects();

  const pointing = agent.run<Pointed>(["point", "a", "--seconds", "6"]);
  // Its left, upper and lower side: more than the pointer with its name covers at a time.
  const sides = async () => Promise.all([shows(stefan, x + 388, y + 340), shows(stefan, x + 460, y + 288), shows(stefan, x + 460, y + 392)]);
  await expect.poll(sides).toEqual([true, true, true]);
  expect(await pointing).toEqual({ pointed_at: [{ object: "a", outside_the_view_of: ["Anna"] }], view_not_known_of: [] });
  await expect.poll(sides).toEqual([false, false, false]);
  await expect.poll(() => shows(stefan, x + 530, y + 390)).toBe(false);
  expect([await stefan.view(), await anna.view()]).toEqual(views);
  expect(await stefan.objects()).toEqual(board);
});
