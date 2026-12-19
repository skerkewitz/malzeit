// What goes on the system clipboard and what comes back from it (clipboard spec, design of
// add-selection). The objects travel in the `data-malzeit` attribute of an HTML fragment,
// because the Windows clipboard history keeps HTML and drops formats of our own.
import { checkedObject, FORMAT_VERSION, isRecord } from "./format";
import { newId } from "./ids";
import type { Measure } from "./text";
import { boundsOf, transform, translation } from "./transform";
import type { BoardObject } from "./types";

export interface ClipboardContent {
  /** The texts of the copied texts and notes and the sources of diagrams, one per line. */
  text: string;
  html: string;
}

export function toClipboard(objects: BoardObject[]): ClipboardContent {
  const lines = objects.flatMap((o) => ((o.type === "text" || o.type === "note") && o.text ? [o.text] : o.type === "mermaid" ? [o.source] : []));
  const payload = encodeURIComponent(JSON.stringify({ malzeit: FORMAT_VERSION, objects }));
  const shown = lines.map(escapeHtml).join("<br>").replace(/\n/g, "<br>");
  return { text: lines.join("\n"), html: `<div data-malzeit="${payload}">${shown}</div>` };
}

/** The objects in a pasted HTML fragment, or null when it holds none that pass the check. */
export function fromHtml(html: string): BoardObject[] | null {
  const match = /data-malzeit="([^"]*)"/.exec(html);
  if (!match) return null;
  let data: unknown;
  try {
    data = JSON.parse(decodeURIComponent(match[1].replace(/&amp;/g, "&")));
  } catch {
    return null;
  }
  if (!isRecord(data) || data.malzeit !== FORMAT_VERSION || !Array.isArray(data.objects)) return null;
  const objects: BoardObject[] = [];
  for (const raw of data.objects) {
    const o = checkedObject(raw);
    if (!o) return null;
    objects.push(o);
  }
  return objects.length ? objects : null;
}

/**
 * Copies of `objects` to add to the board: new ids, bindings kept only between the copies,
 * and moved so that the centre of their bounds is at (cx, cy).
 */
export function copiesAt(objects: BoardObject[], cx: number, cy: number, measure: Measure): BoardObject[] {
  const ids = new Map(objects.map((o) => [o.id, newId()] as [string, string]));
  const box = boundsOf(objects, measure);
  const t = box ? translation(cx - (box.x + box.w / 2), cy - (box.y + box.h / 2)) : translation(0, 0);
  return objects.map((o) => {
    const copy = { ...transform(o, t), id: ids.get(o.id)! };
    if (copy.type !== "line" && copy.type !== "arrow") return copy;
    for (const which of ["start", "end"] as const) {
      const binding = copy[which];
      const id = binding && ids.get(binding.id);
      if (binding && id) copy[which] = { ...binding, id };
      else delete copy[which];
    }
    return copy;
  });
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
