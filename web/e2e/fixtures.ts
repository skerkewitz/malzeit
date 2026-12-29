// The page under test, opened with ?test, and helpers that read the canvas and the board.
import { expect, test as base, type Locator, type Page } from "@playwright/test";
import { FORMAT_VERSION } from "../src/engine/format";
import type { OverviewState } from "../src/engine/overview";
import { WRITE_DELAY } from "../src/ui/storage";
import { KEEP_TOOL_KEY } from "../src/ui/switches";

export interface BoardObject {
  id: string;
  type: string;
  [key: string]: unknown;
}

/** A text of a connector as the page lays it out (connector-text spec), in board units. */
export interface ConnectorLabel {
  place: "text" | "startText" | "endText";
  box: { x: number; y: number; w: number; h: number };
  lines: string[];
  formatted: { layout: { lines: { runs: { text: string; font: { bold?: true } }[]; marker?: { kind: string; x: number } }[] } } | null;
  inLine: boolean;
}

/** What an object is: its type, for a shape its kind, such as "rect" (ADR-6J5CE0X0), and for a
 * connector "arrow" with an open arrow at its end or "line" without heads (ADR-6J5CE00R). */
export function kindOf(o: BoardObject): string {
  if (o.type === "connector") {
    const start = o.startHead ?? "none";
    const end = o.endHead ?? "none";
    return start === "none" && end === "arrow" ? "arrow" : start === "none" && end === "none" ? "line" : "connector";
  }
  return o.type === "shape" ? String(o.shape) : o.type;
}

/** The toolbar at the top centre, which appears once the engine runs (tool-selection spec). */
export function toolbar(page: Page) {
  return page.getByRole("toolbar", { name: "Drawing tools" });
}

/** Opens the menu at the top left and chooses `item` (page-layout spec, "The menu"). */
export async function openMenu(page: Page, item: string, role: "menuitem" | "menuitemcheckbox" = "menuitem"): Promise<void> {
  await page.getByRole("button", { name: "Main menu" }).click();
  await page.getByRole(role, { name: item, exact: true }).click();
}

/** The rows of which the first there has the main colour. */
const LINE_ROWS = ["Line", "Outline", "Text", "Paper"];

/** The rows that can have the control `name`, for Board.setting. */
const ROWS: readonly [RegExp, readonly string[]][] = [
  [/^(X|Y|Width|Height|Angle|Keep proportions|Opacity in percent)$/, ["Position and size"]],
  [/^(No|Plain|Linear|Radial) fill$|^(Light .*|White|Fill|Gradient .*|Swap the colours|Set the (first|second) colour)$|second colour$/i, ["Fill"]],
  [/^(No|Plain) outline$|^(Outline colour|Thin edge)$/, ["Outline"]],
  [/ text$|^(Text as the outline|Own colour)$/, ["Text"]],
  [/^(Solid|Dashed|Dotted|Exact width|Line style|Outline style)$|^(Line|Round|Flat) ends$/, ["Stroke"]],
  [/^(Straight|Elbow|Curved)$/, ["Route"]],
  [/^Start( head|:| at)/, ["Start"]],
  [/^(End( head|:| at)|Swap heads)/, ["End"]],
  [/^(Text (left|centre|right|width|fit|alignment)|Shrink|Grow|Overflow|No width)$/, ["Layout"]],
  [/^(Text size.*|Exact text size|Letter spacing|Weight|Font)$| (font|weight)$/, ["Font"]],
  [/^(Markdown|Plain|Wrap|Cut off)$/, ["Format"]],
  [/shadow/i, ["Shadow"]],
  [/ radius$|^All corners|^Corners of the polygon$/, ["Corners"]],
  [/^(Arc (start|end)|Hole)$/, ["Arc"]],
  [/^(What (happens|exists)|(Plain|More) shapes)$/, ["Shape"]],
  [/^(Black|Red|Blue|Green|Orange|Grey|Yellow|Pink|Purple)$/, LINE_ROWS],
];

/** A button that no line above has is a shape or a colour somebody added. */
function rowsOf(role: string, name: string): readonly string[] {
  if (role === "slider") return [name === "Width" ? "Stroke" : "Position and size"];
  return ROWS.find(([names]) => names.test(name))?.[1] ?? (role === "button" ? ["Shape", ...LINE_ROWS] : []);
}

