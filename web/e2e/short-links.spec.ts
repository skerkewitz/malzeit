// The short link of a room, from is.gd (rooms spec, "The short link to send" and "When no short
// link is asked for"; inspector spec, "The room link in the inspector"). No test asks is.gd:
// short_link_server.py has a stand-in for it in its own process.
import { withServer } from "./ownServer";
import { expect, test as base, type Person } from "./room";

/** A name colleagues could open, which the browser finds on this machine without asking for it.
 * At 127.0.0.1 a page asks for no short link. */
const NAME = "board.test";

const test = base.extend<{ server: string[] }>({
  server: [[], { option: true }],
  baseURL: async ({ server }, use) => {
    await withServer([...server, "--allow-host", NAME], (address) => use(address.replace("127.0.0.1", NAME)));
  },
});

test.use({ launchOptions: { args: [`--host-resolver-rules=MAP ${NAME} 127.0.0.1`] } });

/** The paths of the requests for a short link `person`'s page sends from now on. */
function shortLinkRequests(person: Person): string[] {
  const asked: string[] = [];
  person.page.on("request", (r) => {
    if (r.url().endsWith("/short-link")) asked.push(new URL(r.url()).pathname);
  });
  return asked;
}

const openShare = (person: Person) => person.inspector().getByRole("button", { name: "Share", exact: true }).click();
const dialogOf = (person: Person) => person.page.getByRole("dialog", { name: "Invite colleagues" });

test.describe("a server with short links on", () => {
  test.use({ server: ["e2e/short_link_server.py", "works"] });

  test("A short link to read out; The short link in the inspector: under the room link, the same for everyone", async ({ people }) => {
    const stefan = await people.open("Stefan");
    const asked = shortLinkRequests(stefan);
    await openShare(stefan);
    const dialog = dialogOf(stefan);
    const long = dialog.getByRole("textbox", { name: "Room link" });
    const short = dialog.getByRole("textbox", { name: "Short link" });
    await expect(short).toHaveValue("https://is.gd/Test01");
    await expect(long).toHaveValue(new RegExp(`^http://${NAME}:\\d+/r/`));
    expect((await short.boundingBox())!.y).toBeGreaterThan((await long.boundingBox())!.y);
    // Its own button copies it: pasted into the name of the board.
    await dialog.getByRole("button", { name: "Copy" }).nth(1).click();
    await expect(dialog.getByRole("button", { name: "Copied" })).toHaveCount(1);
    await dialog.getByRole("button", { name: "Done" }).click();
    const name = stefan.page.getByRole("textbox", { name: "Board name" });
    await name.fill("");
    await name.press("Control+v");
    await expect(name).toHaveValue("https://is.gd/Test01");
    await name.press("Escape");

    await expect(stefan.inspector().getByRole("textbox", { name: "Short link" })).toHaveValue("https://is.gd/Test01");
    await stefan.inspector().getByRole("button", { name: "Copy" }).nth(1).click();
    await expect(stefan.inspector().getByRole("button", { name: "Copied" })).toHaveCount(1);

    // A second request to the service would have given Test02.
    const anna = await people.join("Anna", stefan.page.url());
    await expect(anna.inspector().getByRole("textbox", { name: "Short link" })).toHaveValue("https://is.gd/Test01");
    await openShare(stefan);
    await expect(short).toHaveValue("https://is.gd/Test01");
    expect(asked).toHaveLength(1);
  });
});

test.describe("a server whose shortener refuses", () => {
  test.use({ server: ["e2e/short_link_server.py", "refuses"] });

  test("No short link to be had: the dialog shows the room link alone, and no message", async ({ people }) => {
    const stefan = await people.open("Stefan");
    const answer = stefan.page.waitForResponse((r) => r.url().endsWith("/short-link"));
    await openShare(stefan);
    expect(await (await answer).json()).toEqual({ link: null });
    await stefan.frame();
    const dialog = dialogOf(stefan);
    await expect(dialog.getByRole("textbox")).toHaveCount(1);
    await expect(dialog.getByRole("textbox", { name: "Room link" })).toBeVisible();
    await expect(stefan.page.getByRole("alert")).toHaveCount(0);
  });
});

test.describe("a server started without the options", () => {
  test.use({ server: ["../server/run.py"] });

  test("Short links are off: the dialog shows the room link alone, and the page asks for no other", async ({ people }) => {
    const stefan = await people.open("Stefan");
    const asked = shortLinkRequests(stefan);
    await stefan.share();
    // Share asks again for a short link where there is one to ask for.
    await openShare(stefan);
    const dialog = dialogOf(stefan);
    await expect(dialog.getByRole("textbox", { name: "Room link" })).toBeVisible();
    await expect(dialog.getByRole("textbox")).toHaveCount(1);
    await dialog.getByRole("button", { name: "Done" }).click();
    // A change that went out after it shows that nothing was asked before.
    await stefan.press("r");
    await stefan.drag([[300, 300], [500, 420]]);
    await stefan.synced();
    expect(asked).toEqual([]);
  });
});
