// A picture of the board for a coding agent in the room (room-agent spec, "What a picture shows"; ADR-6HZYZN9P):
// the board as the room has it, not as this page shows it, drawn also while the page is hidden,
// where no animation frame comes.
import type { Box } from "./box";
import { drawArea, pictureArea, pictureScale, type Shown } from "./export";
import type { Measure } from "./text";
import { bounds } from "./transform";
import type { BoardObject, ImageObject, MermaidObject } from "./types";
import type { DiagramLook } from "./painter";
import type { PictureLook } from "./render";

/** The largest picture, in bytes of the PNG; the server takes no larger one. */
export const PICTURE_BYTES = 2 * 1024 * 1024;
/** How long the diagrams and images of a picture may take, in milliseconds. */
export const PICTURE_WAIT = 4000;

export interface BoardPicture {
  png: Uint8Array;
  /** The part of the board it shows. */
  area: Box;
  /** How many diagrams and images show as grey boxes. */
  missing: number;
}

export interface BoardPictureContext {
  measure: Measure;
  look: DiagramLook;
  picture: PictureLook;
  /** Resolves once the diagram or image `o` is drawn or cannot be. */
  settled(o: MermaidObject | ImageObject): Promise<unknown>;
  /** Resolves once the fonts are there or have taken too long. */
  fonts(): Promise<void>;
}

const meets = (a: Box, b: Box) => a.x <= b.x + b.w && a.x + a.w >= b.x && a.y <= b.y + b.h && a.y + a.h >= b.y;
const toPng = (canvas: HTMLCanvasElement) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));

/** A PNG of what `shown` says of `objects`, which are in drawing order; null when there is nothing to
 * show or the browser cannot draw it. */
export async function drawBoardPicture(objects: BoardObject[], shown: Shown, { measure, look, picture, settled, fonts }: BoardPictureContext): Promise<BoardPicture | null> {
  await fonts();
  const area = pictureArea(objects, shown, measure);
  if (!area) return null;
  const slow = objects.filter((o) => o.type === "mermaid" || o.type === "image").filter((o) => meets(bounds(o, measure), area));
  await Promise.race([Promise.all(slow.map(settled)), new Promise((resolve) => setTimeout(resolve, slow.length ? PICTURE_WAIT : 0))]);
  const missing = slow.filter((o) => (o.type === "mermaid" ? look(o).kind === "pending" : !picture(o))).length;
  for (let scale = pictureScale(area); ; scale *= 0.7) {
    const blob = await toPng(drawArea(objects, area, scale, measure, "white", look, picture, Math.min(1, scale)));
    if (!blob) return null;
    if (blob.size <= PICTURE_BYTES) return { png: new Uint8Array(await blob.arrayBuffer()), area, missing };
  }
}