export class Board {
  constructor(readonly page: Page) {
    // The app shows once its fonts are loaded, which can be after the page's load event.
    const { goto, reload } = page;
    const shown = async (loaded: Awaited<ReturnType<Page["goto"]>>) => {
      await page.waitForFunction(() => document.getElementById("app")?.childElementCount);
      return loaded;
    };
    page.goto = async (...args) => shown(await goto.apply(page, args));
    page.reload = async (...args) => shown(await reload.apply(page, args));
  }

  /** Waits until the engine has drawn what the last input changed. */
  async frame(): Promise<void> {
    await this.page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  }

  /** The most opaque pixel within `r` CSS pixels of (x, y) over both canvases: 0 is nothing. */
  async ink(x: number, y: number, r = 1): Promise<number> {
    return this.page.evaluate(
      ([x, y, r]) => {
        let best = 0;
        for (const c of document.querySelectorAll("canvas")) {
          const dpr = c.width / c.clientWidth;
          const half = Math.round(r * dpr) + 1;
          const d = c.getContext("2d")!.getImageData(Math.round(x * dpr) - half, Math.round(y * dpr) - half, 2 * half + 1, 2 * half + 1).data;
          for (let i = 3; i < d.length; i += 4) best = Math.max(best, d[i]);
        }
        return best;
      },
      [x, y, r],
    );
  }

