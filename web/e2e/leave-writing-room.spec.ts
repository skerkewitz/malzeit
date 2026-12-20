// Text that is still being written when a person leaves the room reaches the others: the open
// note or shape is finished, and the change goes with the last batch (issue #48).
import { expect, test, type People, type Person } from "./room";

async function pair(people: People): Promise<[Person, Person]> {
  const stefan = await people.open("Stefan");
  const link = await stefan.share();
  const anna = await people.join("Anna", link);
  await expect.poll(() => stefan.row()).toEqual(["Stefan (you)", "Anna"]);
  return [stefan, anna];
}

/** Holds Anna's batches for a while, as a slow network would, so that one is on its way when
 * she closes the tab. Without the fix the text waited behind it and was lost. */
async function slowNetwork(anna: Person): Promise<void> {
  await anna.page.route("**/api/rooms/*/messages", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 400));
    await route.continue().catch(() => {});
  });
}

test("A note being written when the tab closes reaches the others", { tag: "@regression" }, async ({ people }) => {
  const [stefan, anna] = await pair(people);
  await anna.press("n");
  await anna.click(400, 400);
  await slowNetwork(anna);
  await anna.page.keyboard.type("Last words");
  await anna.page.close({ runBeforeUnload: true });
  await expect.poll(() => stefan.row()).toEqual(["Stefan (you)"]);
  await expect.poll(async () => (await stefan.objects()).map((o) => [o.type, o.text])).toEqual([["note", "Last words"]]);
});

test("Text typed into a shape when the tab closes reaches the others", { tag: "@regression" }, async ({ people }) => {
  const [stefan, anna] = await pair(people);
  await anna.press("r");
  await anna.drag([[300, 300], [500, 400]]);
  await anna.synced();
  await anna.press("v");
  await anna.page.mouse.dblclick(400, 350);
  await slowNetwork(anna);
  await anna.page.keyboard.type("Typed last");
  await anna.page.close({ runBeforeUnload: true });
  await expect.poll(() => stefan.row()).toEqual(["Stefan (you)"]);
  await expect.poll(async () => (await stefan.objects()).map((o) => o.text)).toEqual(["Typed last"]);
});
