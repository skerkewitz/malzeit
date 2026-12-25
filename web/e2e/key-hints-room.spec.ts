// The keys of the present action with someone else in the room (key-hints spec, "Who sees the keys").
import { expect, test } from "./room";

test("In a room: the hint bar shows for Anna, who draws, and not for Stefan", async ({ people }) => {
  const anna = await people.open("Anna");
  const stefan = await people.join("Stefan", await anna.share());
  await anna.press("r");
  const { mouse } = anna.page;
  await mouse.move(300, 300);
  await mouse.down();
  await mouse.move(400, 400, { steps: 3 });
  const line = (page: typeof anna.page) => page.getByRole("note", { name: "Keys", exact: true });
  await expect(line(anna.page)).toBeVisible();
  // He sees what she draws, so her drag has reached him.
  await expect.poll(() => stefan.ink(350, 300, 3)).toBeGreaterThan(0);
  await expect(line(stefan.page)).toHaveCount(0);
  await mouse.up();
  await expect.poll(async () => (await stefan.objects()).length).toBe(1);
});