  /** The colour of the most opaque pixel within `r` CSS pixels of (x, y), as "#rrggbb". */
  async colorAt(x: number, y: number, r = 2): Promise<string> {
    return this.page.evaluate(
      ([x, y, r]) => {
        let best = -1;
        let color = "";
        for (const c of document.querySelectorAll("canvas")) {
          const dpr = c.width / c.clientWidth;
          const half = Math.round(r * dpr);
          const d = c.getContext("2d")!.getImageData(Math.round(x * dpr) - half, Math.round(y * dpr) - half, 2 * half + 1, 2 * half + 1).data;
          for (let i = 0; i < d.length; i += 4) {
            if (d[i + 3] > best) {
              best = d[i + 3];
              color = "#" + [d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, "0")).join("");
            }
          }
        }
        return color;
      },
      [x, y, r],
    );
  }

  /** The colour seen within `r` CSS pixels of (x, y): the most opaque pixel of the topmost
   * canvas that is nearly opaque there, so a pointer drawn on the live layer wins over a note
   * under it. Falls back to `colorAt`. */
  async seenAt(x: number, y: number, r = 2): Promise<string> {
    const top = await this.page.evaluate(
      ([x, y, r]) => {
        for (const c of [...document.querySelectorAll("canvas")].reverse()) {
          const dpr = c.width / c.clientWidth;
          const half = Math.round(r * dpr);
          const d = c.getContext("2d")!.getImageData(Math.round(x * dpr) - half, Math.round(y * dpr) - half, 2 * half + 1, 2 * half + 1).data;
          for (let i = 0; i < d.length; i += 4) {
            if (d[i + 3] >= 200) return "#" + [d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, "0")).join("");
          }
        }
        return "";
      },
      [x, y, r],
    );
    return top || this.colorAt(x, y, r);
  }

  async drag(points: [number, number][], options: { button?: "left" | "middle"; steps?: number } = {}): Promise<void> {
    const { button = "left", steps = 4 } = options;
    const mouse = this.page.mouse;
    await mouse.move(...points[0]);
    await mouse.down({ button });
    for (const p of points.slice(1)) await mouse.move(...p, { steps });
    await mouse.up({ button });
    await this.frame();
  }

  async click(x: number, y: number): Promise<void> {
    await this.page.mouse.click(x, y);
    await this.frame();
  }

  async objects(): Promise<BoardObject[]> {
    return this.page.evaluate(() => (window as unknown as { malzeit: { objects(): BoardObject[] } }).malzeit.objects());
  }

  /** The board's description and tags (board-description spec). */
  async about(): Promise<{ description?: string } & Record<string, unknown>> {
    return this.page.evaluate(() => (window as unknown as { malzeit: { about(): Record<string, unknown> } }).malzeit.about());
  }

  /** The objects as the board shows them now, with what is dragged or previewed and no change yet. */
  async drawn(): Promise<BoardObject[]> {
    return this.page.evaluate(() => (window as unknown as { malzeit: { drawn(): BoardObject[] } }).malzeit.drawn());
  }

  /** The texts of the connector `id` where they are drawn, on the board. */
  async connectorLabels(id: string): Promise<ConnectorLabel[]> {
    return this.page.evaluate((id) => (window as unknown as { malzeit: { connectorLabels(id: string): ConnectorLabel[] } }).malzeit.connectorLabels(id), id);
  }

  /** The size at which the text of the object `id` is set, and how much room it takes. */
  async textSize(id: string): Promise<{ size: number; w: number; h: number } | null> {
    return this.page.evaluate((id) => (window as unknown as { malzeit: { textSize(id: string): { size: number; w: number; h: number } | null } }).malzeit.textSize(id), id);
  }

  /** The ids of the selected objects, in drawing order. */
  async selection(): Promise<string[]> {
    return this.page.evaluate(() => (window as unknown as { malzeit: { selection(): string[] } }).malzeit.selection());
  }

  /** How many changes to the board the engine has reported since the page loaded. */
  async boardChanges(): Promise<number> {
    return this.page.evaluate(() => (window as unknown as { malzeit: { boardChanges(): number } }).malzeit.boardChanges());
  }

  /** The ids of all objects on the board, in drawing order. */
  async ids(): Promise<string[]> {
    return (await this.objects()).map((o) => o.id);
  }

  /** Waits until the browser has kept the board with the objects it shows now and with
   * `fields`, such as `{ name: "retro" }`: the own board, or under `key` the copy of a room's
   * board (Person.roomKept). The browser writes the board WRITE_DELAY ms after a change. The
   * board's grid entry is not one of its objects. */
  async kept(fields: Record<string, unknown> = {}, key = "malzeit.board"): Promise<void> {
    const objects = await this.ids();
    await expect
      .poll(() =>
        this.page.evaluate((key) => {
          try {
            const kept = JSON.parse(localStorage.getItem(key) ?? "null") as Record<string, unknown> & { objects: { id: string; type: string }[] };
            return { ...kept, objects: kept.objects.filter((o) => o.type !== "grid" && o.type !== "palette" && o.type !== "about").map((o) => o.id) };
          } catch {
            return null;
          }
        }, key),
      )
      .toMatchObject({ ...fields, objects });
  }

  /** Waits until the browser has written the board for every change made before now, or has
   * found nothing to write: a timer set now with the keeper's delay fires after the keeper's.
   * For a test that checks that something is not kept, or not said again. */
  async writesDone(): Promise<void> {
    await this.page.evaluate((delay) => new Promise((resolve) => setTimeout(resolve, delay)), WRITE_DELAY);
  }

  /** The box around every pixel in the selection's colour, in CSS pixels, or null. With a
   * frame shown, its corners are 4 pixels inside the box's corners (half a handle). */
  async selectionBox(): Promise<{ x1: number; y1: number; x2: number; y2: number } | null> {
    return this.page.evaluate(() => {
      let box: { x1: number; y1: number; x2: number; y2: number } | null = null;
      for (const c of document.querySelectorAll("canvas")) {
        const dpr = c.width / c.clientWidth;
        const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] < 200 || Math.abs(d[i] - 0x19) > 30 || Math.abs(d[i + 1] - 0x71) > 30 || Math.abs(d[i + 2] - 0xc2) > 30) continue;
          const x = ((i / 4) % c.width) / dpr;
          const y = Math.floor(i / 4 / c.width) / dpr;
          if (!box) box = { x1: x, y1: y, x2: x, y2: y };
          else box = { x1: Math.min(box.x1, x), y1: Math.min(box.y1, y), x2: Math.max(box.x2, x), y2: Math.max(box.y2, y) };
        }
      }
      return box;
    });
  }

  /** How many CSS pixels within `r` of (x, y) have the selection's colour, at least as opaque
   * as `alpha` (0 to 255; the highlight of a connector target is half transparent). */
  async selectionPixels(x: number, y: number, r: number, alpha = 200): Promise<number> {
    return this.page.evaluate(
      ([x, y, r, alpha]) => {
        let count = 0;
        for (const c of document.querySelectorAll("canvas")) {
          const dpr = c.width / c.clientWidth;
          const d = c.getContext("2d")!.getImageData(Math.round((x - r) * dpr), Math.round((y - r) * dpr), Math.round(2 * r * dpr), Math.round(2 * r * dpr)).data;
          for (let i = 0; i < d.length; i += 4) {
            if (d[i + 3] > alpha && Math.abs(d[i] - 0x19) < 30 && Math.abs(d[i + 1] - 0x71) < 30 && Math.abs(d[i + 2] - 0xc2) < 30) count += 1 / (dpr * dpr);
          }
        }
        return count;
      },
      [x, y, r, alpha],
    );
  }

  async view(): Promise<{ x: number; y: number; zoom: number }> {
    return this.page.evaluate(() => (window as unknown as { malzeit: { view(): { x: number; y: number; zoom: number } } }).malzeit.view());
  }

  /** What the overview map shows, or null while there is none (overview-map spec). */
  async overview(): Promise<OverviewState | null> {
    return this.page.evaluate(() => (window as unknown as { malzeit: { overview(): OverviewState | null } }).malzeit.overview());
  }

  /** The panel of the overview map. */
  overviewMap() {
    return this.page.getByRole("img", { name: "Overview map" });
  }

  /** The name of the tool whose toolbar button looks pressed. */
  async tool(): Promise<string | null> {
    const pressed = this.toolbar().locator("button.tool[aria-pressed='true']");
    return (await pressed.count()) === 1 ? pressed.getAttribute("aria-label") : null;
  }

  /** The tooltip of `control`, shown by resting the pointer on it: "Name [key] detail", without
   * the parts it does not have (page-layout spec, "Tooltips"). */
  async tip(control: Locator): Promise<string> {
    // Away first: a control the pointer is already on shows no tooltip after a press.
    await this.page.mouse.move(480, 400);
    await control.hover();
    const tip = this.page.getByRole("tooltip");
    await expect(tip).toBeVisible();
    const part = async (name: string) => (await tip.locator(`.ui-tooltip-${name}`).allTextContents())[0];
    const [name, key, detail] = [await part("name"), await part("key"), await part("detail")];
    return [name, key && `[${key}]`, detail].filter(Boolean).join(" ");
  }

  /** The toolbar at the top centre (tool-selection spec). */
  toolbar() {
    return toolbar(this.page);
  }

  /** A button of the toolbar: a tool, an arrow beside one, Mermaid diagram or Recognise shapes. */
  button(name: string) {
    return this.toolbar().getByRole("button", { name, exact: true });
  }

  /** The row of choices below the toolbar: "Pen choices", "Highlighter choices", "Shapes" or "Connector choices"
   * (tool-selection spec, "The tool option bar"), or "Diagram types". */
  toolRow(name: "Pen choices" | "Highlighter choices" | "Shapes" | "Connector choices" | "Diagram types") {
    return this.page.getByRole("toolbar", { name, exact: true });
  }

  /** The inspector on the right (inspector spec). */
  inspector() {
    return this.page.getByRole("complementary", { name: "Inspector" });
  }

  /** The row `name` of the inspector, such as "Fill" (inspector spec, "One row for each property"). */
  inspectorRow(name: string) {
    return this.inspector().locator(`[data-popup-row][aria-label^="${name}: "]`);
  }

  /** The popup beside the inspector that the row `name` opens (inspector spec, "The popup of a row"). */
  popup(name: string) {
    return this.inspector().getByRole("dialog", { name, exact: true });
  }

  /** The popup of the row `name`, opened unless it is open already. */
  async open(name: string): Promise<Locator> {
    const row = this.inspectorRow(name);
    if ((await row.getAttribute("aria-expanded")) !== "true") await row.click();
    await expect(this.popup(name)).toBeVisible();
    return this.popup(name);
  }

  /** Closes the popup of a row, if one is open, so that the next Escape is for the board or for the text being written. */
  async closePopup(): Promise<void> {
    const open = this.inspector().locator('[data-popup-row][aria-expanded="true"]');
    if (await open.count()) await open.click();
    await expect(open).toHaveCount(0);
  }

  /** Selects nothing: the first Escape is for an open popup. */
  async deselect(): Promise<void> {
    await this.closePopup();
    await this.press("Escape");
  }

  /** The control `name` for the selection or for new objects of the active tool, with the popup it is in opened. Where no row has it,
   * the locator finds nothing. */
  async setting(role: "button" | "spinbutton" | "slider" | "group", name: string, rows: readonly string[] = rowsOf(role, name)): Promise<Locator> {
    await this.frame();
    for (const row of rows) {
      if (await this.inspectorRow(row).count()) return (await this.open(row)).getByRole(role, { name, exact: true }).first();
    }
    return this.inspector().getByRole(role, { name, exact: true });
  }

  /** A choice in the popups of the inspector, such as "Light blue" or "Dashed", with its popup opened. */
  style(name: string): Promise<Locator> {
    return this.setting("button", name);
  }

  /** The lock for the proportions of the selection; `aria-pressed` says whether it is on (inspector spec, "Keep proportions in the
   * inspector"). */
  keepProportions(): Promise<Locator> {
    return this.setting("button", "Keep proportions");
  }

  /** The field for the position or the size of the selection (inspector spec, "Position and size"). */
  placeField(name: "X" | "Y" | "Width" | "Height" | "Angle"): Promise<Locator> {
    return this.setting("spinbutton", name);
  }

  /** The field for the width of lines. */
  widthField(): Promise<Locator> {
    return this.setting("spinbutton", "Exact width");
  }

  /** Sets the width in the inspector's field, for the selection or new objects (drawing-style
   * spec, "Line widths"). */
  async width(value: number): Promise<void> {
    const field = await this.widthField();
    await field.fill(String(value));
    await field.press("Enter");
    await this.frame();
  }

  /** Undo or Redo at the bottom left (undo-history spec). */
  history(name: "Undo" | "Redo") {
    return this.page.getByRole("group", { name: "History" }).getByRole("button", { name, exact: true });
  }

  /** The selection's quick bar (quick-bar spec). */
  quickBar() {
    return this.page.getByRole("toolbar", { name: "Quick bar", exact: true });
  }

  /** Opens Line colour in a quick bar, the selection's by default, and picks `name`, such as
   * "Blue" (quick-bar spec, "The line colour menu"). */
  async lineColour(name: string, bar: Locator = this.quickBar()): Promise<void> {
    await bar.getByRole("button", { name: "Line colour", exact: true }).click();
    await this.colours("Line colour").getByRole("button", { name, exact: true }).click();
  }

  /** The open palette or picker of a colour button, such as "Line colour" (drawing-style spec, "The palette"), or the popup of a row. */
  colours(name: string) {
    return this.page.getByRole("dialog", { name, exact: true });
  }

  /** The button after the few colours of the pen's tool option bar, which opens the palette. */
  moreColours() {
    return this.toolRow("Pen choices").getByRole("button", { name: "More colours", exact: true });
  }

  /** Opens the palette of a colour button outside the inspector and goes on to its picker. */
  async picker(button: Locator): Promise<Locator> {
    const name = (await button.getAttribute("aria-label"))!;
    await button.click();
    const panel = this.colours(name);
    await panel.getByRole("button", { name: "Custom…" }).click();
    return panel;
  }

  /** The popup with the main colour of the selection or of the active tool: its line, or the paper of notes. */
  async mainColours(): Promise<Locator> {
    await this.frame();
    for (const row of LINE_ROWS) if (await this.inspectorRow(row).count()) return this.open(row);
    throw new Error("No row of the inspector has a colour");
  }

  /** Opens the menu at the top left and chooses `item` (page-layout spec, "The menu"). */
  async menu(item: "Open" | "Save" | "Description and tags" | "Export" | "Find on the board" | "Insert legend" | "What shapes mean" | "Keyboard shortcuts" | "New board" | "New room"): Promise<void> {
    await openMenu(this.page, item);
  }

  /** Picks the shape tool with the arrow beside it and `kind`, such as "Diamond", from its row
   * (shape-tools spec, "Choose the shape"); the shape tool is active afterwards. */
  async chooseShape(kind: string): Promise<void> {
    await this.button("Choose the shape").click();
    await this.toolRow("Shapes").getByRole("button", { name: kind, exact: true }).click();
    await this.frame();
  }

  async press(key: string): Promise<void> {
    await this.page.keyboard.press(key);
    await this.frame();
  }

  zoomDisplay() {
    return this.page.getByRole("group", { name: "Zoom" }).locator(".value");
  }

  textField() {
    return this.page.getByRole("textbox", { name: "Text" });
  }

  noteField() {
    return this.page.getByRole("textbox", { name: "Note" });
  }

  /** How many CSS pixels within `r` of (x, y) are dark, such as text on a note. */
  async darkPixels(x: number, y: number, r: number): Promise<number> {
    return this.page.evaluate(
      ([x, y, r]) => {
        let count = 0;
        const c = document.querySelector("canvas")!;
        const dpr = c.width / c.clientWidth;
        const d = c.getContext("2d")!.getImageData(Math.round((x - r) * dpr), Math.round((y - r) * dpr), Math.round(2 * r * dpr), Math.round(2 * r * dpr)).data;
        for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && d[i] < 100 && d[i + 1] < 100 && d[i + 2] < 100) count++;
        return count / (dpr * dpr);
      },
      [x, y, r],
    );
  }
}

