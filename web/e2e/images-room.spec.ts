// images in a room: pictures that travel with the board between people (images spec, "Images
// in a room" and "A room without space for a picture"; board-storage, "A room that is gone").
import { expect, test, type Person } from "./room";
import { kindOf } from "./fixtures";
import { images, pastePicture, pictureInfo, stored, type PictureInfo } from "./pictures";

/** Waits until `person` has the picture `name`, loaded from the room, and returns what it is. */
async function hasPicture(person: Person, name: string): Promise<PictureInfo> {
  await expect.poll(() => pictureInfo(person.page, name)).not.toBeNull();
  return (await pictureInfo(person.page, name))!;
}

test("A colleague pastes a screenshot", async ({ people }) => {
  const stefan = await people.open("Stefan");
  const link = await stefan.share();
  const anna = await people.join("Anna", link);
  await pastePicture(stefan, "screenshot", 800, 600, 400, 350);
  const [image] = await images(stefan);
  const theirs = await images(anna);
  expect(theirs).toEqual([image]);
  expect(await hasPicture(anna, image.picture)).toEqual(await pictureInfo(stefan.page, image.picture));
  // Anna's view is Stefan's: the blue title bar near the image's top left, not a grey box.
  await expect.poll(() => anna.colorAt(210, 205)).toBe("#1971c2");
});

test("Share a board with images", async ({ people }) => {
  const stefan = await people.open("Stefan");
  await pastePicture(stefan, "screenshot", 800, 600, 300, 300);
  await images(stefan);
  await pastePicture(stefan, "photo", 640, 480, 800, 500);
  const [shot, photo] = await images(stefan, 2);
  const link = await stefan.share();
  const anna = await people.join("Anna", link);
  expect((await images(anna, 2)).map((o) => o.picture)).toEqual([shot.picture, photo.picture]);
  expect(await hasPicture(anna, shot.picture)).toEqual(await pictureInfo(stefan.page, shot.picture));
  expect(await hasPicture(anna, photo.picture)).toEqual(await pictureInfo(stefan.page, photo.picture));
});

test("The room is full: the image is taken back and no one sees it", async ({ people }) => {
  const stefan = await people.open("Stefan");
  const link = await stefan.share();
  const anna = await people.join("Anna", link);
  const id = new URL(link).pathname.slice(3);
  // The server's answer when the room's pictures would pass 100 MB.
  await stefan.page.route(`**/api/rooms/${id}/pictures/*`, (route) =>
    route.request().method() === "PUT" ? route.fulfill({ status: 413, body: "the room's pictures would be larger than 104857600 bytes" }) : route.continue(),
  );
  await stefan.press("r");
  await stefan.drag([[100, 600], [200, 700]]);
  await pastePicture(stefan, "screenshot", 400, 300);
  await expect(stefan.page.getByRole("alert")).toContainText("This room has no space for more pictures.");
  await stefan.synced();
  expect((await stefan.objects()).map(kindOf)).toEqual(["rect"]);
  // The server orders the changes: once Anna has the line drawn after the picture, a change
  // that added the image would have reached her before it.
  await stefan.press("l");
  await stefan.drag([[300, 600], [400, 650]]);
  await expect.poll(async () => (await anna.objects()).map(kindOf)).toEqual(["rect", "line"]);
});

test("A room that is gone: the kept copy, shared as a new room, shows the screenshot", async ({ people }) => {
  const stefan = await people.open("Stefan");
  const link = await stefan.share();
  const anna = await people.join("Anna", link);
  await pastePicture(anna, "screenshot", 400, 300);
  const [image] = await images(anna);
  await images(stefan);
  await hasPicture(stefan, image.picture);
  // The room copy and its picture are kept in Stefan's browser.
  await stefan.roomKept();
  await expect.poll(() => stored(stefan)).toContain(image.picture);
  const id = new URL(link).pathname.slice(3);
  // The server forgets the room, as a restarted server does.
  await stefan.page.route(`**/api/rooms/${id}/**`, (route) => route.fulfill({ status: 404, body: "" }));
  await stefan.page.reload();
  await stefan.page.getByRole("button", { name: "Join" }).click();
  const dialog = stefan.page.getByRole("dialog", { name: "The room is gone" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Share the copy" }).click();
  const field = stefan.page.getByRole("textbox", { name: "Room link" });
  await expect(field).toBeVisible();
  const newLink = await field.inputValue();
  await stefan.page.getByRole("button", { name: "Done" }).click();
  await stefan.joined();
  expect(newLink).not.toBe(link);
  // Someone who has never seen the picture joins the new room and gets it from there.
  const erik = await people.join("Erik", newLink);
  expect((await images(erik)).map((o) => o.picture)).toEqual([image.picture]);
  await hasPicture(erik, image.picture);
});
