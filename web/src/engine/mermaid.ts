// Mermaid diagrams (mermaid-diagrams spec): the bundled Mermaid draws each source to SVG,
// loaded on first use, with the strictest security setting so that a source from a file or
// the clipboard cannot reach another host (ADR-6HK9Y204). The drawing is a cache; the source
// is the object.
import { FONT_FAMILY } from "./text";
import type { Box } from "./box";
import type { MermaidObject } from "./types";
import type { FlowModel } from "./flowchart";
import { INK, lookTheme, needsNodeColors, nodeColors, PAPER, withIcons, type Look } from "./diagramLooks";
import { isMindmap, mindmapColors, paletteVariables } from "./mindmapSettings";

/** The longest source malzeit takes, as long as Mermaid itself draws. */
export const MAX_SOURCE = 50_000;
/** The source of a newly inserted diagram. */
export const STARTER_SOURCE = "flowchart LR\n  A[Start] --> B[End]";

/** The look Plain, that of a diagram without one: black lines and text, white fills, the board's font. */
export const MERMAID_CONFIG = {
  theme: "base",
  fontFamily: FONT_FAMILY,
  securityLevel: "stricter",
  imageLabels: false,
  themeVariables: {
    fontFamily: FONT_FAMILY,
    background: PAPER,
    primaryColor: PAPER,
    secondaryColor: PAPER,
    tertiaryColor: PAPER,
    mainBkg: PAPER,
    primaryTextColor: INK,
    secondaryTextColor: INK,
    tertiaryTextColor: INK,
    textColor: INK,
    primaryBorderColor: INK,
    secondaryBorderColor: INK,
    tertiaryBorderColor: INK,
    lineColor: INK,
    // Charts colour their series from this list; greys from light to dark keep bars, lines
    // and slices apart without colours of their own (design, "The look").
    // Pie slices in light greys, so the legend tells them apart and the labels stay readable.
    ...Object.fromEntries(["#f1f3f5", "#868e96", "#ced4da", "#adb5bd", "#dee2e6", "#6c757d"].flatMap((c, i) => [[`pie${i + 1}`, c], [`pie${i + 7}`, c]])),
    plotColorArray: ["#adb5bd", INK, "#868e96", "#495057", "#dee2e6", "#343a40", "#ced4da", "#6c757d", "#e9ecef", "#212529"],
  },
} as const;

/** The corner of a rounded box in a mind map, clearly round beside a box; `base` has 5. */
const MINDMAP_RADIUS = 16;

/** The configuration `source` is drawn with in `look`. In Plain a mind map that asks for colours has
 * malzeit's own (mermaid-diagrams spec, "The look of mind maps"). */
export function configFor(source: string, look: Look = "plain"): object {
  if (look !== "plain") {
    const { theme, variables } = lookTheme(look, source);
    return { ...MERMAID_CONFIG, theme, themeVariables: { fontFamily: FONT_FAMILY, ...(look === "board" && isMindmap(source) && { radius: MINDMAP_RADIUS }), ...variables } };
  }
  if (!isMindmap(source)) return MERMAID_CONFIG;
  const colors = mindmapColors(source) === "none" ? {} : paletteVariables(source, INK);
  return { ...MERMAID_CONFIG, themeVariables: { ...MERMAID_CONFIG.themeVariables, radius: MINDMAP_RADIUS, ...colors } };
}

/** A drawn diagram: Mermaid's SVG with its size set, the size, and an image of it to draw on
 * a canvas (null where there is no browser, as in the unit tests). */
export interface Drawing {
  svg: string;
  width: number;
  height: number;
  image: CanvasImageSource | null;
}

export type DiagramState = { kind: "pending" } | { kind: "drawn"; drawing: Drawing } | { kind: "failed"; error: string };

/** The part of Mermaid malzeit uses. */
export interface MermaidApi {
  render(id: string | undefined, text: string, options?: { config?: object }): Promise<{ svg: string }>;
  parse(text: string): Promise<unknown>;
  /** What the parser of the diagram's type makes of `text`. */
  prepare(text: string, options?: { config?: object }): Promise<{ parse: unknown; config: { theme?: string } }>;
}

let loading: Promise<MermaidApi> | null = null;

/** Mermaid, loaded once; each diagram type loads its own chunk when it is first drawn. */
export function loadMermaid(): Promise<MermaidApi> {
  loading ??= import("mermaid").then(({ default: mermaid }) => {
    // Without a theme: what is set here stays under the configuration of every drawing, so that the
    // white and grey of Plain would show in the other looks.
    const { theme: _, themeVariables: __, ...settings } = MERMAID_CONFIG;
    mermaid.initialize(settings as never);
    return mermaid as unknown as MermaidApi;
  });
  return loading;
}

const ROOT = /<svg\b[^>]*>/;

/** The size Mermaid drew at: the root's viewBox, since its width is "100%". */
export function drawnSize(svg: string): { width: number; height: number } | null {
  const root = ROOT.exec(svg)?.[0];
  const box = root && /\sviewBox="([^"]*)"/.exec(root)?.[1].trim().split(/[\s,]+/).map(Number);
  if (!box || box.length !== 4 || !box.every(Number.isFinite) || box[2] <= 0 || box[3] <= 0) return null;
  return { width: box[2], height: box[3] };
}

/** `svg` with its root's attributes `attributes` set in place of width, height, x and y, and
 * without the max-width Mermaid puts into its style. */
