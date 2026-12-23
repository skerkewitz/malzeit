// Where the nodes are in a drawing of Mermaid's (ADR-6HX1JT4X), and what is at a point of it: each carries the id its parser
// gives it, `data-ast`, and the browser measures its shape.
import type { DrawnFlowchart } from "../engine";
import type { Point, Rect } from "./placement";

export interface DrawnNodes {
  /** The box of each node in the drawing's units, by its id. */
  boxes: Map<string, Rect>;
  /** The box of a mind map's root. */
  root: Rect | null;
}

/** The last drawings measured: the one shown, and the one to come. */
const measured = new Map<string, DrawnNodes>();
const KEPT = 4;

/** What `read` measures in `svg`, which is in the page for that long and not seen. */
function measuredIn<T>(svg: string, read: (ruler: HTMLElement) => T): T {
  // Without its styles, which the page's Content Security Policy forbids (ADR-6HR8ZMTT); the
  // shapes have their geometry in attributes.
  const plain = svg.replace(/<style[\s\S]*?<\/style>/g, "").replace(/\sstyle="[^"]*"/g, "");
  const ruler = document.createElement("div");
  ruler.setAttribute("aria-hidden", "true");
  Object.assign(ruler.style, { position: "absolute", width: "0", height: "0", overflow: "hidden", visibility: "hidden" });
  const parsed = new DOMParser().parseFromString(plain, "image/svg+xml");
  // Nothing is loaded or run for a measurement: a source can name pictures (ADR-6HK9Y204).
  for (const e of parsed.querySelectorAll("*")) {
    if (["script", "foreignObject", "style"].includes(e.localName)) e.remove();
    for (const name of e.getAttributeNames()) if (/^(on|(xlink:)?href$)/i.test(name)) e.removeAttribute(name);
  }
  ruler.append(document.importNode(parsed.documentElement, true));
  document.body.append(ruler);
  try {
    return read(ruler);
  } finally {
    ruler.remove();
  }
}

export function drawnNodes(svg: string): DrawnNodes {
  const known = measured.get(svg);
  if (known) return known;
  const result = measuredIn(svg, nodesIn);
  measured.set(svg, result);
  if (measured.size > KEPT) measured.delete(measured.keys().next().value!);
  return result;
}

function nodesIn(ruler: HTMLElement): DrawnNodes {
  const result: DrawnNodes = { boxes: new Map(), root: null };
  for (const node of ruler.querySelectorAll<SVGGraphicsElement>("[data-ast]")) {
    const { x, y, width: w, height: h } = (node.querySelector<SVGGraphicsElement>(".node-bkg") ?? node).getBBox();
    result.boxes.set(node.getAttribute("data-ast")!, { x, y, w, h });
    if (node.classList.contains("section-root")) result.root = { x, y, w, h };
  }
  return result;
}

/** The box around what `node` draws besides its text, or around the text when it is all there is;
 * null when there is nothing. */
function outlineOf(node: SVGGraphicsElement): Rect | null {
  const parts = [...node.children].filter((c): c is SVGGraphicsElement => c instanceof SVGGraphicsElement);
  const drawn = parts.filter((c) => c.tagName !== "text");
  const boxes = (drawn.length ? drawn : parts).map((c) => c.getBBox());
  if (!boxes.length) return null;
  const [x, y] = [Math.min(...boxes.map((b) => b.x)), Math.min(...boxes.map((b) => b.y))];
  const at = node.transform.baseVal.consolidate()?.matrix;
  return { x: x + (at?.e ?? 0), y: y + (at?.f ?? 0), w: Math.max(...boxes.map((b) => b.x + b.width)) - x, h: Math.max(...boxes.map((b) => b.y + b.height)) - y };
}

/** How far apart the points taken along an arrow are, in the drawing's units. */
const STEP = 1;
const MOST_POINTS = 3000;

