// A last batch larger than a browser lets a closing page send (64 KiB for beacons and keepalive
// requests together) still takes the person out of the room at once, with the changes before
// the large one (issue #58).
import { expect, test, type Person } from "./room";

/** Holds back every batch Anna sends while the tab is open, as a network too slow to deliver
 * any of them would, so that the server confirms none of her changes and they all have to go
 * with the last batch; held batches die with the tab. The last batch goes as a beacon, which
 * Playwright does not route; should it go as a keepalive request instead, it goes through. */
async function holdBatches(anna: Person): Promise<void> {
  await anna.page.route("**/api/rooms/*/messages", async (route) => {
    if (route.request().postData()?.includes('"type":"leave"')) await route.continue();
  });
}

test("A tab that closes with more than 64 KiB unsent leaves the room at once", { tag: "@regression" }, async ({ people }) => {
  const stefan = await people.open("Stefan");
  const link = await stefan.share();
  const anna = await people.join("Anna", link);
  await expect.poll(() => stefan.row()).toEqual(["Stefan (you)", "Anna"]);
  await holdBatches(anna);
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
