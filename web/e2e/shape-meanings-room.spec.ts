// Meanings of shapes with someone else in the room (shape-meanings spec, "Meanings in a room").
import { expect, test, type Person } from "./room";

const plain = (person: Person, name: string) => person.inspector().getByRole("group", { name: "Plain shapes" }).getByRole("button", { name, exact: true });

test("A pick reaches the others: Anna makes a system of a rectangle, and Ben sees one", async ({ people }) => {
  const anna = await people.open("Anna");
  const ben = await people.join("Ben", await anna.share());
  await anna.press("r");
  await anna.drag([[200, 300], [400, 420]]);
  await anna.press("v");
  await anna.click(200, 360);
  await anna.style("System").click();
  await expect.poll(async () => (await ben.objects())[0]?.meaning).toBe("system");
  await ben.press("v");
  await ben.click(200, 360);
  await expect(ben.style("System")).toHaveAttribute("aria-pressed", "true");
  await expect(plain(ben, "Rectangle")).toHaveAttribute("aria-pressed", "false");
});

test("A meaning and a form at the same moment: what is left is plain and the same for both", async ({ people }) => {
  const anna = await people.open("Anna");
  const ben = await people.join("Ben", await anna.share());
  await anna.press("r");
  await anna.drag([[200, 300], [400, 420]]);
  await expect.poll(async () => (await ben.objects()).length).toBe(1);
  for (const person of [anna, ben]) {
    await person.press("v");
    await person.click(200, 360);
  }
  await Promise.all([anna.style("Decision").click(), plain(ben, "Ellipse").click()]);
  await anna.synced();
  await ben.synced();
  await expect.poll(async () => JSON.stringify(await anna.objects()) === JSON.stringify(await ben.objects())).toBe(true);
  const [shape] = await anna.objects();
  // Whoever came last has the form; the meaning shows only with a diamond.
  for (const person of [anna, ben]) {
    if (shape.shape === "ellipse") await expect(plain(person, "Ellipse")).toHaveAttribute("aria-pressed", "true");
    else await expect(person.style("Decision")).toHaveAttribute("aria-pressed", "true");
  }
});
