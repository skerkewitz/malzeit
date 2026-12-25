// What a server that runs for weeks does to a browser: a room that expired, a server without
// a free room, a server with a smaller board, and an event stream the server closed (rooms
// spec, with "Empty rooms expire", "A limit on the number of rooms", "Options for the board
// limits" and "A stream that does not keep up is closed" of the room-server spec, and "The browser
// checks a change against the room's limits" of the shared-board spec). The other browser tests share one server, with its defaults but for a higher limit of rooms; each test here
// starts a server of its own, on a port the server picks, with the limits the test needs.
import { FORMAT_VERSION } from "../src/engine/format";
import { kindOf } from "./fixtures";
import { withServer } from "./ownServer";
import { expect, test as base } from "./room";

interface OwnServer {
  /** Options for the server, after --host and --port. */
  serverOptions: string[];
  /** The bound of an event stream in characters, or null for the server's own 8 MB. */
  streamBound: number | null;
  /** The address of the test's server. */
  ownServer: string;
}

const test = base.extend<OwnServer>({
  serverOptions: [[], { option: true }],
  streamBound: [null, { option: true }],
  ownServer: async ({ serverOptions, streamBound }, use) => {
    const script = streamBound === null ? ["../server/run.py"] : ["e2e/small_server.py", String(streamBound)];
    await withServer([...script, ...serverOptions], use);
  },
  // The pages of `people` open at the test's own server.
  baseURL: async ({ ownServer }, use) => use(ownServer),
});

