// A last batch larger than a browser lets a closing page send (64 KiB for beacons and keepalive
// requests together) still takes the person out of the room at once, with the changes before
// the large one (issue #58).
import { expect, test, type Person } from "./room";

/** Holds Anna's batches for a while, as a slow network would, so that none arrives before she
 * closes the tab and everything goes with the last batch. */
async function slowNetwork(anna: Person): Promise<void> {
  await anna.page.route("**/api/rooms/*/messages", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 3000));
    await route.continue().catch(() => {});
  });
}

test("A tab that closes with more than 64 KiB unsent leaves the room at once", async ({ people }) => {
  const stefan = await people.open("Stefan");
  const link = await stefan.share();
  const anna = await people.join("Anna", link);
  await expect.poll(() => stefan.row()).toEqual(["Stefan (you)", "Anna"]);
  await slowNetwork(anna);
  await anna.press("n");
  await anna.click(300, 300);
  await anna.page.keyboard.type("Before");
  await anna.page.keyboard.press("Escape");
  await anna.press("n");
  await anna.click(700, 300);
  // Typing 70 KiB key by key takes too long; the field takes it as a paste would.
  await anna.page.locator("textarea").evaluate((field: HTMLTextAreaElement) => {
    field.value = "Many words. ".repeat(6000);
    field.dispatchEvent(new Event("input", { bubbles: true }));
  });
  expect((await anna.room())?.pending).toBeGreaterThan(0);
  await anna.page.close({ runBeforeUnload: true });
  // Sooner than the server's grace period of 10 seconds for a closed event stream.
  await expect.poll(() => stefan.row(), { timeout: 5000 }).toEqual(["Stefan (you)"]);
  await expect.poll(async () => (await stefan.objects()).map((o) => [o.type, o.text])).toEqual([["note", "Before"]]);
});
