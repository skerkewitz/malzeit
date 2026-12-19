// Sharing a board, joining it, the people in the room and leaving (rooms and board-storage
// specs), with one browser context per person.
import { toolbar } from "./fixtures";
import { expect, test } from "./room";

test("Share a board: the address becomes a room link and the board stays", async ({ people }) => {
  const stefan = await people.open("Stefan");
  await stefan.press("r");
  await stefan.drag([[300, 300], [500, 420]]);
  const link = await stefan.share();
  expect(new URL(link).pathname).toMatch(/^\/r\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  expect(new URL(stefan.page.url()).pathname).toBe(new URL(link).pathname);
  expect((await stefan.objects()).map((o) => o.type)).toEqual(["rect"]);
  expect(await stefan.row()).toEqual(["Stefan (you)"]);
  // Sharing starts a new history.
  await expect(stefan.history("Undo")).toBeDisabled();
});

test("From the menu: in a room it offers New room instead of New board", async ({ people }) => {
  const stefan = await people.open("Stefan");
  await stefan.page.getByRole("button", { name: "Main menu" }).click();
  await expect(stefan.page.getByRole("menuitem", { name: "New board", exact: true })).toBeVisible();
  await stefan.press("Escape");
  await stefan.share();
  await stefan.page.getByRole("button", { name: "Main menu" }).click();
  await expect(stefan.page.getByRole("menuitem", { name: "New room", exact: true })).toBeVisible();
  await expect(stefan.page.getByRole("menuitem", { name: "New board", exact: true })).toHaveCount(0);
});

test("sharing without a known name asks for one first", async ({ people }) => {
  const anna = await people.open(null);
  await anna.inspector().getByRole("button", { name: "Share", exact: true }).click();
  await anna.page.getByLabel("Your name").fill("Anna");
  await anna.page.getByRole("dialog").getByRole("button", { name: "Share" }).click();
  await expect(anna.page.getByRole("textbox", { name: "Room link" })).toBeVisible();
  expect(await anna.page.evaluate(() => localStorage.getItem("malzeit.name"))).toBe("Anna");
});

test("Copy the link: the button puts the link on the clipboard", async ({ people }) => {
  const stefan = await people.open("Stefan");
  await stefan.inspector().getByRole("button", { name: "Share", exact: true }).click();
  const link = await stefan.page.getByRole("textbox", { name: "Room link" }).inputValue();
  // The dialog's button; the inspector behind it has one too.
  const dialog = stefan.page.getByRole("dialog", { name: "Invite colleagues" });
  await dialog.getByRole("button", { name: "Copy" }).click();
  await expect(dialog.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await stefan.page.evaluate(() => navigator.clipboard.readText())).toBe(link);
  await stefan.page.getByRole("button", { name: "Done" }).click();
  // Share again in a room: the dialog with the link, and no new room.
  await stefan.inspector().getByRole("button", { name: "Share", exact: true }).click();
  await expect(stefan.page.getByRole("textbox", { name: "Room link" })).toHaveValue(link);
  expect(new URL(stefan.page.url()).pathname).toBe(new URL(link).pathname);
});

test("Join a room: the board as it is, everyone in the row, drawing at once", async ({ people }) => {
  const stefan = await people.open("Stefan");
  await stefan.press("n");
  await stefan.click(400, 300);
  await stefan.page.keyboard.type("API");
  await stefan.press("Escape");
  const link = await stefan.share();
  const anna = await people.join("Anna", link);
  expect((await anna.objects()).map((o) => o.text)).toEqual(["API"]);
  await expect.poll(() => stefan.row()).toEqual(["Stefan (you)", "Anna"]);
  expect(await anna.row()).toEqual(["Anna (you)", "Stefan"]);
  // Nothing to undo for the one who joined.
  await expect(anna.history("Undo")).toBeDisabled();
  await anna.press("p");
  await anna.drag([[200, 500], [300, 550]]);
  await expect.poll(async () => (await stefan.objects()).map((o) => o.type)).toEqual(["note", "stroke"]);
});

test("Name remembered: the name field already holds the last name", async ({ people }) => {
  const stefan = await people.open("Stefan");
  const link = await stefan.share();
  const anna = await people.join("Anna", link);
  await anna.page.goto(new URL(link).pathname + "?test");
  await expect(anna.page.getByLabel("Your name")).toHaveValue("Anna");
});

test("names of 1 to 40 characters, not only spaces", async ({ people }) => {
  const stefan = await people.open("Stefan");
  const link = await stefan.share();
  const anna = await people.open(null, new URL(link).pathname + "?test");
  const join = anna.page.getByRole("button", { name: "Join" });
  await anna.page.getByLabel("Your name").fill("   ");
  await expect(join).toBeDisabled();
  await anna.page.getByLabel("Your name").fill("x".repeat(50));
  await expect(anna.page.getByLabel("Your name")).toHaveValue("x".repeat(40));
  await expect(join).toBeEnabled();
});

test("Two people named alike: both are in the room, each with a colour of their own", async ({ people }) => {
  const host = await people.open("Host");
  const link = await host.share();
  const first = await people.join("Tom", link);
  await people.join("Tom", link);
  await expect.poll(async () => (await host.room())?.people.length).toBe(3);
  const colours = (await first.room())!.people.map((p) => p.colour);
  expect(new Set(colours).size).toBe(3);
  await expect.poll(() => host.row()).toEqual(["Host (you)", "Tom", "Tom"]);
});

test("Someone leaves: closing the tab takes them out of the row", async ({ people }) => {
  const stefan = await people.open("Stefan");
  const link = await stefan.share();
  const anna = await people.join("Anna", link);
  await expect.poll(() => stefan.row()).toEqual(["Stefan (you)", "Anna"]);
  await anna.page.close({ runBeforeUnload: true });
  await expect.poll(() => stefan.row()).toEqual(["Stefan (you)"]);
});

test("Leave: back to the own board, and the others see the user go", async ({ people }) => {
  const stefan = await people.open("Stefan");
  await stefan.press("r");
  await stefan.drag([[600, 300], [700, 400]]);
  const link = await stefan.share();
  const anna = await people.open("Anna");
  await anna.press("p");
  await anna.drag([[200, 200], [300, 260]]);
  await anna.page.waitForTimeout(400);
  await anna.page.goto(new URL(link).pathname + "?test");
  await anna.page.getByRole("button", { name: "Join" }).click();
  await anna.joined();
  expect((await anna.objects()).map((o) => o.type)).toEqual(["rect"]);
  await anna.press("p");
  await anna.drag([[200, 400], [300, 460]]);
  await anna.inspector().getByRole("button", { name: "Leave", exact: true }).click();
  expect(new URL(anna.page.url()).pathname).toBe("/");
  expect((await anna.objects()).map((o) => o.type)).toEqual(["stroke"]);
  // What Anna drew in the room is not hers to undo on her own board.
  await expect(anna.history("Undo")).toBeDisabled();
  await expect(anna.inspector().getByRole("button", { name: "Share", exact: true })).toBeVisible();
  await expect.poll(() => stefan.row()).toEqual(["Stefan (you)"]);
});

test("Own board untouched: another tab at the own address shows the own board", async ({ people }) => {
  const stefan = await people.open("Stefan");
  const link = await stefan.share();
  const anna = await people.open("Anna");
  await anna.press("p");
  await anna.drag([[200, 200], [300, 260]]);
  await anna.page.waitForTimeout(400);
  await anna.page.goto(new URL(link).pathname + "?test");
  await anna.page.getByRole("button", { name: "Join" }).click();
  await anna.joined();
  await stefan.press("r");
  await stefan.drag([[600, 300], [700, 400]]);
  await expect.poll(async () => (await anna.objects()).map((o) => o.type)).toEqual(["rect"]);
  await anna.page.waitForTimeout(400);
  const tab = await anna.context.newPage();
  await tab.goto("/?test");
  await expect(toolbar(tab)).toBeVisible();
  const own = await tab.evaluate(() => (window as unknown as { malzeit: { objects(): { type: string }[] } }).malzeit.objects().map((o) => o.type));
  expect(own).toEqual(["stroke"]);
});

test("Server restarted: the room is gone, and the kept copy becomes a new room (Room copy kept)", async ({ people }) => {
  const stefan = await people.open("Stefan");
  await stefan.press("n");
  await stefan.click(400, 300);
  await stefan.page.keyboard.type("API");
  await stefan.press("Escape");
  const link = await stefan.share();
  await stefan.page.waitForTimeout(400);
  const id = new URL(link).pathname.slice(3);
  // The server forgets the room, as a restarted server does.
  await stefan.page.route(`**/api/rooms/${id}/**`, (route) => route.fulfill({ status: 404, body: "" }));
  await stefan.page.reload();
  await stefan.page.getByRole("button", { name: "Join" }).click();
  const dialog = stefan.page.getByRole("dialog", { name: "The room is gone" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Share the copy" }).click();
  await stefan.page.getByRole("button", { name: "Done" }).click();
  await stefan.joined();
  expect(new URL(stefan.page.url()).pathname).not.toBe(`/r/${id}`);
  expect((await stefan.objects()).map((o) => o.text)).toEqual(["API"]);
});

test("a wrong room link offers the own board", async ({ people }) => {
  const anna = await people.open("Anna");
  await anna.page.goto("/r/00000000-0000-4000-8000-000000000000?test");
  await anna.page.getByRole("button", { name: "Join" }).click();
  const dialog = anna.page.getByRole("dialog", { name: "The room is gone" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Share the copy" })).toHaveCount(0);
  await dialog.getByRole("button", { name: "Go to my board" }).click();
  expect(new URL(anna.page.url()).pathname).toBe("/");
  await expect(anna.inspector().getByRole("button", { name: "Share", exact: true })).toBeVisible();
});

test("Short drop: changes made meanwhile reach everyone once connected again", async ({ people }) => {
  const stefan = await people.open("Stefan");
  const link = await stefan.share();
  const anna = await people.join("Anna", link);
  // Offline, the browser cannot send; what it draws waits.
  await anna.context.setOffline(true);
  await anna.press("p");
  await anna.drag([[200, 500], [300, 550]]);
  await expect.poll(async () => (await anna.room())?.state).toBe("lost");
  await expect(anna.page.getByRole("status")).toContainText("Connection lost");
  await stefan.press("r");
  await stefan.drag([[600, 300], [700, 400]]);
  await anna.context.setOffline(false);
  await expect.poll(async () => (await anna.objects()).map((o) => o.type).sort(), { timeout: 15000 }).toEqual(["rect", "stroke"]);
  await expect.poll(async () => (await stefan.objects()).map((o) => o.type).sort()).toEqual(["rect", "stroke"]);
  await expect(anna.page.getByRole("status")).toHaveCount(0);
});
