// Links in Markdown notes (formatted-text spec, "Links in formatted text", "Allowed addresses" and
// "Opening a link"; ADR-6J688RHJ). The board's hook gives the layout of a note's text, with the
// address of each run that is a link, since the tests read no glyphs (web/CLAUDE.md). No test
// reaches another host: the tab a link opens is answered by a route.
import { Board, expect, test } from "./fixtures";

interface Run {
  text: string;
  x: number;
  width: number;
  link?: string;
}

interface Layout {
  height: number;
  lines: { top: number; height: number; runs: Run[] }[];
}

const PLAN = "https://example.com/plan";

/** Places a note centred on (400, 400), 200 wide, writes `text`, finishes it and picks Select;
 * returns its id. */
async function note(board: Board, text: string): Promise<string> {
  await board.press("n");
  await board.click(400, 400);
  await board.page.keyboard.type(text);
  await board.press("Escape");
  await board.press("v");
  const objects = await board.objects();
  return objects[objects.length - 1].id;
}

async function layoutOf(board: Board, id: string): Promise<Layout> {
  return (await board.page.evaluate((id) => (window as unknown as { malzeit: { noteLayout(id: string): Layout | null } }).malzeit.noteLayout(id), id))!;
}

/** The middle of the first run linking to `href` on the page. */
async function linkPoint(board: Board, id: string, href: string): Promise<[number, number]> {
  const layout = await layoutOf(board, id);
  const top = 300 + (200 - layout.height) / 2;
  for (const line of layout.lines) {
    const run = line.runs.find((r) => r.link === href);
    if (run) return [316 + run.x + run.width / 2, top + line.top + line.height / 2];
  }
  throw new Error(`no link to ${href}`);
}

async function ctrlClick(board: Board, x: number, y: number): Promise<void> {
  await board.page.keyboard.down("Control");
  await board.click(x, y);
  await board.page.keyboard.up("Control");
}

test("Open a link: Ctrl+click opens it in a new tab without an opener, and the selection stays", async ({ board, context }) => {
  await context.route("https://example.com/**", (route) => route.fulfill({ contentType: "text/html", body: "<p>plan</p>" }));
  const id = await note(board, `[plan](${PLAN})`);
  await board.click(150, 150);
  expect(await board.selection()).toEqual([]);
  const at = await linkPoint(board, id, PLAN);
  const opened = context.waitForEvent("page");
  await ctrlClick(board, ...at);
  const tab = await opened;
  await tab.waitForLoadState();
  expect(tab.url()).toBe(PLAN);
  expect(await tab.evaluate(() => window.opener)).toBeNull();
  await tab.close();
  expect(await board.selection()).toEqual([]);
  expect(await board.objects()).toHaveLength(1);
});

test("A click on a link selects the note: no tab opens", async ({ board, page, context }) => {
  const id = await note(board, `[plan](${PLAN})`);
  await board.click(150, 150);
  const tabs: string[] = [];
  context.on("page", (p) => tabs.push(p.url()));
  await board.click(...(await linkPoint(board, id, PLAN)));
  expect(await board.selection()).toEqual([id]);
  // A Ctrl+click beside the link comes after and opens nothing either: the plain click opened none.
  await ctrlClick(board, 480, 480);
  expect(tabs).toEqual([]);
  expect(context.pages()).toEqual([page]);
});

test("The address of a link: a tooltip with the address and the click, and a hand with Ctrl", async ({ board, page }) => {
  const id = await note(board, `[plan](${PLAN})`);
  await page.mouse.move(150, 150);
  await page.mouse.move(...(await linkPoint(board, id, PLAN)));
  const cursor = () => page.evaluate(() => getComputedStyle(document.querySelectorAll("canvas")[1]).cursor);
  await expect.poll(cursor).toBe("move");
  await page.keyboard.down("Control");
  await expect.poll(cursor).toBe("pointer");
  await page.keyboard.up("Control");
  const tip = page.getByRole("tooltip");
  await expect(tip).toBeVisible();
  await expect(tip.locator(".ui-tooltip-name")).toHaveText("Open link");
  await expect(tip.locator(".ui-tooltip-key")).toHaveText(/Ctrl\+click|⌘click/);
  await expect(tip.locator(".ui-tooltip-detail")).toHaveText(PLAN);
  await page.mouse.move(480, 480);
  await expect(tip).toBeHidden();
  await expect.poll(cursor).toBe("move");
});

test("A written-out address: www.example.com is a link to https, and the full stop is not", async ({ board }) => {
  const id = await note(board, "see www.example.com.");
  const runs = (await layoutOf(board, id)).lines.flatMap((l) => l.runs);
  // Where the line breaks depends on the browser's font, and the address may be broken in two.
  const linked = runs.filter((r) => r.link);
  expect(linked.map((r) => r.text).join("")).toBe("www.example.com");
  expect(new Set(linked.map((r) => r.link))).toEqual(new Set(["https://www.example.com/"]));
  expect(runs.filter((r) => !r.link).map((r) => r.text.trim()).join("")).toBe("see.");
  // It is underlined: ink just below the middle of the link's text, at its foot.
  const [x, y] = await linkPoint(board, id, "https://www.example.com/");
  const line = (await layoutOf(board, id)).lines[0];
  expect(await board.darkPixels(x, y + 0.42 * line.height, 2)).toBeGreaterThan(0);
});

test("An address that is not allowed: it shows as typed and opens nothing", async ({ board, page, context }) => {
  const id = await note(board, "[x](javascript:alert(1))");
  const runs = (await layoutOf(board, id)).lines.flatMap((l) => l.runs);
  expect(runs.map((r) => r.text).join("")).toBe("[x](javascript:alert(1))");
  expect(runs.some((r) => r.link)).toBe(false);
  await ctrlClick(board, 320, 400);
  expect(context.pages()).toEqual([page]);
});
