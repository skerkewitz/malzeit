// The pictures of images (images spec, design of add-images): each is named by the SHA-256 of
// its bytes and stored once, apart from the objects that show it. The hash comes from a bundled
// library because crypto.subtle exists only in a secure context, and malzeit also runs over
// plain HTTP at a network address.
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex } from "@noble/hashes/utils.js";

export type PictureType = "image/png" | "image/jpeg";

/** A picture as malzeit stores it: PNG or JPEG bytes, their name, and their size in pixels. */
export interface Picture {
  name: string;
  type: PictureType;
  bytes: Uint8Array;
  width: number;
  height: number;
}

/** How a picture is made small enough for the board (images spec, "Large pictures are scaled
 * down", "PNG or JPEG", "Pictures that are too large"). */
export interface PictureSettings {
  /** The most pixels a stored picture has. */
  maxPixels: number;
  /** The largest PNG kept as PNG, in bytes; a larger picture becomes a JPEG. */
  pngLimit: number;
  /** The quality of the JPEG, 0 to 1. */
  jpegQuality: number;
  /** The largest picture taken, in bytes, after scaling and encoding. */
  maxBytes: number;
}

export const DEFAULT_PICTURE_SETTINGS: PictureSettings = {
  maxPixels: 4_000_000,
  pngLimit: 1_048_576,
  jpegQuality: 0.85,
  maxBytes: 4_194_304,
};

/** The most pixels a stored picture may declare in its header (images spec, "Received
 * pictures with too many pixels"). malzeit stores none larger, and decoding a larger one can
 * crash the tab. */
export const MAX_PICTURE_PIXELS = 16_000_000;

/** The most pixels a pasted or dropped PNG or JPEG may declare in its header (images spec,
 * "Pasted pictures with too many pixels"). It is far above MAX_PICTURE_PIXELS because such a
 * picture is the person's own and is scaled down before it is stored, so a 48-megapixel photo
 * still works; a picture above it is refused before the browser decodes it. */
export const MAX_PASTED_PIXELS = 100_000_000;

/** Whether `bytes` are a PNG or JPEG that declares more than `limit` pixels; other bytes are
 * left to the browser to read or refuse. */
export function declaresMoreThan(bytes: Uint8Array, limit: number): boolean {
  const type = sniffType(bytes);
  const size = type && declaredSize(bytes, type);
  return !!size && size.width * size.height > limit;
}

/** The ranges of the tuning panel's picture sliders. */
export const PICTURE_LIMITS: Record<keyof PictureSettings, { min: number; max: number; step: number }> = {
  maxPixels: { min: 500_000, max: MAX_PICTURE_PIXELS, step: 250_000 },
  pngLimit: { min: 102_400, max: 4_194_304, step: 51_200 },
  jpegQuality: { min: 0.5, max: 1, step: 0.01 },
  maxBytes: { min: 1_048_576, max: 10_485_760, step: 524_288 },
};

const NAME = /^sha256-[0-9a-f]{64}$/;

export function isPictureName(value: unknown): value is string {
  return typeof value === "string" && NAME.test(value);
}

/** The name of `bytes`: "sha256-" and the hash in lower-case hex. */
export function pictureName(bytes: Uint8Array): string {
  return `sha256-${bytesToHex(sha256(bytes))}`;
}

/** Whether `bytes` start like a PNG or a JPEG, and which. */
export function sniffType(bytes: Uint8Array): PictureType | null {
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length >= 8 && png.every((b, i) => bytes[i] === b)) return "image/png";
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  return null;
}

/** Whether the Exif data in the segment `body` of a JPEG says that the camera was held on its side, so that a
 * browser shows the picture turned by 90 degrees. */
function onItsSide(body: DataView): boolean {
  const EXIF = 0x45786966;
  if (body.byteLength < 14 || body.getUint32(0) !== EXIF) return false;
  const tiff = new DataView(body.buffer, body.byteOffset + 6, body.byteLength - 6);
  const little = tiff.getUint16(0) === 0x4949;
  const entries = tiff.getUint32(4, little);
  if (entries + 2 > tiff.byteLength) return false;
  const count = tiff.getUint16(entries, little);
  for (let at = entries + 2, i = 0; i < count && at + 12 <= tiff.byteLength; at += 12, i++) {
    // The entry Orientation, a short from 1 to 8; from 5 on, width and height are swapped.
    if (tiff.getUint16(at, little) !== 0x0112 || tiff.getUint16(at + 2, little) !== 3) continue;
    const turn = tiff.getUint16(at + 8, little);
    return turn >= 5 && turn <= 8;
  }
  return false;
}

/** The size in pixels a PNG or JPEG declares in its header, as a browser shows it, or null when it
 * declares none. */
