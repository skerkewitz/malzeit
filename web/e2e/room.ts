// Helpers for browser tests with several people in one room: each person is a page of their
// own browser context, checked like the single page of fixtures.ts.
import { expect, test as base, type BrowserContext, type Page } from "@playwright/test";
import { Board, type BoardObject, type FreshBrowser, type KeepTool, startBoard, toolbar, watchPolicy } from "./fixtures";

export interface RoomInfo {
  people: { client: string; name: string; colour: string }[];
  you: { client: string; name: string; colour: string } | null;
  following: string | null;
  state: string;
  pending: number;
}

/** One person's page in a room. */
export class Person extends Board {
  constructor(
    page: Page,
    readonly context: BrowserContext,
  ) {
    super(page);
  }

  async room(): Promise<RoomInfo | null> {
    return this.page.evaluate(() => (window as unknown as { malzeit: { room(): RoomInfo | null } }).malzeit.room());
  }

  /** The names in the row of people, as it shows them. */
  async row(): Promise<string[]> {
    // The row shows initials; each person's name is in their label.
    const people = this.page.getByRole("group", { name: "People in the room" }).locator(".person");
    return people.evaluateAll((els) => els.map((el) => el.getAttribute("aria-label") ?? ""));
  }

  /** Shares the board and returns the room's link, closing the link dialog. */
  async share(): Promise<string> {
    await this.inspector().getByRole("button", { name: "Share", exact: true }).click();
    const link = this.page.getByRole("textbox", { name: "Room link" });
    await expect(link).toBeVisible();
    const url = await link.inputValue();
    await this.page.getByRole("button", { name: "Done" }).click();
    await this.joined();
    return url;
  }

  /** Waits until the room's board is here. */
  async joined(): Promise<void> {
    await expect.poll(async () => {
      const room = await this.room();
      return room?.state === "open" && room.you !== null;
    }).toBe(true);
    await this.frame();
  }

  /** Waits until the browser has kept the copy of the room's board as it shows now. */
  async roomKept(fields: Record<string, unknown> = {}): Promise<void> {
    await this.kept(fields, `malzeit.room.${new URL(this.page.url()).pathname.slice(3)}`);
  }

  /** Waits until the user's changes have come back from the server. */
  async synced(): Promise<void> {
    await expect.poll(async () => (await this.room())?.pending).toBe(0);
    await this.frame();
  }

  /** The part of the board the canvas shows. */
  async area(): Promise<{ x: number; y: number; w: number; h: number }> {
    return this.page.evaluate(() => (window as unknown as { malzeit: { area(): { x: number; y: number; w: number; h: number } } }).malzeit.area());
  }

  async find(predicate: (o: BoardObject) => boolean): Promise<BoardObject | undefined> {
    return (await this.objects()).find(predicate);
  }
}

export interface People {
  /** Opens malzeit for a new person, with `name` remembered as their screen name. `script`
   * runs in the page before the app, as Playwright's init scripts do. With `phone` the main input is
   * a finger, and malzeit shows its viewing page. */
  open(name: string | null, path?: string, viewport?: { width: number; height: number }, script?: () => void, phone?: boolean): Promise<Person>;
  /** Opens a room link for a new person and joins as `name`. */
  join(name: string, link: string, viewport?: { width: number; height: number }, script?: () => void, phone?: boolean): Promise<Person>;
}

export const test = base.extend<{ people: People } & FreshBrowser & KeepTool>({
  freshBrowser: [false, { option: true }],
  keepTool: [true, { option: true }],
  people: async ({ browser, baseURL, freshBrowser, keepTool }, use) => {
    const origin = new URL(baseURL!).origin;
    const opened: { context: BrowserContext; errors: string[]; foreign: string[] }[] = [];
    const open = async (name: string | null, path = "/?test", viewport = { width: 1200, height: 800 }, script?: () => void, phone = false): Promise<Person> => {
      const context = await browser.newContext({
        baseURL: baseURL!,
        viewport,
        deviceScaleFactor: 2,
        isMobile: phone,
        hasTouch: phone,
        permissions: ["clipboard-read", "clipboard-write"],
      });
      if (name !== null) await context.addInitScript((n) => localStorage.setItem("malzeit.name", n), name);
      await context.addInitScript(watchPolicy);
      await startBoard(context, freshBrowser, keepTool);
      if (script) await context.addInitScript(script);
      const page = await context.newPage();
      const errors: string[] = [];
      const foreign: string[] = [];
      page.on("pageerror", (e) => errors.push(String(e)));
      page.on("console", (m) => {
        // A room that is gone answers 404, a room of a newer malzeit 409, a full room 413, a
        // server without a free room 503, and an offline page cannot send; the browser logs
        // them as failed requests.
        if (m.type() === "error" && !/status of (40[349]|413|503)|ERR_INTERNET_DISCONNECTED/.test(m.text())) errors.push(m.text());
      });
      page.on("request", (r) => {
        const url = r.url();
        if (!url.startsWith(origin) && !url.startsWith("data:")) foreign.push(url);
      });
      opened.push({ context, errors, foreign });
      await page.goto(path);
      await expect(phone ? page.getByText("View only") : toolbar(page)).toBeVisible();
      const person = new Person(page, context);
      await person.frame();
      return person;
    };
    const join = async (name: string, link: string, viewport?: { width: number; height: number }, script?: () => void, phone?: boolean): Promise<Person> => {
      const person = await open(null, new URL(link).pathname + "?test", viewport, script, phone);
      const field = person.page.getByLabel("Your name");
      await field.fill(name);
      await person.page.getByRole("button", { name: "Join" }).click();
      await person.joined();
      return person;
    };
    await use({ open, join });
    for (const { context, errors, foreign } of opened) {
      await context.close();
      expect(errors, "errors in the console").toEqual([]);
      expect(foreign, "requests to other hosts").toEqual([]);
    }
  },
});

export { expect };
