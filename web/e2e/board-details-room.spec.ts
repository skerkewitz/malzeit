// The board in the inspector while in a room: the link to send and a new room (inspector spec,
// "The room link in the inspector"; rooms spec, "Start a new room").
import { expect, test, type Person } from "./room";

function inspector(person: Person) {
  return person.page.getByRole("complementary", { name: "Inspector" });
}

test("Copy the room link from the inspector", async ({ people }) => {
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
