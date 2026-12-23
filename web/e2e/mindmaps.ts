// Helpers for the browser tests of the mind map editor.
import { readFile } from "node:fs/promises";
import { expect, type Locator } from "@playwright/test";
import { Board } from "./fixtures";

/** A map with a branch on each side: Mermaid puts Food on the right, Travel on the left. */
export const TRIP = "mindmap\n  root((Trip))\n    Food\n      Lunch\n    Travel\n      Train";

export const front = (settings: string, map: string) => `---\n${settings}\n---\n${map}`;
export const BY_DEPTH = "config:\n  mindmap:\n    colorBy: depth";

export class MindmapPage {
  constructor(readonly board: Board) {}

  get page() {
    return this.board.page;
  }

  /** The source of the only diagram on the board, or null when there is none. */
  async source(): Promise<string | null> {
    const o = (await this.board.objects()).find((x) => x.type === "mermaid");
    return o ? (o.source as string) : null;
  }

  async expectSource(source: string): Promise<void> {
    await expect.poll(() => this.source()).toBe(source);
  }

  editor(): Locator {
    return this.page.getByRole("application", { name: "Mind map editor" });
  }

  sourceEditor(): Locator {
    return this.page.getByRole("dialog", { name: "Mermaid source" });
  }

  node(label: string): Locator {
    return this.editor().locator(`.node[data-label="${label}"]`);
  }

  field(): Locator {
    return this.editor().getByRole("textbox", { name: "Node name" });
  }

  /** Waits until the node `label` is the selected one. */
  async selected(label: string): Promise<void> {
    await expect(this.editor().locator(".node.selected")).toHaveAttribute("data-label", label);
  }

  async box(label: string): Promise<{ x: number; y: number; width: number; height: number; cx: number; cy: number }> {
    const box = (await this.node(label).boundingBox())!;
    return { ...box, cx: box.x + box.width / 2, cy: box.y + box.height / 2 };
  }

  async pick(label: string): Promise<void> {
    await this.node(label).click();
    await this.selected(label);
  }

  async dragNode(from: string, to: string): Promise<void> {
    const [a, b] = [await this.box(from), await this.box(to)];
    await this.board.drag([[a.cx, a.cy], [b.cx, b.cy]]);
  }

  /** Puts a diagram of `source` on the board, from about (x, y) on, and leaves it selected. */
  async insert(source: string, x = 480, y = 420): Promise<void> {
    await this.page.mouse.move(x, y);
    await this.board.press("m");
    const text = this.sourceEditor().getByRole("textbox", { name: "Mermaid source" });
    await text.fill(source);
    await this.expectSource(source);
    await expect.poll(async () => this.state()).not.toBe("pending");
    await this.board.press("Escape");
    await expect(this.sourceEditor()).toBeHidden();
    const [o] = (await this.board.objects()).filter((o) => o.type === "mermaid") as unknown as { x: number; y: number; w: number; h: number }[];
    this.placed = { x: o.x, y: o.y, w: o.w, h: o.h };
  }

  /** The box of the inserted map on the board, at 100%. */
  placed = { x: 0, y: 0, w: 0, h: 0 };

  private async state(): Promise<string | null> {
    return this.page.evaluate(() => {
      const hook = (window as unknown as { malzeit: { objects(): { id: string; type: string }[]; diagramState(id: string): string | null } }).malzeit;
      return hook.diagramState(hook.objects().find((o) => o.type === "mermaid")!.id);
    });
  }

  /** Puts a map on the board and opens it, with the root selected. */
  async open(source = TRIP, x = 420, y = 350): Promise<void> {
    await this.insert(source, x, y);
    await this.board.quickBar().getByRole("button", { name: "Edit mind map" }).click();
    await expect(this.editor()).toBeFocused();
    await expect(this.editor().locator(".node.selected")).toBeVisible();
  }

  /** The control of a colour in the inspector, such as "Level 1". */
  colour(name: string): Locator {
    return this.board.inspector().getByRole("button", { name: `Colour of ${name}`, exact: true });
  }

  /** A button of the choice in the inspector: Off, By depth or By branch. */
  colourBy(name: string): Locator {
    return this.board.inspector().getByRole("group", { name: "Mind map colours" }).getByRole("button", { name, exact: true });
  }

  /** Gives the selected map the look Plain, the only one with a grey map. */
  async plain(): Promise<void> {
    const plain = this.board.inspector().getByRole("group", { name: "Look", exact: true }).getByRole("button", { name: "Plain", exact: true });
    await plain.click();
    await expect(plain).toHaveAttribute("aria-pressed", "true");
  }

  /** Tries `colors` in the picker of a colour and closes it with the last. */
  async tryColours(name: string, colors: string[]): Promise<void> {
    const panel = await this.board.picker(`Colour of ${name}`);
    for (const c of colors) await panel.getByRole("textbox", { name: "Hex" }).fill(c);
    await this.board.page.keyboard.press("Escape");
    await expect(panel).toHaveCount(0);
  }

  /** The colour the board shows inside the node `label`, near its left edge. */
  async fill(label: string): Promise<string> {
    const b = await this.box(label);
    return this.board.colorAt(b.x + 8, b.cy, 0);
  }

  /** The brightest pixel within `r` of (x, y), from 0 to 255, such as white text on a colour. */
  async brightest(x: number, y: number, r: number): Promise<number> {
    return this.page.evaluate(
      ([x, y, r]) => {
        const c = document.querySelector("canvas")!;
        const dpr = c.width / c.clientWidth;
        const d = c.getContext("2d")!.getImageData(Math.round((x - r) * dpr), Math.round((y - r) * dpr), Math.round(2 * r * dpr), Math.round(2 * r * dpr)).data;
        let best = 0;
        for (let i = 0; i < d.length; i += 4) best = Math.max(best, (d[i] + d[i + 1] + d[i + 2]) / 3);
        return best;
      },
      [x, y, r],
    );
  }

  /** The text of each node Mermaid drew, from an exported SVG. */
  async drawnTexts(): Promise<string[]> {
    return (await this.drawnRuns()).map((runs) => runs.map((r) => r.text).join("").replace(/\s+/g, " ").trim());
  }

  /** The text of each node as Mermaid drew it, in pieces with "bold", "italic" and "code". */
  async drawnRuns(): Promise<{ text: string; style: string }[][]> {
    await this.page.keyboard.press("Control+Shift+E");
    const dialog = this.page.getByRole("dialog", { name: "Export" });
    const [file] = await Promise.all([this.page.waitForEvent("download"), dialog.getByRole("button", { name: "Download SVG" }).click()]);
    const svg = await readFile((await file.path())!, "utf8");
    return this.page.evaluate((svg) => {
      const parsed = new DOMParser().parseFromString(svg.replace(/<style[\s\S]*?<\/style>/g, "").replace(/\sstyle="[^"]*"/g, ""), "image/svg+xml");
      return [...parsed.querySelectorAll("[data-ast]")].map((node) => {
        const runs: { text: string; style: string }[] = [];
        const texts = parsed.createTreeWalker(node, NodeFilter.SHOW_TEXT);
        while (texts.nextNode()) {
          const has = (name: string, value: string) => texts.currentNode.parentElement!.closest(`[${name}="${value}"]`) !== null;
          const style = [has("font-weight", "bold") && "bold", has("font-style", "italic") && "italic", has("font-family", "monospace") && "code"];
          runs.push({ text: texts.currentNode.textContent!, style: style.filter(Boolean).join(" ") });
        }
        return runs;
      });
    }, svg);
  }
}