test.describe("a server that holds one room", () => {
  test.use({ serverOptions: ["--max-rooms", "1"] });

  test("Share on a full server; A room becomes free: a message says so and the board stays, and a free room takes it later", async ({ people }) => {
    const stefan = await people.open("Stefan");
    await stefan.share();
    const anna = await people.open("Anna");
    await anna.press("r");
    await anna.drag([[300, 300], [500, 420]]);
    const share = anna.inspector().getByRole("button", { name: "Share", exact: true });
    const link = anna.page.getByRole("textbox", { name: "Room link" });
    await share.click();
    await expect(anna.page.getByRole("alert")).toContainText("The server has no free room: every room it can hold is in use. The board was not shared.");
    await expect(link).toHaveCount(0);
    expect(new URL(anna.page.url()).pathname).toBe("/");
    expect(await anna.room()).toBeNull();
    expect((await anna.objects()).map(kindOf)).toEqual(["rect"]);
    // Stefan's room goes on.
    await stefan.press("p");
    await stefan.drag([[200, 500], [300, 550]]);
    await stefan.synced();
    // Stefan leaves; his room is empty and gives way to Anna's.
    await stefan.inspector().getByRole("button", { name: "Leave", exact: true }).click();
    await expect(async () => {
      await share.click();
      await expect(link).toBeVisible({ timeout: 1000 });
    }).toPass();
    await anna.page.getByRole("button", { name: "Done" }).click();
    await anna.joined();
    expect(new URL(anna.page.url()).pathname).toMatch(/^\/r\//);
    expect((await anna.objects()).map(kindOf)).toEqual(["rect"]);
  });
});

test("Too many rooms waiting to be joined: a message says so and to try again in a minute, and the board stays", async ({ people }) => {
  const anna = await people.open("Anna");
  await anna.press("r");
  await anna.drag([[300, 300], [500, 420]]);
  // Ten rooms that nobody joins, on a server that can hold a hundred.
  const make = () => anna.page.request.post("/api/rooms", { data: { objects: [], version: FORMAT_VERSION } });
  for (let i = 0; i < 10; i++) expect((await make()).status()).toBe(201);
  await anna.inspector().getByRole("button", { name: "Share", exact: true }).click();
  await expect(anna.page.getByRole("alert")).toContainText(
    "The server has no free room right now: too many new rooms are waiting to be joined. The board was not shared. Try again in a minute.",
  );
  expect(new URL(anna.page.url()).pathname).toBe("/");
  expect((await anna.objects()).map(kindOf)).toEqual(["rect"]);
});

test.describe("a server whose boards hold two objects", () => {
  test.use({ serverOptions: ["--max-objects", "2"] });

  test("A full board on a server with a smaller limit: the browser takes the change back without sending it", async ({ people }) => {
    const stefan = await people.open("Stefan");
    await stefan.press("r");
    await stefan.drag([[300, 300], [400, 400]]);
    const link = await stefan.share();
    const anna = await people.join("Anna", link);
    const changes: string[] = [];
    stefan.page.on("request", (request) => {
      const body = request.postData() ?? "";
      if (request.method() === "POST" && body.includes('"type":"change"')) changes.push(body);
    });
    await stefan.drag([[500, 300], [600, 400]]);
    await stefan.synced();
    await expect.poll(async () => (await anna.objects()).length).toBe(2);
    expect(changes).toHaveLength(1);
    await stefan.drag([[700, 300], [800, 400]]);
    await expect(stefan.page.getByRole("alert")).toContainText("The board in this room is full, so your last change was taken back.");
    await expect.poll(async () => (await stefan.objects()).length).toBe(2);
    // A change within the limit goes out: once Anna has it, the taken-back one would have gone
    // out before it.
    await stefan.press("v");
    await stefan.click(500, 350);
    await stefan.press("Delete");
    await expect.poll(async () => (await anna.objects()).length).toBe(1);
    expect(changes.join("").split('"type":"change"')).toHaveLength(3);
  });

  test("Sharing a board over the limit: a server with a smaller limit does not share the board", async ({ people }) => {
    const stefan = await people.open("Stefan");
    await stefan.press("r");
    for (const x of [300, 450, 600]) await stefan.drag([[x, 300], [x + 100, 400]]);
    await stefan.inspector().getByRole("button", { name: "Share", exact: true }).click();
    await expect(stefan.page.getByRole("alert")).toContainText("The board is too large to share.");
    expect(new URL(stefan.page.url()).pathname).toBe("/");
    expect(await stefan.objects()).toHaveLength(3);
  });
});

test.describe("a server whose empty rooms expire after two seconds", () => {
  test.use({ serverOptions: ["--empty-room-hours", "0.0005"] });

  test("Room expired: the room is gone, and the kept copy becomes a new room", async ({ people }) => {
    const stefan = await people.open("Stefan");
    await stefan.press("n");
    await stefan.click(400, 300);
    await stefan.page.keyboard.type("API");
    await stefan.press("Escape");
    const link = await stefan.share();
    const path = new URL(link).pathname;
    // In the room for longer than the time: a room with someone in it does not expire.
    await stefan.page.waitForTimeout(2200);
    await stefan.press("p");
    await stefan.drag([[200, 500], [300, 550]]);
    await stefan.synced();
    await stefan.roomKept();
    await stefan.inspector().getByRole("button", { name: "Leave", exact: true }).click();
    expect(new URL(stefan.page.url()).pathname).toBe("/");
    // The server answers 403 to a stranger while the room is there, and 404 once it is not.
    const answer = async () => (await stefan.page.request.post(`/api/rooms${path.slice(2)}/messages`, { data: { client: "stranger", version: FORMAT_VERSION, messages: [] } })).status();
    await expect.poll(answer, { timeout: 10000 }).toBe(404);
    await stefan.page.goto(path + "?test");
    await stefan.page.getByRole("button", { name: "Join" }).click();
    const dialog = stefan.page.getByRole("dialog", { name: "The room is gone" });
    await expect(dialog).toContainText("nobody was in the room for too long");
    await dialog.getByRole("button", { name: "Share the copy" }).click();
    await stefan.page.getByRole("button", { name: "Done" }).click();
    await stefan.joined();
    expect(new URL(stefan.page.url()).pathname).not.toBe(path);
    expect((await stefan.objects()).map(kindOf)).toEqual(["note", "stroke"]);
    expect((await stefan.objects())[0].text).toBe("API");
  });
});

test.describe("a server whose event streams hold 20,000 characters", () => {
  test.use({ streamBound: 20000 });

  test("The server closes the stream: the browsers connect again, and nothing is lost", async ({ people }) => {
    const stefan = await people.open("Stefan");
    await stefan.press("r");
    await stefan.drag([[600, 300], [700, 400]]);
    const link = await stefan.share();
    const anna = await people.join("Anna", link);
    // One change larger than the bound: the server cannot hold it for any stream of the room,
    // so it closes Stefan's and Anna's, as it closes the stream of a browser that stopped
    // reading once 8 MB wait for it.
    const text = ("malzeit ".repeat(8) + "\n").repeat(400);
    expect(text.length).toBeGreaterThan(20000);
    await stefan.page.evaluate((t) => navigator.clipboard.writeText(t), text);
    await stefan.press("v");
    await stefan.page.mouse.move(200, 150);
    await stefan.press("Control+v");
    for (const person of [stefan, anna]) {
      await expect.poll(async () => (await person.room())?.state).toBe("lost");
      await expect(person.page.getByRole("status")).toContainText("Connection lost");
    }
    // Anna has not seen the text, and draws before her browser is connected again.
    expect((await anna.objects()).map(kindOf)).toEqual(["rect"]);
    await anna.press("p");
    await anna.drag([[200, 500], [300, 550]]);
    // The browsers connect again by themselves and get the board as it is now.
    for (const person of [stefan, anna]) {
      await expect.poll(async () => (await person.room())?.state, { timeout: 15000 }).toBe("open");
      await person.synced();
      await expect.poll(async () => (await person.objects()).map(kindOf)).toEqual(["rect", "text", "stroke"]);
      await expect(person.page.getByRole("status")).toHaveCount(0);
    }
    expect((await anna.objects())[1].text).toBe((await stefan.objects())[1].text);
    expect(await anna.objects()).toEqual(await stefan.objects());
    // Nobody left the room meanwhile: the new streams came within the grace period.
    expect(await stefan.row()).toEqual(["Stefan (you)", "Anna"]);
    expect(await anna.row()).toEqual(["Anna (you)", "Stefan"]);
    // And the room works as before.
    await anna.press("l");
    await anna.drag([[800, 600], [900, 650]]);
    await expect.poll(async () => (await stefan.objects()).map(kindOf)).toEqual(["rect", "text", "stroke", "line"]);
  });
});