/** Runs in the page before the app: logs each breach of the Content Security Policy as an
 * error, which fails the test (ADR-6HR8ZMTT), and keeps it in `malzeitViolations`. */
export function watchPolicy(): void {
  const seen: string[] = [];
  (window as unknown as { malzeitViolations: string[] }).malzeitViolations = seen;
  document.addEventListener("securitypolicyviolation", (e) => {
    const text = `CSP violation: ${e.effectiveDirective} ${e.blockedURI} ${e.sample}`.trim();
    seen.push(text);
    console.error(text);
  });
}

/** Runs in the page before its scripts: the browser keeps an empty board without a grid, as a
 * browser that used malzeit 0.6.0 does, so that a test draws without the grid a new board
 * starts with (layout spec, "A new board has the grid"). Once per tab, and only when nothing is
 * kept: a reload or a test's own kept board stays as it is. */
export function keptWithoutGrid(version: number): void {
  if (sessionStorage.getItem("malzeit.test.kept")) return;
  sessionStorage.setItem("malzeit.test.kept", "1");
  if (!localStorage.getItem("malzeit.board")) localStorage.setItem("malzeit.board", JSON.stringify({ malzeit: version, objects: [] }));
}

/** The option that starts a test in a fresh browser, whose first board is a new one with the
 * grid on. Without it, a test starts on a kept board without a grid (`keptWithoutGrid`). */
