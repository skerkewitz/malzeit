// The quick bar in a room: it follows what a colleague moves, and a pinned panel goes when a
// colleague deletes its object (quick-bar spec, "The quick bar at the selection", "When a pinned
// panel goes away").
import { pastePicture } from "./pictures";
import { expect, test } from "./room";

test("the bar follows the selected rectangle when a colleague moves it", { tag: "@regression" }, async ({ people }) => {
  const stefan = await people.open("Stefan");
  await stefan.press("r");
  await stefan.drag([[400, 300], [560, 400]]);
  const link = await stefan.share();
  const anna = await people.join("Anna", link);
  await expect.poll(async () => (await anna.objects()).length).toBe(1);
  await anna.press("v");
  await anna.click(400, 350);
  const before = (await anna.quickBar().boundingBox())!;
  // Stefan drags the rectangle 150 pixels down.
  await stefan.press("v");
  await stefan.drag([[400, 350], [400, 500]], { steps: 8 });
  await expect.poll(async () => (await anna.objects())[0]).toMatchObject({ y: 450 });
  await expect.poll(async () => (await anna.quickBar().boundingBox())?.y).toBeCloseTo(before.y + 150, 0);
});

test("The object is deleted: a colleague deletes the image, and the pinned popover goes", async ({ people }) => {
  const stefan = await people.open("Stefan");
  const link = await stefan.share();
  const anna = await people.join("Anna", link);
  await pastePicture(anna, "screenshot", 400, 300, 300, 400);
  await anna.synced();
  await anna.quickBar().getByRole("button", { name: "Details" }).click();
  const details = anna.page.getByRole("dialog", { name: "Image details" });
  await details.getByRole("button", { name: "Pin the details" }).click();
  await expect.poll(async () => (await stefan.objects()).length).toBe(1);
  await stefan.press("Control+a");
  await stefan.press("Delete");
  await expect.poll(async () => (await anna.objects()).length).toBe(0);
  await expect(details).toHaveCount(0);
});