export function declaredSize(bytes: Uint8Array, type: PictureType): { width: number; height: number } | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (type === "image/png") {
    if (bytes.length < 24) return null;
    const width = view.getUint32(16);
    const height = view.getUint32(20);
    return width > 0 && height > 0 ? { width, height } : null;
  }
  // JPEG: walk the segments to the first start-of-frame marker.
  let at = 2;
  let turned = false;
  while (at + 4 <= bytes.length) {
    if (bytes[at] !== 0xff) return null;
    const marker = bytes[at + 1];
    if (marker === 0xff) {
      at++;
      continue;
    }
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      at += 2;
      continue;
    }
    const length = view.getUint16(at + 2);
    const frame = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (frame) {
      if (at + 9 > bytes.length) return null;
      const height = view.getUint16(at + 5);
      const width = view.getUint16(at + 7);
      if (!(width > 0 && height > 0)) return null;
      return turned ? { width: height, height: width } : { width, height };
    }
    if (marker === 0xe1 && length >= 2 && at + 2 + length <= bytes.length) turned ||= onItsSide(new DataView(bytes.buffer, bytes.byteOffset + at + 4, length - 2));
    at += 2 + length;
  }
  return null;
}

/** The picture of `bytes`, or null when they are not a PNG or JPEG with a size, or declare more
 * than MAX_PICTURE_PIXELS pixels. Every stored picture that is read, from a file, the clipboard,
 * the browser's storage or a room, comes through here before anything decodes it. */
export function pictureFrom(bytes: Uint8Array): Picture | null {
  const type = sniffType(bytes);
  const size = type && declaredSize(bytes, type);
  if (!type || !size || size.width * size.height > MAX_PICTURE_PIXELS) return null;
  return { name: pictureName(bytes), type, bytes, ...size };
}

/** The size of a picture of `width` × `height` pixels scaled down, keeping its proportions,
 * to at most `maxPixels` pixels; unchanged when it is no larger. */
export function budgetSize(width: number, height: number, maxPixels: number): { width: number; height: number } {
  if (width * height <= maxPixels) return { width, height };
  const scale = Math.sqrt(maxPixels / (width * height));
  return { width: Math.max(1, Math.floor(width * scale)), height: Math.max(1, Math.floor(height * scale)) };
}

/** Which format a picture is stored in, from the sizes of its PNG and its JPEG (images spec,
 * "PNG or JPEG"): the PNG when it is within the limit, when there is no JPEG, or when the JPEG
 * is not smaller. */
export function choosePng(pngBytes: number, jpegBytes: number | null, pngLimit: number): boolean {
  return pngBytes <= pngLimit || jpegBytes === null || jpegBytes >= pngBytes;
}

/** What encoding found, for the tuning panel: the sizes of the PNG and of the JPEG tried. */
export interface EncodeReport {
  original: { width: number; height: number };
  pngBytes: number;
  jpegBytes: number | null;
}

export type EncodeResult = ({ picture: Picture } | { error: "unreadable" | "too-large" | "too-many-pixels" }) & { report?: EncodeReport };

/** The share of the visible board a new image may take, wide and high (images spec, "Where and
 * how large an image appears"). */
export const NEW_IMAGE_SHARE = 0.8;

/** The size in board units of a new image of a picture whose original was `width` × `height`
 * pixels: one pixel per screen pixel at `zoom` with `dpr` screen pixels per page pixel, made
 * smaller to fit NEW_IMAGE_SHARE of a visible board of `visibleWidth` × `visibleHeight` page
 * pixels. */
export function newImageSize(
  width: number,
  height: number,
  dpr: number,
  zoom: number,
  visibleWidth: number,
  visibleHeight: number,
): { w: number; h: number } {
  const w = width / dpr / zoom;
  const h = height / dpr / zoom;
  const fit = Math.min(1, (NEW_IMAGE_SHARE * visibleWidth) / zoom / w, (NEW_IMAGE_SHARE * visibleHeight) / zoom / h);
  return { w: w * fit, h: h * fit };
}

function canvasBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/** Makes a picture from a pasted or dropped image (design, "Scaling and encoding in the
 * browser"): scaled down to the pixel budget, then a PNG, or a JPEG on white when the PNG is
 * over the limit and the JPEG is smaller. Every picture is encoded again, which also drops the
 * metadata of a photo, such as where it was taken. A PNG or JPEG that declares more than
 * MAX_PASTED_PIXELS pixels is refused before it is decoded. */
export async function encodePicture(blob: Blob, settings: PictureSettings = DEFAULT_PICTURE_SETTINGS): Promise<EncodeResult> {
  let bitmap: ImageBitmap;
  try {
    if (declaresMoreThan(new Uint8Array(await blob.arrayBuffer()), MAX_PASTED_PIXELS)) return { error: "too-many-pixels" };
    bitmap = await createImageBitmap(blob);
  } catch {
    return { error: "unreadable" };
  }
  const original = { width: bitmap.width, height: bitmap.height };
  if (!original.width || !original.height) return { error: "unreadable" };
  const { width, height } = budgetSize(original.width, original.height, settings.maxPixels);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const png = await canvasBlob(canvas, "image/png");
  if (!png) return { error: "unreadable" };
  const report: EncodeReport = { original, pngBytes: png.size, jpegBytes: null };
  let out = png;
  if (png.size > settings.pngLimit) {
    const flat = document.createElement("canvas");
    flat.width = width;
    flat.height = height;
    const flatCtx = flat.getContext("2d")!;
    flatCtx.fillStyle = "#ffffff";
    flatCtx.fillRect(0, 0, width, height);
    flatCtx.drawImage(canvas, 0, 0);
    const jpeg = await canvasBlob(flat, "image/jpeg", settings.jpegQuality);
    report.jpegBytes = jpeg?.size ?? null;
    if (jpeg && !choosePng(png.size, jpeg.size, settings.pngLimit)) out = jpeg;
  }
  if (out.size > settings.maxBytes) return { error: "too-large", report };
  const bytes = new Uint8Array(await out.arrayBuffer());
  const picture = pictureFrom(bytes);
  return picture ? { picture, report } : { error: "unreadable", report };
}

