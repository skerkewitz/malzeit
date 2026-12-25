// An image: the box its picture is drawn into (picture.ts holds the pictures), and how the picture
// sits in it: Fill, Fit or Crop (images spec, "How a picture sits in its box").
import { corners, type Box, type Transform } from "../box";
import { kindName } from "../kindNames";
import { isPictureName } from "../picture";
import { polySegs } from "../path";
import { shaded, SHADOW_LENGTH, shadowsOf } from "../shadow";
import type { ImageFit, ImageObject } from "../types";
import { boxed } from "./boxed";
import { boxIn, isRecord, keptIn, numbers, shadowIn } from "./checks";
import { turnable } from "./turnable";

/** The longest name and description of an image (images spec, "Name and description"). */
export const MAX_IMAGE_NAME = 200;
export const MAX_IMAGE_DESCRIPTION = 5000;

export const IMAGE_FITS: { value: ImageFit; name: string }[] = [
  { value: "fill", name: "Fill" },
  { value: "fit", name: "Fit" },
  { value: "crop", name: "Crop" },
];

export function fitOf(o: ImageObject): ImageFit {
  return o.fit ?? "fill";
}

/** Where the picture of `o`, `pw` by `ph` pixels, is drawn, in canvas units: covering the box
 * (Fill) or inside it (Fit), centred and with its proportions, or where it was put (Crop). What
 * lies outside the box is not seen. */
export function pictureBox(o: ImageObject, pw: number, ph: number): Box {
  if (o.fit === "crop" && o.crop) return { x: o.x + o.crop.x, y: o.y + o.crop.y, w: o.crop.w, h: o.crop.h };
  if (!(pw > 0 && ph > 0)) return { x: o.x, y: o.y, w: o.w, h: o.h };
  const scale = (o.fit === "fit" ? Math.min : Math.max)(o.w / pw, o.h / ph);
  const [w, h] = [pw * scale, ph * scale];
  return { x: o.x + (o.w - w) / 2, y: o.y + (o.h - h) / 2, w, h };
}

/** `o` with its picture at `picture`, a box in canvas units. */
export function croppedTo(o: ImageObject, picture: Box): ImageObject {
  return { ...o, fit: "crop", crop: { x: picture.x - o.x, y: picture.y - o.y, w: picture.w, h: picture.h } };
}

/** `o` with the box `box` and the picture where it was (images spec, Crop: the box is a window). */
export function windowed(o: ImageObject, box: Box): ImageObject {
  if (o.fit !== "crop" || !o.crop) return { ...o, ...box };
  return croppedTo({ ...o, ...box }, { x: o.x + o.crop.x, y: o.y + o.crop.y, w: o.crop.w, h: o.crop.h });
}

export const image = turnable<ImageObject>({
  ...boxed,
  check(raw) {
    const { id, picture, name, description, fit, crop } = raw;
    const box = boxIn(raw);
    const kept = keptIn(raw);
    const shadow = shadowIn(raw);
    if (!box || !kept || !shadow || !isPictureName(picture)) return null;
    if (name !== undefined && (typeof name !== "string" || name.length > MAX_IMAGE_NAME)) return null;
    if (description !== undefined && (typeof description !== "string" || description.length > MAX_IMAGE_DESCRIPTION)) return null;
    if (fit !== undefined && fit !== "fit" && fit !== "crop") return null;
    if (fit === "crop" && !(isRecord(crop) && numbers(crop, ["x", "y", "w", "h"]) && crop.w > 0 && crop.h > 0)) return null;
    return {
      id,
      type: "image",
      ...box,
      picture,
      ...(name !== undefined && { name }),
      ...(description !== undefined && { description }),
      ...(fit !== undefined && { fit }),
      ...(fit === "crop" && isRecord(crop) && numbers(crop, ["x", "y", "w", "h"]) && { crop: { x: crop.x, y: crop.y, w: crop.w, h: crop.h } }),
      ...kept,
      ...shadow,
    };
  },
  /** The box and the picture scale together; the picture keeps its proportions, at the middle of
   * where it would go. */
  transform(o: ImageObject, t: Transform): ImageObject {
    const next = boxed.transform(o, t);
    if (!o.crop) return next;
    const s = Math.sqrt(Math.abs(t.sx * t.sy));
    const [cx, cy] = [(o.crop.x + o.crop.w / 2) * t.sx, (o.crop.y + o.crop.h / 2) * t.sy];
    const [w, h] = [o.crop.w * s, o.crop.h * s];
    return { ...next, crop: { x: cx - w / 2, y: cy - h / 2, w, h } };
  },
  lengths: { shadow: SHADOW_LENGTH },
  /** Its box throws the shadow. What the picture lets through cannot be known, so no shadow is left below it. */
  draw(painter, o) {
    const { x, y, w, h } = o;
    if (!o.shadow) painter.image(o);
    else shaded(painter, { owner: o, segs: polySegs(corners(o), true), evenOdd: false, box: { x, y, w, h }, seeThrough: true }, shadowsOf(o.shadow, o), () => painter.image(o));
  },
  look: "own",
  keepsRatio: false,
  opens: false,
  name: () => kindName("image"),
  words: () => "",
  reads: ({ name = "", description = "" }) => [{ place: "name", text: name }, { place: "description", text: description }],
});
