// Connecting from the dots with someone else in the room (connect-from-dots spec).
import { expect, test, type People, type Person } from "./room";

/** Anna shares a board with a rectangle at (200, 300), selected on hers, and Ben joins. */
async function pair(people: People): Promise<{ anna: Person; ben: Person }> {
  const anna = await people.open("Anna");
  const ben = await people.join("Ben", await anna.share());
  await anna.press("r");
  await anna.drag([[200, 300], [300, 380]]);
  await anna.press("v");
  await anna.click(200, 320);
  await anna.synced();
  await expect.poll(async () => (await ben.objects()).length).toBe(1);
  return { anna, ben };
}

test("Seen in a room: Ben sees the arrow before Anna releases the button", async ({ people }) => {
  const { anna, ben } = await pair(people);
  const { mouse } = anna.page;
  await mouse.move(318, 340);
  await mouse.down();
  await mouse.move(400, 340, { steps: 4 });
  await mouse.move(600, 340, { steps: 4 });
  await expect.poll(() => ben.ink(450, 340, 2)).toBeGreaterThan(100);
  expect(await ben.objects()).toHaveLength(1);
  await mouse.up();
  await anna.press("Enter");
  await expect.poll(async () => (await ben.objects()).length).toBe(3);
});

test("a colleague moves or deletes the first shape while the menu is open", { tag: "@regression" }, async ({ people }) => {
  const { anna, ben } = await pair(people);
  const menu = anna.page.getByRole("menu", { name: "Add at the end" });
  const fromDot = () => anna.drag([[318, 340], [450, 500], [550, 560]]);
  await fromDot();
  await expect(menu).toBeVisible();
  await ben.press("v");
  await ben.click(200, 320);
  await ben.drag([[200, 320], [200, 220]]);
  await expect.poll(async () => (await anna.objects())[0].y).toBe(200);
  await anna.press("Escape");
  expect((await anna.objects())[1]).toMatchObject({ x1: 300, y1: 240, x2: 550, y2: 560 });
  await anna.press("Control+z");
  await ben.press("Control+z");
  await expect.poll(async () => (await anna.objects()).map((o) => o.y)).toEqual([300]);

  await anna.click(200, 320);
  await fromDot();
  await expect(menu).toBeVisible();
  await ben.click(200, 320);
  await ben.press("Delete");
  await expect.poll(async () => (await anna.objects()).length).toBe(0);
  await menu.getByRole("menuitem", { name: "Same again" }).click();
  await anna.press("Escape");
  await anna.synced();
  const now = await anna.objects();
  expect(now.map((o) => o.type)).toEqual(["shape", "connector"]);
  expect(now[1]).toMatchObject({ x1: 300, y1: 340, x2: 550, y2: 560 });
  await expect.poll(async () => JSON.stringify(await ben.objects())).toBe(JSON.stringify(now));
});

test("a text left empty stays when a colleague wrote in it meanwhile", { tag: "@regression" }, async ({ people }) => {
  const { anna, ben } = await pair(people);
  await anna.drag([[318, 340], [450, 500], [550, 560]]);
  await anna.page.getByRole("menu", { name: "Add at the end" }).getByRole("menuitem", { name: "Text" }).click();
  await expect.poll(async () => (await ben.objects()).length).toBe(3);
  const text = (await ben.objects()).find((o) => o.type === "text") as unknown as { x: number; y: number };
  await ben.press("v");
  await ben.page.mouse.dblclick(text.x + 2, text.y + 8);
  await expect(ben.page.getByRole("textbox", { name: "Text", exact: true })).toBeFocused();
  await ben.page.keyboard.type("Ben was here");
  await ben.press("Escape");
  const words = async (person: Person) => (await person.objects()).filter((o) => o.type === "text").map((o) => o.text);
  await expect.poll(() => words(ben)).toEqual(["Ben was here"]);
  await ben.synced();
  await expect(anna.page.getByText("Ben changed this text")).toBeVisible();
  await anna.press("Escape");
  await anna.synced();
  expect(await words(anna)).toEqual(["Ben was here"]);
});
