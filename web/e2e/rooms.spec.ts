// Sharing a board, joining it, the people in the room and leaving (rooms and board-storage
// specs), with one browser context per person.
import { request as get } from "node:http";
import { FORMAT_VERSION } from "../src/engine/format";
import { toolbar, kindOf } from "./fixtures";
import { expect, test } from "./room";

test("Share a board: the address becomes a room link and the board stays", async ({ people }) => {
  const stefan = await people.open("Stefan");
  await stefan.press("r");
  await stefan.drag([[300, 300], [500, 420]]);
  const link = await stefan.share();
  expect(new URL(link).pathname).toMatch(/^\/r\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  expect(new URL(stefan.page.url()).pathname).toBe(new URL(link).pathname);
  expect((await stefan.objects()).map(kindOf)).toEqual(["rect"]);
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

test("Open the user guide: in a new tab, without telling its site the room's link", async ({ people }) => {
  const stefan = await people.open("Stefan");
  await stefan.share();
  // The test answers for the guide's site, which it never asks.
  let referer: string | undefined = "not asked";
  await stefan.context.route("https://skerkewitz.github.io/**", async (route) => {
    referer = (await route.request().allHeaders()).referer;
    await route.fulfill({ contentType: "text/html", body: "<h1>malzeit user guide</h1>" });
  });
  await stefan.page.getByRole("button", { name: "Main menu" }).click();
  const [guide] = await Promise.all([stefan.context.waitForEvent("page"), stefan.page.getByRole("menuitem", { name: "User guide", exact: true }).click()]);
  await expect(guide.getByRole("heading", { name: "malzeit user guide" })).toBeVisible();
  expect(guide.url()).toBe("https://skerkewitz.github.io/malzeit/");
  expect(referer).toBeUndefined();
  await expect(stefan.page.getByRole("menu")).toHaveCount(0);
  expect((await stefan.room())?.state).toBe("open");
});

test("Share a board: without a known name, malzeit asks for one first", async ({ people }) => {
  const anna = await people.open(null);
  await anna.inspector().getByRole("button", { name: "Share", exact: true }).click();
  await anna.page.getByLabel("Your name").fill("Anna");
  await anna.page.getByRole("dialog").getByRole("button", { name: "Share" }).click();
  await expect(anna.page.getByRole("textbox", { name: "Room link" })).toBeVisible();
  expect(await anna.page.evaluate(() => localStorage.getItem("malzeit.name"))).toBe("Anna");
});

test("Copy the link; Share again in a room: the button puts the link on the clipboard", async ({ people }) => {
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
  await expect.poll(async () => (await stefan.objects()).map(kindOf)).toEqual(["note", "stroke"]);
});

test("Name remembered: the name field already holds the last name", async ({ people }) => {
  const stefan = await people.open("Stefan");
  const link = await stefan.share();
  const anna = await people.join("Anna", link);
  await anna.page.goto(new URL(link).pathname + "?test");
  await expect(anna.page.getByLabel("Your name")).toHaveValue("Anna");
});

test("names of 1 to 40 characters, not only spaces", { tag: "@regression" }, async ({ people }) => {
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
  await anna.kept();
  await anna.page.goto(new URL(link).pathname + "?test");
  await anna.page.getByRole("button", { name: "Join" }).click();
  await anna.joined();
  expect((await anna.objects()).map(kindOf)).toEqual(["rect"]);
  await anna.press("p");
  await anna.drag([[200, 400], [300, 460]]);
  await anna.inspector().getByRole("button", { name: "Leave", exact: true }).click();
  expect(new URL(anna.page.url()).pathname).toBe("/");
  expect((await anna.objects()).map(kindOf)).toEqual(["stroke"]);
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
  await anna.kept();
  await anna.page.goto(new URL(link).pathname + "?test");
  await anna.page.getByRole("button", { name: "Join" }).click();
  await anna.joined();
  await stefan.press("r");
  await stefan.drag([[600, 300], [700, 400]]);
  await expect.poll(async () => (await anna.objects()).map(kindOf)).toEqual(["rect"]);
  // Once the room's copy is kept, a write over the own board would have happened too.
  await anna.roomKept();
  const tab = await anna.context.newPage();
  await tab.goto("/?test");
  await expect(toolbar(tab)).toBeVisible();
  const own = await tab.evaluate(() => (window as unknown as { malzeit: { objects(): { type: string }[] } }).malzeit.objects().map((o) => o.type));
  expect(own).toEqual(["stroke"]);
});

test("Server restarted; Room copy kept: the room is gone, and the kept copy becomes a new room", async ({ people }) => {
  const stefan = await people.open("Stefan");
  await stefan.press("n");
  await stefan.click(400, 300);
  await stefan.page.keyboard.type("API");
  await stefan.press("Escape");
  const link = await stefan.share();
  await stefan.roomKept();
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

test("A newer colleague joins; Reload; The one exception: a dialog says the room uses a newer malzeit, Escape leaves it open, and the copy is kept", async ({ people, baseURL }) => {
  const anna = await people.open("Anna");
  await anna.press("n");
  await anna.click(400, 300);
  await anna.page.keyboard.type("API");
  await anna.press("Escape");
  const link = await anna.share();
  await anna.roomKept();
  const id = new URL(link).pathname.slice(3);
  // A browser of a newer malzeit joins: the test opens its event stream with a higher version
  // and keeps it open, so the room stays at that version.
  const newer = get(`${new URL(baseURL!).origin}/api/rooms/${id}/events?client=newer&name=Newer&version=${FORMAT_VERSION + 1}`);
  newer.end();
  try {
    const dialog = anna.page.getByRole("dialog", { name: "This room uses a newer malzeit" });
    await expect(dialog).toBeVisible();
    const kept = await anna.page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "null") as { objects: { text?: string }[] } | null, `malzeit.room.${id}`);
    expect(kept?.objects.map((o) => o.text)).toEqual(["API"]);
    // More than once: a browser may let the second press through.
    for (let i = 0; i < 3; i++) await anna.press("Escape");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Reload" }).click();
    // The page loads the room's link again. Its app is not newer here, so the room refuses it
    // once more and the dialog comes back.
    await anna.page.getByRole("button", { name: "Join" }).click();
    expect(new URL(anna.page.url()).pathname).toBe(`/r/${id}`);
    await expect(anna.page.getByRole("dialog", { name: "This room uses a newer malzeit" })).toBeVisible();
  } finally {
    newer.destroy();
  }
});

test("a wrong room link offers the own board", { tag: "@regression" }, async ({ people }) => {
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
  await expect.poll(async () => (await anna.objects()).map(kindOf).sort(), { timeout: 15000 }).toEqual(["rect", "stroke"]);
  await expect.poll(async () => (await stefan.objects()).map(kindOf).sort()).toEqual(["rect", "stroke"]);
  await expect(anna.page.getByRole("status")).toHaveCount(0);
});

test("Sharing a board over the limit: a message says so and the board stays", async ({ people }) => {
  const stefan = await people.open("Stefan");
  await stefan.press("r");
  await stefan.drag([[300, 300], [500, 420]]);
  // The server's answer for a board of more than 20,000 objects.
  await stefan.page.route("**/api/rooms", (route) =>
    route.request().method() === "POST" ? route.fulfill({ status: 413, body: "the board holds more than 20000 objects" }) : route.continue(),
  );
  await stefan.inspector().getByRole("button", { name: "Share", exact: true }).click();
  await expect(stefan.page.getByRole("alert")).toContainText("The board is too large to share.");
  await expect(stefan.page.getByRole("textbox", { name: "Room link" })).toHaveCount(0);
  expect(new URL(stefan.page.url()).pathname).toBe("/");
  expect((await stefan.objects()).map(kindOf)).toEqual(["rect"]);
});
