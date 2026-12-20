// The inspector in a room: the people in its header, the link to send, New room and Leave
// (inspector spec, "The inspector's header", "The room link in the inspector"; rooms spec,
// "Start a new room").
import { expect, test, type Person } from "./room";

function inspector(person: Person) {
  return person.page.getByRole("complementary", { name: "Inspector" });
}

test("In a room: the header shows both people, Share and the collapse button", async ({ people }) => {
  const stefan = await people.open("Stefan");
  const link = await stefan.share();
  await people.join("Anna", link);
  await expect.poll(() => stefan.row()).toEqual(["Stefan (you)", "Anna"]);
  const header = inspector(stefan).locator("header");
  await expect(header.getByRole("group", { name: "People in the room" })).toBeVisible();
  await expect(header).not.toContainText("Only you");
  await expect(header.getByRole("button", { name: "Share", exact: true })).toBeVisible();
  await expect(header.getByRole("button", { name: "Collapse inspector" })).toBeVisible();
  // Collapsed, the small bar still shows the people.
  await header.getByRole("button", { name: "Collapse inspector" }).click();
  await expect.poll(() => stefan.row()).toEqual(["Stefan (you)", "Anna"]);
});

test("Room buttons: with nothing selected the inspector shows New room and Leave", async ({ people }) => {
  const stefan = await people.open("Stefan");
  await stefan.share();
  await stefan.press("v");
  await expect(inspector(stefan).getByRole("button", { name: "New room" })).toBeVisible();
  await expect(inspector(stefan).getByRole("button", { name: "Leave", exact: true })).toBeVisible();
  // With something selected the room section gives way to the selection.
  await stefan.press("r");
  await stefan.drag([[200, 200], [300, 300]]);
  await stefan.press("v");
  await stefan.click(200, 250);
  await expect(inspector(stefan).getByRole("button", { name: "New room" })).toHaveCount(0);
});

test("Copy the room link: from the inspector", async ({ people }) => {
  const stefan = await people.open("Stefan");
  const link = await stefan.share();
  await expect(inspector(stefan).getByRole("textbox", { name: "Link to send" })).toHaveValue(link);
  await inspector(stefan).getByRole("button", { name: "Copy" }).click();
  await expect(inspector(stefan).getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await stefan.page.evaluate(() => navigator.clipboard.readText())).toBe(link);
});

test("A new room for another group", async ({ people }) => {
  const stefan = await people.open("Stefan");
  const link = await stefan.share();
  const anna = await people.join("Anna", link);
  await stefan.press("n");
  await stefan.click(400, 300);
  await stefan.page.keyboard.type("API");
  await stefan.press("Escape");
  await stefan.synced();
  await stefan.press("v");
  await stefan.click(800, 600);
  await inspector(stefan).getByRole("button", { name: "New room" }).click();
  const question = stefan.page.getByRole("dialog", { name: "Start a new room?" });
  await expect(question).toContainText("stays for the others");
  await question.getByRole("button", { name: "New room" }).click();
  const field = stefan.page.getByRole("dialog", { name: "Invite colleagues" }).getByRole("textbox", { name: "Room link" });
  await expect(field).toBeVisible();
  const newLink = await field.inputValue();
  await stefan.page.getByRole("button", { name: "Done" }).click();
  await stefan.joined();
  expect(newLink).not.toBe(link);
  expect(new URL(stefan.page.url()).pathname).toBe(new URL(newLink).pathname);
  expect(await stefan.objects()).toEqual([]);
  expect((await stefan.room())!.people.map((p) => p.name)).toEqual(["Stefan"]);
  // Anna is still in the first room with the note, without Stefan.
  await expect.poll(async () => (await anna.room())!.people.map((p) => p.name)).toEqual(["Anna"]);
  expect((await anna.objects()).map((o) => o.text)).toEqual(["API"]);
});

test("Cancel: still in the room", async ({ people }) => {
  const stefan = await people.open("Stefan");
  const link = await stefan.share();
  await inspector(stefan).getByRole("button", { name: "New room" }).click();
  await stefan.page.getByRole("dialog", { name: "Start a new room?" }).getByRole("button", { name: "Cancel" }).click();
  expect(stefan.page.url()).toContain(new URL(link).pathname);
  expect((await stefan.room())!.state).toBe("open");
});