/** Text of `bytes` in base64, for files and the clipboard. */
export function toBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  return btoa(binary);
}

/** The bytes of base64 `text`, or null when it is not base64. */
export function fromBase64(text: string): Uint8Array | null {
  let binary: string;
  try {
    binary = atob(text);
  } catch {
    return null;
  }
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function dataUrl(picture: Picture): string {
  return `data:${picture.type};base64,${toBase64(picture.bytes)}`;
}

/** What drawing a picture finds: the decoded image, or none yet. */
export type PictureState = { kind: "missing" } | { kind: "pending" } | { kind: "ready"; image: CanvasImageSource } | { kind: "failed" };

/** Where missing pictures come from: the browser's storage, or the room's server. */
export type PictureSource = (name: string) => Promise<Picture | null>;

async function decodeImage(picture: Picture): Promise<CanvasImageSource | null> {
  if (typeof createImageBitmap !== "function") return null;
  return createImageBitmap(new Blob([picture.bytes as BlobPart], { type: picture.type }));
}

/** Every picture the page has seen during this visit, with its decoded image for drawing. It
 * is never trimmed during the visit, because undo can bring back a deleted image (design,
 * "Pictures in memory while the page is open"). */
export class Pictures {
  private readonly pictures = new Map<string, Picture>();
  private readonly states = new Map<string, PictureState>();
  private readonly waiting = new Map<string, Promise<void>>();
  private readonly addedListeners = new Set<(picture: Picture) => void>();
  private source: PictureSource | null = null;

  /** `changed` is called with a picture's name when its image is ready or cannot be had. */
  constructor(
    private readonly changed: (name: string) => void = () => {},
    private readonly decode: (picture: Picture) => Promise<CanvasImageSource | null> = decodeImage,
  ) {}

  /** Adds `picture`; returns whether it was new. */
  add(picture: Picture): boolean {
    if (this.pictures.has(picture.name)) return false;
    this.pictures.set(picture.name, picture);
    if (this.states.get(picture.name)?.kind === "missing") this.states.delete(picture.name);
    for (const listener of this.addedListeners) listener(picture);
    return true;
  }

  get(name: string): Picture | undefined {
    return this.pictures.get(name);
  }

  has(name: string): boolean {
    return this.pictures.has(name);
  }

  /** The pictures of `names` that are here. */
  pick(names: Iterable<string>): Picture[] {
    const out: Picture[] = [];
    for (const name of new Set(names)) {
      const picture = this.pictures.get(name);
      if (picture) out.push(picture);
    }
    return out;
  }

  /** Where to look for pictures that are not here; pictures not found before are looked for
   * again there. */
  setSource(source: PictureSource | null): void {
    this.source = source;
    for (const [name, state] of this.states) if (state.kind === "missing") this.states.delete(name);
  }

  /** Calls `listener` with every picture added from now on. Returns a function to stop. */
  onAdded(listener: (picture: Picture) => void): () => void {
    this.addedListeners.add(listener);
    return () => this.addedListeners.delete(listener);
  }

  /** What drawing `name` finds now; asks for its image, or for the picture, the first time. */
  state(name: string): PictureState {
    const state = this.states.get(name);
    if (state) return state;
    this.request(name);
    return this.states.get(name)!;
  }

  /** Resolves once `name` is drawn, missing or failed. */
  whenSettled(name: string): Promise<void> {
    this.state(name);
    return this.waiting.get(name) ?? Promise.resolve();
  }

  private request(name: string): void {
    const known = this.pictures.get(name);
    if (!known && !this.source) {
      this.states.set(name, { kind: "missing" });
      return;
    }
    this.states.set(name, { kind: "pending" });
    const source = this.source;
    const done = (async () => {
      let picture = known;
      if (!picture && source) {
        try {
          const found = await source(name);
          if (found && found.name === name) {
            picture = found;
            this.add(found);
          }
        } catch {
          picture = undefined;
        }
      }
      if (!picture) {
        this.states.set(name, { kind: "missing" });
        return;
      }
      try {
        const image = await this.decode(picture);
        this.states.set(name, image ? { kind: "ready", image } : { kind: "failed" });
      } catch {
        this.states.set(name, { kind: "failed" });
      }
    })();
    this.waiting.set(
      name,
      done.then(() => {
        this.waiting.delete(name);
        this.changed(name);
      }),
    );
  }
}
