// Where the nodes are in a drawing of Mermaid's (ADR-6HX1JT4X): each carries the id its parser
// gives it, `data-ast`, and the browser measures its shape.
import type { Rect } from "./placement";

export interface DrawnNodes {
  /** The box of each node in the drawing's units, by its id. */
  boxes: Map<string, Rect>;
  /** The box of a mind map's root. */
  root: Rect | null;
}

/** The last drawings measured: the one shown, and the one to come. */
const measured = new Map<string, DrawnNodes>();
const KEPT = 4;

export function drawnNodes(svg: string): DrawnNodes {
  const known = measured.get(svg);
  if (known) return known;
  // Without its styles, which the page's Content Security Policy forbids (ADR-6HR8ZMTT); the
  // shapes have their geometry in attributes.
  const plain = svg.replace(/<style[\s\S]*?<\/style>/g, "").replace(/\sstyle="[^"]*"/g, "");
  const ruler = document.createElement("div");
  ruler.setAttribute("aria-hidden", "true");
  Object.assign(ruler.style, { position: "absolute", width: "0", height: "0", overflow: "hidden", visibility: "hidden" });
  ruler.append(document.importNode(new DOMParser().parseFromString(plain, "image/svg+xml").documentElement, true));
  document.body.append(ruler);
  const result: DrawnNodes = { boxes: new Map(), root: null };
  for (const node of ruler.querySelectorAll<SVGGraphicsElement>("[data-ast]")) {
    const { x, y, width: w, height: h } = (node.querySelector<SVGGraphicsElement>(".node-bkg") ?? node).getBBox();
    result.boxes.set(node.getAttribute("data-ast")!, { x, y, w, h });
    if (node.classList.contains("section-root")) result.root = { x, y, w, h };
  }
  ruler.remove();
  measured.set(svg, result);
  if (measured.size > KEPT) measured.delete(measured.keys().next().value!);
  return result;
}