export interface FreshBrowser {
  freshBrowser: boolean;
}

/** Runs in the page before its scripts: the tool selection lock is on, once per tab, so that a test's own
 * choice outlives a reload. */
function keptTool(key: string): void {
  if (sessionStorage.getItem("malzeit.test.tool")) return;
  sessionStorage.setItem("malzeit.test.tool", "1");
  localStorage.setItem(key, "on");
}

/** The option whether a test starts with the tool selection lock on, so that it can draw several objects in a
 * row. With false it is off, as in a new browser (tool-selection spec, "Tool selection lock"). */
export interface KeepTool {
  keepTool: boolean;
}

/** Prepares `target`, a page or a browser context, for the options. */
export async function startBoard(target: { addInitScript: Page["addInitScript"] }, fresh: boolean, keepTool: boolean): Promise<void> {
  if (keepTool) await target.addInitScript(keptTool, KEEP_TOOL_KEY);
  if (!fresh) await target.addInitScript(keptWithoutGrid, FORMAT_VERSION);
}

/** Every test checks at its end that the page logged no error, which includes a breach of the
 * Content Security Policy, and asked no other host. */
export const test = base.extend<{ board: Board } & FreshBrowser & KeepTool>({
  keepTool: [true, { option: true }],
  freshBrowser: [false, { option: true }],
  board: async ({ page, baseURL, freshBrowser, keepTool }, use) => {
    const errors: string[] = [];
    const foreign: string[] = [];
    const origin = new URL(baseURL!).origin;
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.addInitScript(watchPolicy);
    await startBoard(page, freshBrowser, keepTool);
    page.on("request", (r) => {
      const url = r.url();
      if (!url.startsWith(origin) && !url.startsWith("data:")) foreign.push(url);
    });
    await page.goto("/?test");
    // The toolbar appears once the engine runs.
    await expect(toolbar(page)).toBeVisible();
    const board = new Board(page);
    await board.frame();
    await use(board);
    expect(errors, "errors in the console").toEqual([]);
    expect(foreign, "requests to other hosts").toEqual([]);
  },
});

export { expect };
