import { describe, expect, it } from "vitest";
import {
  budgetSize,
  choosePng,
  declaredSize,
  DEFAULT_PICTURE_SETTINGS,
  fromBase64,
  isPictureName,
  pictureFrom,
  pictureName,
  Pictures,
  sniffType,
  toBase64,
  type Picture,
} from "../src/engine/picture";

/** A PNG header of `width` × `height`: the signature and an IHDR chunk, enough for the size. */
export function pngHeader(width: number, height: number, extra = 0): Uint8Array {
  const bytes = new Uint8Array(33 + extra);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  const view = new DataView(bytes.buffer);
  view.setUint32(16, width);
  view.setUint32(20, height);
  for (let i = 33; i < bytes.length; i++) bytes[i] = i % 251;
  return bytes;
}

/** A JPEG with an APP0 segment before its start-of-frame, for the size. */
function jpegHeader(width: number, height: number): Uint8Array {
  const app0 = [0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00];
  const sof = [0xff, 0xc0, 0x00, 0x11, 0x08, height >> 8, height & 255, width >> 8, width & 255, 0x03, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1];
  return new Uint8Array([0xff, 0xd8, ...app0, ...sof, 0xff, 0xd9]);
}

describe("picture names", () => {
  // The expected values are hashlib.sha256(...).hexdigest(), as the server checks them.
  it("are the SHA-256 of the bytes, as the server's hashlib makes it", () => {
    expect(pictureName(new TextEncoder().encode("abc"))).toBe("sha256-ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    expect(pictureName(new Uint8Array(0))).toBe("sha256-e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
    const big = new Uint8Array(256_000).map((_, i) => i % 256);
    expect(pictureName(big)).toBe("sha256-b57b64b198d5d59ce5a22a9b9f25e72a7d081476d432051aa923f3dbebb90934");
  });

  it("are recognised", () => {
    expect(isPictureName(pictureName(new Uint8Array([1])))).toBe(true);
    expect(isPictureName("sha256-ABC")).toBe(false);
    expect(isPictureName(42)).toBe(false);
  });
});

describe("picture bytes", () => {
  it("tell PNG from JPEG from anything else", () => {
    expect(sniffType(pngHeader(4, 3))).toBe("image/png");
    expect(sniffType(jpegHeader(4, 3))).toBe("image/jpeg");
    expect(sniffType(new TextEncoder().encode("GIF89a"))).toBeNull();
  });

  it("declare their size", () => {
    expect(declaredSize(pngHeader(1920, 1080), "image/png")).toEqual({ width: 1920, height: 1080 });
    expect(declaredSize(jpegHeader(2666, 1500), "image/jpeg")).toEqual({ width: 2666, height: 1500 });
    expect(declaredSize(new Uint8Array([0xff, 0xd8, 0xff, 0xd9]), "image/jpeg")).toBeNull();
  });

  it("make a picture with name, type and size", () => {
    const bytes = pngHeader(800, 600);
    expect(pictureFrom(bytes)).toEqual({ name: pictureName(bytes), type: "image/png", bytes, width: 800, height: 600 });
    expect(pictureFrom(new Uint8Array([1, 2, 3]))).toBeNull();
  });

  it("go through base64 and back", () => {
    const bytes = new Uint8Array(100_000).map((_, i) => (i * 7) % 256);
    expect(fromBase64(toBase64(bytes))).toEqual(bytes);
    expect(fromBase64("not base64!")).toBeNull();
  });
});

describe("the pixel budget (images spec, 'Large pictures are scaled down')", () => {
  const max = DEFAULT_PICTURE_SETTINGS.maxPixels;

  it("scales a 4K screenshot to about 2666 by 1500", () => {
    const { width, height } = budgetSize(3840, 2160, max);
    expect(width).toBeGreaterThanOrEqual(2665);
    expect(width).toBeLessThanOrEqual(2667);
    expect(height).toBeGreaterThanOrEqual(1499);
    expect(height).toBeLessThanOrEqual(1500);
    expect(width * height).toBeLessThanOrEqual(max);
  });

  it("leaves a full HD screenshot alone", () => {
    expect(budgetSize(1920, 1080, max)).toEqual({ width: 1920, height: 1080 });
  });

  it("keeps a tall screenshot's proportions", () => {
    const { width, height } = budgetSize(1200, 8000, max);
    expect(width * height).toBeLessThanOrEqual(max);
    expect(height / width).toBeCloseTo(8000 / 1200, 2);
  });
});

describe("PNG or JPEG (images spec)", () => {
  const limit = DEFAULT_PICTURE_SETTINGS.pngLimit;

  it("keeps a PNG within the limit", () => {
    expect(choosePng(300_000, null, limit)).toBe(true);
    expect(choosePng(limit, 10, limit)).toBe(true);
  });

  it("takes the JPEG of a larger picture when it is smaller", () => {
    expect(choosePng(5_000_000, 600_000, limit)).toBe(false);
  });

  it("keeps the PNG when the JPEG is not smaller", () => {
    expect(choosePng(2_000_000, 2_100_000, limit)).toBe(true);
  });
});

describe("the picture store", () => {
  const picture = (n: number): Picture => pictureFrom(pngHeader(10 + n, 10))!;

  it("keeps each picture once and says so", () => {
    const pictures = new Pictures();
    const added: string[] = [];
    pictures.onAdded((p) => added.push(p.name));
    expect(pictures.add(picture(1))).toBe(true);
    expect(pictures.add(picture(1))).toBe(false);
    expect(added).toEqual([picture(1).name]);
    expect(pictures.pick([picture(1).name, picture(1).name, picture(2).name])).toEqual([picture(1)]);
  });

  it("decodes a picture it has, once", async () => {
    let decoded = 0;
    const changed: string[] = [];
    const pictures = new Pictures(
      (name) => changed.push(name),
      async () => {
        decoded++;
        return {} as CanvasImageSource;
      },
    );
    const p = picture(1);
    pictures.add(p);
    expect(pictures.state(p.name).kind).toBe("pending");
    await pictures.whenSettled(p.name);
    expect(pictures.state(p.name).kind).toBe("ready");
    expect(decoded).toBe(1);
    expect(changed).toEqual([p.name]);
  });

  it("asks its source for a picture it lacks, and again after the source changes", async () => {
    const p = picture(3);
    const pictures = new Pictures(undefined, async () => ({}) as CanvasImageSource);
    expect(pictures.state(p.name).kind).toBe("missing");
    pictures.setSource(async (name) => (name === p.name ? p : null));
    await pictures.whenSettled(p.name);
    expect(pictures.state(p.name).kind).toBe("ready");
    expect(pictures.get(p.name)).toBe(p);
  });

  it("ignores a source that gives the wrong picture", async () => {
    const pictures = new Pictures(undefined, async () => ({}) as CanvasImageSource);
    pictures.setSource(async () => picture(4));
    const wanted = picture(5).name;
    await pictures.whenSettled(wanted);
    expect(pictures.state(wanted).kind).toBe("missing");
    expect(pictures.has(picture(4).name)).toBe(false);
  });
});
