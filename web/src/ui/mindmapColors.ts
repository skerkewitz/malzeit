// What the inspector's colours of a mind map do to its source (inspector spec, "Mind map colours
// are kept in the source"). Off takes the user's own colours out; they come back when the
// colours are chosen again during this page visit.
import { ownColors, setColors, setOwnColors, type MindmapColors } from "../engine";

const remembered = new Map<string, Record<string, string>>();

/** The source of the diagram `id` with its colours telling apart `colors`. */
export function switchColors(id: string, source: string, colors: MindmapColors): string {
  const inSource = ownColors(source);
  const own = Object.keys(inSource).length > 0 ? inSource : (remembered.get(id) ?? {});
  remembered.set(id, own);
  return setOwnColors(setColors(source, colors), colors === "none" ? {} : own);
}

/** Back to malzeit's colours, for good. */
export function resetColors(id: string, source: string): string {
  remembered.delete(id);
  return setOwnColors(source, {});
}

let pen: CanvasRenderingContext2D | null = null;

/** Any colour the browser knows, such as "teal", as "#rrggbb"; null for another text. */
export function hexOf(color: string): string | null {
  if (!CSS.supports("color", color)) return null;
  pen ??= document.createElement("canvas").getContext("2d");
  if (!pen) return null;
  pen.fillStyle = color;
  return /^#[0-9a-f]{6}$/.test(pen.fillStyle) ? pen.fillStyle : null;
}
