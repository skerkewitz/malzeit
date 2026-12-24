// The images of the board (images spec): their pictures, making images of picture files, how a
// picture sits in its box, and an image's name and description. picture.ts holds and encodes the
// pictures themselves; cropping is the Select tool's.
import type { Arrivals } from "./arrivals";
import type { Board, Op } from "./board";
import type { Box } from "./box";
import type { EditSession } from "./editSession";
import type { ImageInfo } from "./engine";
import { Groups } from "./groups";
import { newId } from "./ids";
import type { CanvasSize } from "./layers";
import { croppedTo, fitOf, MAX_IMAGE_DESCRIPTION, MAX_IMAGE_NAME, pictureBox } from "./objects/image";
import { DEFAULT_PICTURE_SETTINGS, encodePicture, MAX_PASTED_PIXELS, newImageSize, Pictures, type EncodeReport, type PictureSettings } from "./picture";
import type { PictureLook } from "./render";
import type { BoardObject, ImageFit, ImageObject, View } from "./types";

/** The gap between pictures dropped together, in board units. */
const PICTURE_GAP = 24;

export interface BoardImagesContext {
  readonly board: Board;
  /** The edit of an object's fields, open while an image's name or description is edited. */
  readonly edit: EditSession;
  /** The canvas, on which a new image must fit. */
  readonly size: Readonly<CanvasSize>;
  view(): View;
  /** Ends what is open for writing, before something new is made; false during a drag. */
  startNew(): boolean;
  /** Where on the board new things go: at the page point `at`, else under the pointer or in the
   * middle. */
  placeFor(at?: { clientX: number; clientY: number }): [number, number];
  /** Adds the images once their pictures are read. */
  readonly arrivals: Arrivals;
  /** Puts `after` on the board during the edit. */
  show(after: BoardObject): void;
  /** The image being cropped, or null. */
  croppingId(): string | null;
  sceneChanged(): void;
  stateChanged(): void;
}

export interface BoardImages {
  readonly pictures: Pictures;
  look: PictureLook;
  /** What the last picture pasted or dropped went through, for the tuning panel. */
  lastPicture(): EncodeReport | null;
  info(o: ImageObject): ImageInfo;
  /** See Engine.addPictures. */
  addFiles(files: Blob[], at?: { clientX: number; clientY: number }): Promise<void>;
  /** The change that gives the images `ids` that are not locked the mode `fit`; null for none. */
  refit(fit: ImageFit, ids: string[]): Op | null;
  /** See Engine.setImageFields. */
  setFields(fields: { name?: string; description?: string }): void;
  setSettings(settings: Partial<PictureSettings>): void;
  getSettings(): PictureSettings;
  onMessage(listener: (message: string) => void): () => void;
  say(message: string): void;
  destroy(): void;
}

export function createBoardImages(context: BoardImagesContext): BoardImages {
  const { board, edit, size } = context;
  const pictures = new Pictures(() => {
    context.sceneChanged();
    context.stateChanged();
  });
  let pictureSettings: PictureSettings = { ...DEFAULT_PICTURE_SETTINGS };
  let lastPicture: EncodeReport | null = null;
  const messageListeners = new Set<(message: string) => void>();

  const look: PictureLook = (o) => {
    const state = pictures.state(o.picture);
    return state.kind === "ready" ? state.image : null;
  };

  function say(message: string): void {
    for (const listener of messageListeners) listener(message);
  }

  function info(o: ImageObject): ImageInfo {
    const picture = pictures.get(o.picture);
    return {
      id: o.id,
      name: o.name ?? "",
      description: o.description ?? "",
      fit: fitOf(o),
      cropping: context.croppingId() === o.id,
      picture: picture ? { width: picture.width, height: picture.height, type: picture.type, bytes: picture.bytes.length } : null,
    };
  }

  async function addFiles(files: Blob[], at?: { clientX: number; clientY: number }): Promise<void> {
    if (files.length === 0 || !context.startNew()) return;
    await context.arrivals.add(imagesOf(files, context.placeFor(at)));
  }

  /** New images of `files` at a place, and a message about those that cannot be one. */
  async function imagesOf(files: Blob[], [cx, cy]: [number, number]): Promise<ImageObject[]> {
    const made: { name: string; w: number; h: number }[] = [];
    let unreadable = 0;
    let tooLarge = 0;
    let tooManyPixels = 0;
    for (const file of files) {
      const result = await encodePicture(file, pictureSettings);
      if (result.report) lastPicture = result.report;
      if ("error" in result) {
        if (result.error === "unreadable") unreadable++;
        else if (result.error === "too-many-pixels") tooManyPixels++;
        else tooLarge++;
        continue;
      }
      pictures.add(result.picture);
      const { original } = result.report!;
      made.push({ name: result.picture.name, ...newImageSize(original.width, original.height, size.dpr, context.view().zoom, size.width, size.height) });
    }
    context.stateChanged();
    if (unreadable) say(unreadable === 1 && files.length === 1 ? "The picture cannot be read." : "Some pictures cannot be read.");
    if (tooManyPixels) say(`The picture has more than ${MAX_PASTED_PIXELS / 1_000_000} million pixels, so it was not added.`);
    if (tooLarge) say(`The picture is larger than ${Math.floor(pictureSettings.maxBytes / 1048576)} MB, even made smaller, so it was not added.`);
    // One picture centred on the point; several in a row from it, centred on it vertically.
    let x = made.length === 1 ? cx - made[0].w / 2 : cx;
    return made.map((m) => {
      // A new image keeps its proportions (images spec, "New images keep their proportions").
      const image: ImageObject = { id: newId(), type: "image", x, y: cy - m.h / 2, w: m.w, h: m.h, picture: m.name, keepRatio: true };
      x += m.w + PICTURE_GAP;
      return image;
    });
  }

  /** Where the picture of `o` is seen now, for Crop to start from. */
  function seenPicture(o: ImageObject): Box {
    const picture = pictures.get(o.picture);
    return pictureBox(o, picture?.width ?? 0, picture?.height ?? 0);
  }

  function refit(fit: ImageFit, ids: string[]): Op | null {
    const wanted = new Set(ids);
    const groups = new Groups(board.objects);
    const items = board.objects.flatMap((o) => {
      if (o.type !== "image" || !wanted.has(o.id) || groups.locked(o.id) || fitOf(o) === fit) return [];
      const after: ImageObject = fit === "crop" ? croppedTo(o, seenPicture(o)) : { ...o };
      if (fit !== "crop") delete after.crop;
      if (fit === "fit") after.fit = "fit";
      else if (fit === "fill") delete after.fit;
      return [{ before: o, after }];
    });
    return items.length ? { kind: "update", items } : null;
  }

  function setFields(fields: { name?: string; description?: string }): void {
    const o = edit.object("image");
    if (!o) return;
    const next: ImageObject = { ...o };
    if (fields.name !== undefined) next.name = fields.name.slice(0, MAX_IMAGE_NAME);
    if (fields.description !== undefined) next.description = fields.description.slice(0, MAX_IMAGE_DESCRIPTION);
    if (next.name === o.name && next.description === o.description) return;
    context.show(next);
  }

  return {
    pictures,
    look,
    lastPicture: () => lastPicture,
    info,
    addFiles,
    refit,
    setFields,
    setSettings(next) {
      pictureSettings = { ...pictureSettings, ...next };
    },
    getSettings() {
      return { ...pictureSettings };
    },
    onMessage(listener) {
      messageListeners.add(listener);
      return () => messageListeners.delete(listener);
    },
    say,
    destroy() {
      messageListeners.clear();
    },
  };
}
