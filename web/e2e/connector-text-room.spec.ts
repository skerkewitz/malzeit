// Two people at the texts of one connector (shared-board spec).
import { expect, test, type People, type Person } from "./room";

/** Anna and Stefan in one room, whose board holds an arrow from (300, 400) to (600, 400). */
async function pair(people: People): Promise<{ stefan: Person; anna: Person }> {
  const stefan = await people.open("Stefan");
  const anna = await people.join("Anna", await stefan.share());
  await stefan.press("a");
  await stefan.drag([[300, 400], [600, 400]]);
  await stefan.press("v");
  await stefan.press("Escape");
  await expect.poll(async () => (await anna.objects()).length).toBe(1);
  await anna.press("v");
  return { stefan, anna };
}

/** Opens a text of the arrow with a double-click at the board point (x, 400). */
async function open(person: Person, x: number): Promise<void> {
  const view = await person.view();
  await person.page.mouse.dblclick((x - view.x) * view.zoom, (400 - view.y) * view.zoom);
  await expect(person.page.getByRole("textbox", { name: /^(Connector text|Text at (start|end))$/ })).toBeFocused();
}

test("Two ends of one arrow: both texts are kept and nobody is asked", async ({ people }) => {
  const { stefan, anna } = await pair(people);
  await open(anna, 315);
  await open(stefan, 585);
  await anna.page.keyboard.type("1");
  await stefan.page.keyboard.type("n");
  await anna.press("Escape");
  await expect.poll(async () => (await stefan.objects())[0]?.startText).toBe("1");
  await stefan.press("Escape");
  for (const person of [stefan, anna]) {
    await expect.poll(async () => (await person.objects())[0]).toMatchObject({ startText: "1", endText: "n" });
    await expect(person.page.getByRole("dialog")).toHaveCount(0);
  }
});

test("Stefan writes on an arrow: Anna sees it outlined in his colour until he is done", async ({ people }) => {
  const { stefan, anna } = await pair(people);
  const colour = (await stefan.room())!.you!.colour;
  await open(stefan, 450);
  await stefan.page.keyboard.type("reads");
  // The left side of the outline, around the arrow from (300, 400).
  const outlined = async () => {
    const view = await anna.view();
    const [x, y] = [(300 - view.x) * view.zoom, (400 - view.y) * view.zoom];
    for (let dx = 2; dx <= 16; dx++) if ((await anna.seenAt(x - dx, y, 1)) === colour) return true;
    return false;
  };
  await expect.poll(outlined).toBe(true);
  await stefan.press("Escape");
  await expect.poll(async () => (await anna.objects())[0]?.text).toBe("reads");
  await expect.poll(outlined).toBe(false);
});

test("Both write on the same arrow: Stefan is asked, and his text replaces Anna's when he keeps it", async ({ people }) => {
  const { stefan, anna } = await pair(people);
  await open(stefan, 450);
  await stefan.page.keyboard.type("calls");
  await open(anna, 450);
  await anna.page.keyboard.type("reads");
  await anna.press("Escape");
  await expect.poll(async () => (await stefan.objects())[0]?.text).toBe("reads");
  await stefan.press("Escape");
  await expect(stefan.page.getByRole("dialog", { name: "Anna changed this text" })).toBeVisible();
  await stefan.page.getByRole("button", { name: "Keep mine" }).click();
  for (const person of [stefan, anna]) await expect.poll(async () => (await person.objects()).map((o) => o.text)).toEqual(["calls"]);
});
