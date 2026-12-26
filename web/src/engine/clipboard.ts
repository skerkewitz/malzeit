// What goes on the system clipboard and what comes back from it (clipboard spec, design of
// add-selection). The objects travel in the `data-malzeit` attribute of an HTML fragment,
// because the Windows clipboard history keeps HTML and drops formats of our own.
import { boardData, readBoard, type PictureLookup } from "./format";
import { withLinksTo } from "./boardLinks";
import { newId } from "./ids";
import { isObject } from "./grid";
import type { Measure } from "./text";
import { definitionOf } from "./objects";
import { isUnder } from "./order";
import type { Picture } from "./picture";
import { boundsOf, transform, translation } from "./transform";
import type { BoardObject } from "./types";

export interface ClipboardContent {
  /** The texts of the copied texts, notes and shapes and the sources of diagrams, one per line. */
  text: string;
  html: string;
}

/** The clipboard content of `objects`; the payload has the shape of a file, with the pictures
 * of the images (design of add-images, "File format 2"). */
export function toClipboard(objects: BoardObject[], pictureOf?: PictureLookup): ClipboardContent {
  const lines = objects.map((o) => definitionOf(o).words(o)).filter((words) => words !== "");
  const payload = encodeURIComponent(JSON.stringify(boardData(objects, pictureOf).data));
  const shown = lines.map(escapeHtml).join("<br>").replace(/\n/g, "<br>");
  return { text: lines.join("\n"), html: `<div data-malzeit="${payload}">${shown}</div>` };
}

/** The objects in a pasted HTML fragment and the pictures of its images, or null when it
 * holds none that pass the check. */
export function fromHtml(html: string): { objects: BoardObject[]; pictures: Picture[] } | null {
  const match = /data-malzeit="([^"]*)"/.exec(html);
  if (!match) return null;
  let data: unknown;
  try {
    data = JSON.parse(decodeURIComponent(match[1].replace(/&amp;/g, "&")));
  } catch {
    return null;
  }
  const content = readBoard(data);
  if ("error" in content) return null;
  const objects = content.objects.filter(isObject);
  return objects.length ? { objects, pictures: content.pictures } : null;
}

/**
 * Copies of `objects` to add to the board: new ids, also for their groups, bindings and frames
 * kept only between the copies, links between them leading to the copies, unlocked, on top, and moved so that the centre of their bounds is at
 * (cx, cy).
 */
export function copiesAt(objects: BoardObject[], cx: number, cy: number, measure: Measure): BoardObject[] {
  const ids = new Map(objects.map((o) => [o.id, newId()] as [string, string]));
  const groupIds = new Map<string, string>();
  const box = boundsOf(objects, measure);
  const t = box ? translation(cx - (box.x + box.w / 2), cy - (box.y + box.h / 2)) : translation(0, 0);
  return objects.map((o) => {
    const copy = { ...withLinksTo(transform(o, t), ids), id: ids.get(o.id)! };
    delete copy.locked;
    const frame = copy.frame && ids.get(copy.frame);
    // In the copy of its frame it stays behind the frames there; all others keep their order as a list.
    if (!(frame && isUnder(copy))) delete copy.order;
    if (frame) copy.frame = frame;
    else delete copy.frame;
    const groupId = (g: string) => groupIds.get(g) ?? groupIds.set(g, newId()).get(g)!;
    if (copy.groups) copy.groups = copy.groups.map(groupId);
    if (copy.groupOpacity) copy.groupOpacity = Object.fromEntries(Object.entries(copy.groupOpacity).map(([g, opacity]) => [groupId(g), opacity]));
    if (copy.type !== "connector") return copy;
    for (const which of ["start", "end"] as const) {
      const binding = copy[which];
      const id = binding && ids.get(binding.id);
      if (binding && id) copy[which] = { ...binding, id };
      else delete copy[which];
    }
    return copy;
  });
}

/** The gap between objects and their duplicates, in board units (clipboard spec, "Duplicate"). */
export const DUPLICATE_GAP = 40;

/** Copies of `objects` as `copiesAt` makes them, placed DUPLICATE_GAP to the right of the
 * objects' bounds, level with them (clipboard spec, "Duplicate"). */
export function duplicatesOf(objects: BoardObject[], measure: Measure): BoardObject[] {
  const box = boundsOf(objects, measure);
  if (!box) return [];
  return copiesAt(objects, box.x + box.w * 1.5 + DUPLICATE_GAP, box.y + box.h / 2, measure);
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