/** Where the boxes, subgraphs and arrows of a drawn flowchart are (flowchart-conversion spec). */
export function drawnFlowchart(svg: string): DrawnFlowchart {
  return measuredIn(svg, (ruler) => {
    const root = ruler.querySelector("svg")!;
    const { x: left, y: top } = root.viewBox.baseVal;
    // Not those of a diagram inside a box, which has ids of its own.
    const parts = (group: string) => [...root.querySelectorAll<SVGGraphicsElement>(`.${group} [data-id]`)].filter((e) => e.ownerSVGElement === root);
    const boxes = new Map<string, Rect & { text: boolean }>();
    const subgraphs = new Map<string, Rect>();
    const arrows = new Map<string, number[]>();
    const place = (r: Rect): Rect => ({ ...r, x: r.x - left, y: r.y - top });
    for (const node of parts("nodes")) {
      const box = outlineOf(node);
      if (box) boxes.set(node.dataset.id!, { ...place(box), text: node.querySelector("text") !== null });
    }
    for (const cluster of parts("clusters")) {
      const box = outlineOf(cluster);
      if (box) subgraphs.set(cluster.dataset.id!, place(box));
    }
    for (const edge of parts("edgePaths")) {
      const path = edge.querySelector<SVGPathElement>("path:not(.marker)");
      const length = path?.getTotalLength() ?? 0;
      if (!path || !length) continue;
      const steps = Math.min(MOST_POINTS, Math.max(2, Math.ceil(length / STEP)));
      const points = Array.from({ length: steps + 1 }, (_, i) => path.getPointAtLength((length * i) / steps));
      arrows.set(edge.dataset.id!, points.flatMap((p) => [p.x - left, p.y - top]));
    }
    return { boxes, subgraphs, arrows };
  });
}

/** What of a drawing can be hit; the rest groups these or only describes how they look. */
const DRAWN = "path, rect, circle, ellipse, line, polyline, polygon, text";
const NOT_SHOWN = "defs, clipPath, marker, mask, pattern, symbol, [display=none]";

/** The part of a drawing at `p`, by the id Mermaid's parser gives it; null where none is drawn. The
 * topmost counts, and a line also within `reach` of it. All in the drawing's units, from its top left
 * corner. */
export function partAt(svg: string, p: Point, reach: number): string | null {
  return measuredIn(svg, (ruler) => {
    const root = ruler.querySelector("svg")!;
    const { x, y } = root.viewBox.baseVal;
    const onPage = root.getScreenCTM();
    if (!onPage) return null;
    const at = new DOMPoint(p.x + x, p.y + y).matrixTransform(onPage);
    for (const e of [...root.querySelectorAll<SVGGraphicsElement>(DRAWN)].reverse()) {
      if (e.closest(NOT_SHOWN)) continue;
      const own = e.getScreenCTM();
      if (!own || !isHit(e, at.matrixTransform(own.inverse()), reach)) continue;
      const part = partOf(e, root);
      if (part !== null) return part;
    }
    return null;
  });
}

function isHit(e: SVGGraphicsElement, at: DOMPoint, reach: number): boolean {
  if (!(e instanceof SVGGeometryElement)) {
    const { x, y, width, height } = e.getBBox();
    return at.x >= x && at.x <= x + width && at.y >= y && at.y <= y + height;
  }
  if (!(e instanceof SVGLineElement) && e.closest("[fill]")?.getAttribute("fill") !== "none") return e.isPointInFill(at);
  e.setAttribute("stroke-width", String(2 * reach));
  e.setAttribute("stroke-dasharray", "none");
  return e.isPointInStroke(at);
}

/** The id of the part `e` belongs to. A diagram inside a box has ids of its own, which the source does
 * not tell apart from those around it, so there it is the box. */
function partOf(e: Element, root: SVGSVGElement): string | null {
  let from: Element | null = e;
  for (let inner = e.closest("svg"); inner && inner !== root; inner = from?.closest("svg") ?? null) from = inner.parentElement;
  const known = from?.closest("[data-ast]");
  // The word on an arrow stands apart from it and has only the name both share.
  const name = known ? null : from?.closest("[data-id]")?.getAttribute("data-id");
  const part = known ?? (name ? root.querySelector(`[data-ast][data-id="${CSS.escape(name)}"]`) : null);
  return part?.getAttribute("data-ast") ?? null;
}
