// Helpers for the image tests: pictures made in the page, pasted and dropped as the browser
// would deliver them.
import type { Page } from "@playwright/test";
import type { Board, BoardObject } from "./fixtures";

/** "screenshot": white with coloured boxes and lines of text, as a window looks, which PNG packs
 * small. "photo": smooth colour gradients with grain, which PNG packs badly and JPEG well. */
export type PictureKind = "screenshot" | "photo";

export interface PictureInfo {
  type: string;
  width: number;
  height: number;
  bytes: number;
}

export interface ImageObject extends BoardObject {
  x: number;
  y: number;
  w: number;
  h: number;
  picture: string;
  name?: string;
  description?: string;
}

/** Code run in the page: a PNG of `kind`, `width` × `height` pixels, as bytes. */
const MAKE = `async (kind, width, height) => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (kind === "photo") {
    const image = ctx.createImageData(width, height);
    let seed = 7;
    const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        const grain = (random() - 0.5) * 12;
        image.data[i] = 120 + 100 * Math.sin(x / 90) + grain;
        image.data[i + 1] = 110 + 90 * Math.cos(y / 70) + grain;
        image.data[i + 2] = 130 + 80 * Math.sin((x + y) / 120) + grain;
        image.data[i + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
  } else {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "#1971c2";
    ctx.fillRect(0, 0, width, 40);
    ctx.fillStyle = "#e9ecef";
    ctx.fillRect(0, 40, 160, height - 40);
    ctx.fillStyle = "#c92a2a";
    ctx.font = "14px monospace";
    for (let y = 70; y < height; y += 22) ctx.fillText("Error: connection refused at line " + y, 180, y);
  }
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  return blob;
}`;

type MakePicture = (kind: PictureKind, width?: number, height?: number) => Promise<Blob>;

/** Puts MAKE into the page as `malzeitMakePicture`. A string given to `page.evaluate` runs
 * outside the page's Content Security Policy, which refuses `eval` in the page's own code. */
async function installMaker(page: Page): Promise<void> {
  await page.evaluate(`globalThis.malzeitMakePicture ??= ${MAKE}`);
}

/** Pastes a picture of `kind` as a clipboard event with the picture as a file, the way a
 * screenshot tool's Ctrl+V arrives, with the pointer at (x, y). `html` goes along as the
 * clipboard's HTML, as a browser's "Copy image" puts it there. */
export async function pastePicture(board: Board, kind: PictureKind, width: number, height: number, x = 400, y = 400, html = ""): Promise<void> {
  await board.page.mouse.move(x, y);
  await installMaker(board.page);
  await board.page.evaluate(
    async ([kind, width, height, html]) => {
      const make = (globalThis as unknown as { malzeitMakePicture: MakePicture }).malzeitMakePicture;
      const blob = await make(kind, width, height);
      const data = new DataTransfer();
      if (html) data.setData("text/html", html);
      data.items.add(new File([blob], "image.png", { type: "image/png" }));
      document.body.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
    },
    [kind, width, height, html] as const,
  );
}

/** Drops picture files, of `kind`, with `content` as their text or with `bytes`, on the page at
 * (x, y). */
export async function dropPictures(
  board: Board,
  files: { name: string; type: string; kind?: PictureKind; width?: number; height?: number; content?: string; bytes?: number[] }[],
  x: number,
  y: number,
): Promise<void> {
  await installMaker(board.page);
  await board.page.evaluate(
    async ([files, x, y]) => {
      const make = (globalThis as unknown as { malzeitMakePicture: MakePicture }).malzeitMakePicture;
      const data = new DataTransfer();
      for (const f of files) {
        const blob = f.kind ? await make(f.kind, f.width, f.height) : new Blob([f.bytes ? new Uint8Array(f.bytes) : (f.content ?? "")]);
        data.items.add(new File([blob], f.name, { type: f.type }));
      }
      const target = document.elementFromPoint(x, y)!;
      for (const type of ["dragenter", "dragover", "drop"]) {
        target.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, dataTransfer: data }));
      }
    },
    [files, x, y] as const,
  );
}

/** The images on the board, once there are `count` of them. */
export async function images(board: Board, count = 1): Promise<ImageObject[]> {
  await board.page.waitForFunction(
    (count) => (window as unknown as { malzeit: { objects(): { type: string }[] } }).malzeit.objects().filter((o) => o.type === "image").length >= count,
    count,
  );
  await board.frame();
  return (await board.objects()).filter((o) => o.type === "image") as ImageObject[];
}

/** What the page stores for a picture. */
export async function pictureInfo(page: Page, name: string): Promise<PictureInfo | null> {
  return page.evaluate((name) => (window as unknown as { malzeit: { picture(name: string): PictureInfo | null } }).malzeit.picture(name), name);
}

/** Code run in the page: calls `f` with the picture store of IndexedDB, in a transaction. */
const WITH_STORE = `(mode, f) => new Promise((resolve, reject) => {
  const open = indexedDB.open("malzeit", 1);
  open.onupgradeneeded = () => open.result.createObjectStore("pictures");
  open.onsuccess = () => {
    const tx = open.result.transaction("pictures", mode);
    const out = f(tx.objectStore("pictures"));
    tx.oncomplete = () => { open.result.close(); resolve(out.result ?? null); };
    tx.onerror = () => reject(tx.error);
  };
  open.onerror = () => reject(open.error);
})`;

export type WithStore = (mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest | object) => Promise<unknown>;

/** Puts WITH_STORE into the page as `malzeitWithStore`, outside the page's Content Security
 * Policy, which refuses `eval` in the page's own code. */
export async function withStore(board: Board): Promise<void> {
  await board.page.evaluate(`globalThis.malzeitWithStore ??= ${WITH_STORE}`);
}

/** The names of the pictures the browser keeps. */
export async function stored(board: Board): Promise<string[]> {
  await withStore(board);
  return board.page.evaluate(
    async () => (await (globalThis as unknown as { malzeitWithStore: WithStore }).malzeitWithStore("readonly", (s) => s.getAllKeys())) as string[],
  );
}
