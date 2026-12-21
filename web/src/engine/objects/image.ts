// An image: the box its picture is drawn into (picture.ts holds the pictures).
import { isPictureName } from "../picture";
import type { ImageObject } from "../types";
import { boxed } from "./boxed";
import { boxIn } from "./checks";
import type { ObjectDefinition } from "./definition";

/** The longest name and description of an image (images spec, "Name and description"). */
export const MAX_IMAGE_NAME = 200;
export const MAX_IMAGE_DESCRIPTION = 5000;

export const image: ObjectDefinition<ImageObject> = {
  ...boxed,
  check(raw) {
    const { id, picture, name, description } = raw;
    const box = boxIn(raw);
    if (!box || !isPictureName(picture)) return null;
    if (name !== undefined && (typeof name !== "string" || name.length > MAX_IMAGE_NAME)) return null;
    if (description !== undefined && (typeof description !== "string" || description.length > MAX_IMAGE_DESCRIPTION)) return null;
    return { id, type: "image", ...box, picture, ...(name !== undefined && { name }), ...(description !== undefined && { description }) };
  },
  draw: (painter, o) => painter.image(o),
  look: "own",
  keepsRatio: true,
  opens: false,
  words: () => "",
};
