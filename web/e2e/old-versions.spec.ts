// Boards saved and kept by older malzeit versions open and are drawn as they were (board-files
// and board-storage). The fixtures are in tests/fixtures/, made by those versions' own apps.
import { expectedObjects, fixture, VERSIONS, type Kept } from "../tests/fixtures/old-versions";
import { Board, expect, test, type BoardObject } from "./fixtures";
import { openFile } from "./files";

/** Where board point (x, y) is on the page, in the view the page shows now. */
async function onPage(board: Board, x: number, y: number): Promise<[number, number]> {
  const view = await board.view();
  return [(x - view.x) * view.zoom, (y - view.y) * view.zoom];
}

/** Waits until each diagram is drawn and each image shows its picture. */
async function settled(board: Board, objects: BoardObject[]): Promise<void> {
  for (const o of objects) {
    if (o.type === "mermaid") {
      await expect.poll(() => board.page.evaluate((id) => (window as unknown as { malzeit: { diagramState(id: string): string | null } }).malzeit.diagramState(id), o.id)).toBe("drawn");
    }
  }
  await board.frame();
}

/** Checks that each object is drawn: ink, or its colour, at a point that only it covers on
 * the boards of the fixtures (make-fixtures.spec.ts lays them out apart). */
async function drawn(board: Board, objects: BoardObject[]): Promise<void> {
  for (const o of objects) {
    const n = o as BoardObject & Record<string, number>;
    const at = async (x: number, y: number) => onPage(board, x, y);
    switch (o.type) {
      case "stroke": {
        const points = o.points as number[];
        const i = 2 * Math.floor(points.length / 4);
        expect(await board.ink(...(await at(points[i], points[i + 1])), 2), `stroke ${o.id}`).toBeGreaterThan(100);
        break;
      }
      case "line":
      case "arrow":
        expect(await board.colorAt(...(await at((n.x1 + n.x2) / 2, (n.y1 + n.y2) / 2))), `${o.type} ${o.id}`).toBe(o.color);
        break;
      case "shape":
        // The left end of the middle line is on the outline of every kind the fixtures have.
        expect(await board.ink(...(await at(n.x, n.y + n.h / 2)), 2), `${o.shape} ${o.id}`).toBeGreaterThan(100);
        if (o.fill) expect(await board.colorAt(...(await at(n.x + n.w / 4 + 4, n.y + n.h / 2)), 0), `fill of ${o.id}`).toBe(o.fill);
        if (o.text) expect(await board.ink(...(await at(n.x + n.w / 2, n.y + n.h / 2)), 12), `text of ${o.id}`).toBeGreaterThan(100);
        break;
      case "text":
        expect(await board.ink(...(await at(n.x + 10, n.y + 15)), 8), `text ${o.id}`).toBeGreaterThan(100);
        break;
      case "note":
        expect(await board.colorAt(...(await at(n.x + 20, n.y + n.h - 20)), 0), `note ${o.id}`).toBe(o.color);
        break;
      case "mermaid":
        expect(await board.ink(...(await at(n.x + n.w / 2, n.y + n.h / 2)), Math.min(n.w, n.h) / 2), `diagram ${o.id}`).toBeGreaterThan(100);
        break;
      case "image":
        // The picture of the fixtures: green in its lower right part.
        await expect.poll(async () => board.colorAt(...(await at(n.x + 0.75 * n.w, n.y + 0.75 * n.h)), 0), `image ${o.id}`).toBe("#2f9e44");
        break;
      default:
        throw new Error(`no check for ${o.type}`);
    }
  }
}

for (const version of VERSIONS) {
  test(`An old file: the board saved by malzeit ${version} opens and is drawn`, async ({ board }) => {
    await openFile(board, `${version}.malzeit`, fixture(`${version}.malzeit`));
    const objects = await board.objects();
    expect(objects).toEqual(expectedObjects(version));
    await settled(board, objects);
    await drawn(board, objects);
  });

  test(`After an update: the board kept in the browser by malzeit ${version} comes back and is drawn`, async ({ board, page }) => {
    const kept: Kept = JSON.parse(fixture(`${version}.storage.json`));
    // Put back what that version left in the browser: localStorage, and the pictures in
    // IndexedDB as pictureStore.ts keeps them.
    await page.evaluate(async (kept) => {
      localStorage.clear();
      for (const [key, value] of Object.entries(kept.localStorage)) localStorage.setItem(key, value);
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const open = indexedDB.open("malzeit", 1);
        open.onupgradeneeded = () => open.result.createObjectStore("pictures");
        open.onsuccess = () => resolve(open.result);
        open.onerror = () => reject(open.error);
      });
      const tx = db.transaction("pictures", "readwrite");
      for (const [name, p] of Object.entries(kept.pictures)) {
        const bytes = Uint8Array.from(atob(p.data), (c) => c.charCodeAt(0));
        tx.objectStore("pictures").put({ type: p.type, width: p.width, height: p.height, data: new Blob([bytes], { type: p.type }), added: Date.now() }, name);
      }
      await new Promise((resolve, reject) => {
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    }, kept);
    await page.reload();
    await expect.poll(async () => (await board.objects()).length).toBeGreaterThan(0);
    const objects = await board.objects();
    expect(objects).toEqual(expectedObjects(version));
    await settled(board, objects);
    await drawn(board, objects);
  });
}
