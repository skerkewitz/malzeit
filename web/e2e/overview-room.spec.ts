// The overview map in a room, and none on the viewing page (overview-map and page-layout specs).
import type { Page } from "@playwright/test";
import { expect, test } from "./room";

/** Clicks the overview map at the shares (fx, fy) of its width and height. */
async function clickMap(page: Page, fx: number, fy: number): Promise<void> {
  const box = (await page.locator(".overview .map").boundingBox())!;
  await page.mouse.click(box.x + box.width * fx, box.y + box.height * fy);
}

test("Following ends on the map; A colleague draws on the map: Anna's view stays where she clicked, and Stefan's note shows", async ({ people }) => {
  const stefan = await people.open("Stefan");
  const anna = await people.join("Anna", await stefan.share());
  await expect.poll(() => stefan.row()).toEqual(["Stefan (you)", "Anna"]);
  await anna.press("w");
  await expect(anna.overviewMap()).toBeVisible();
  await expect(stefan.overviewMap()).toHaveCount(0);
  await stefan.drag([[900, 400], [100, 400]], { button: "middle" });
  await stefan.press("n");
  await stefan.click(700, 400);
  await stefan.press("Escape");
  await expect.poll(async () => (await anna.overview())?.objects).toBe(1);

  await anna.page.getByRole("button", { name: "Stefan" }).click();
  await expect.poll(async () => (await anna.room())?.following).not.toBeNull();
  await clickMap(anna.page, 0.9, 0.8);
  await expect.poll(async () => (await anna.room())?.following).toBeNull();
  const before = await anna.view();
  await stefan.drag([[500, 300], [600, 350]], { button: "middle" });
  // What comes after Stefan's pan: his next note.
  await stefan.press("n");
  await stefan.click(300, 600);
  await stefan.press("Escape");
  await expect.poll(async () => (await anna.objects()).length).toBe(2);
  expect(await anna.view()).toEqual(before);

  // The keys of the view end following as well.
  await anna.page.getByRole("button", { name: "Stefan" }).click();
  await expect.poll(async () => (await anna.room())?.following).not.toBeNull();
  await anna.press("1");
  await expect.poll(async () => (await anna.room())?.following).toBeNull();
});

test("No overview map on a phone: the viewing page shows without it, though it is on in this browser", async ({ people }) => {
  const phone = await people.open("Anna", undefined, { width: 700, height: 900 }, () => localStorage.setItem("malzeit.overview-map", "on"), true);
  await expect(phone.page.getByText("View only")).toBeVisible();
  await expect(phone.overviewMap()).toHaveCount(0);
  await expect(phone.page.getByRole("button", { name: "Show the whole board" })).toHaveCount(0);
});