export function withRootAttributes(svg: string, attributes: Record<string, number | string>): string {
  return svg.replace(ROOT, (root) => {
    let tag = root
      .replace(/\s(?:width|height|x|y|preserveAspectRatio)="[^"]*"/g, "")
      .replace(/max-width:\s*[^;"]*;?/, "");
    const extra = Object.entries(attributes)
      .map(([k, v]) => ` ${k}="${v}"`)
      .join("");
    tag = tag.replace(/^<svg\b/, `<svg${extra}`);
    return tag;
  });
}

/** The largest box with the proportions width : height that fits into `box`, centred. */
export function fitInto(box: Box, width: number, height: number): Box {
  const scale = Math.min(box.w / width, box.h / height);
  const w = width * scale;
  const h = height * scale;
  return { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
}

/** How far the corner of a drawing moves, in the drawing's units, when `after` takes the place
 * of `before`. */
export type DrawingShift = (before: Drawing, after: Drawing) => { x: number; y: number };

/** The diagram `o`, which shows the drawing `shown`, with `source` and its drawing `next` in its
 * place, at the scale it had. */
export function redrawn(o: MermaidObject, source: string, shown: Drawing, next: Drawing, shift: DrawingShift): MermaidObject {
  const old = fitInto(o, shown.width, shown.height);
  const scale = old.w / shown.width;
  const by = shift(shown, next);
  return { ...o, source, x: old.x + by.x * scale, y: old.y + by.y * scale, w: next.width * scale, h: next.height * scale };
}

/** Whether pasted text is worth asking Mermaid about: a single word, such as "timeline", is
 * a diagram keyword more often by chance than by intent. */
export function worthAsking(text: string): boolean {
  return /\S\s+\S/.test(text.trim());
}

async function imageOf(svg: string): Promise<CanvasImageSource | null> {
  // Not while the page closes with a source still being typed: Chromium takes a picture asked for then
  // as a request that outlives the page, which the Content Security Policy forbids.
  await new Promise((resolve) => setTimeout(resolve));
  const image = new Image();
  // A data URL rather than a blob URL: it stays valid and is never a request to anything.
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await image.decode();
  return image;
}

const keyOf = (source: string, look: Look) => `${look} ${source}`;

/** Draws sources with Mermaid, one at a time, and keeps what came out per source and look. */
export class Diagrams {
  private readonly states = new Map<string, DiagramState>();
  private readonly done = new Map<string, Promise<DiagramState>>();
  private queue: Promise<unknown> = Promise.resolve();

  /** `drawn` is called with the source and look after each render, drawn or failed. */
  constructor(
    private readonly drawn: (source: string, look: Look) => void,
    private readonly load: () => Promise<MermaidApi> = loadMermaid,
    private readonly image: (svg: string) => Promise<CanvasImageSource | null> = imageOf,
  ) {}

  /** The state of `source` in `look`; asks Mermaid to draw it the first time. */
  state(source: string, look: Look = "plain"): DiagramState {
    const key = keyOf(source, look);
    if (!this.states.has(key)) this.request(key, source, look);
    return this.states.get(key)!;
  }

  /** The state of `source` once it is drawn or failed. */
  whenDone(source: string, look: Look = "plain"): Promise<DiagramState> {
    const state = this.state(source, look);
    return this.done.get(keyOf(source, look)) ?? Promise.resolve(state);
  }

  /** Whether Mermaid reads `text` as a diagram (clipboard spec, "Paste text from other
   * programs"). */
  async isDiagram(text: string): Promise<boolean> {
    if (!worthAsking(text)) return false;
    try {
      await (await this.load()).parse(text);
      return true;
    } catch {
      return false;
    }
  }

  /** What Mermaid's parser reads in the flowchart `source`, and whether it asks for a theme of its own;
   * null when it cannot be read. */
  async flowchart(source: string): Promise<{ model: FlowModel; themed: boolean } | null> {
    try {
      const mermaid = await this.load();
      const [{ parse }, said] = await Promise.all([mermaid.prepare(source, { config: configFor(source) }), mermaid.parse(source)]);
      const { config = {} } = said as { config?: { theme?: unknown; themeVariables?: unknown } };
      return { model: (parse as { model: FlowModel }).model, themed: config.theme !== undefined || config.themeVariables !== undefined };
    } catch {
      return null;
    }
  }

  /** Drops what was kept for all but the sources in `keep`, each in its look. */
  keepOnly(keep: Iterable<{ source: string; look: Look }>): void {
    const keys = new Set([...keep].map((k) => keyOf(k.source, k.look)));
    for (const key of this.states.keys()) if (!keys.has(key) && !this.done.has(key)) this.states.delete(key);
  }

  private request(key: string, source: string, look: Look): void {
    this.states.set(key, { kind: "pending" });
    const result = (this.queue = this.queue.then(() => this.render(source, look))) as Promise<DiagramState>;
    this.done.set(
      key,
      result.then((state) => {
        this.states.set(key, state);
        this.done.delete(key);
        this.drawn(source, look);
        return state;
      }),
    );
  }

  private async render(source: string, look: Look): Promise<DiagramState> {
    try {
      const mermaid = await this.load();
      let config = configFor(source, look);
      if (needsNodeColors(source, look)) {
        const { parse } = await mermaid.prepare(source, { config });
        const { nodes } = (parse as { model: { nodes: { id: string }[] } }).model;
        config = { ...config, sankey: { nodeColors: nodeColors(nodes.map((n) => n.id)) } };
      }
      const { svg } = await mermaid.render(undefined, source, { config });
      const size = drawnSize(svg);
      if (!size) return { kind: "failed", error: "Mermaid drew this diagram without a size." };
      const sized = withRootAttributes(withIcons(svg, source, look), { width: size.width, height: size.height });
      return { kind: "drawn", drawing: { svg: sized, ...size, image: await this.image(sized) } };
    } catch (e) {
      return { kind: "failed", error: e instanceof Error ? e.message : String(e) };
    }
  }
}
