// Boards saved and kept by older malzeit versions open and are drawn as they were (board-files
// and board-storage). The fixtures are in tests/fixtures/, made by those versions' own apps.
import { expectedAbout, expectedGrid, expectedObjects, fixture, VERSIONS, type Kept } from "../tests/fixtures/old-versions";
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

/** Whether a pixel within 2 CSS pixels of (x, y) has `color`, also on the white of a frame. */
async function shows(board: Board, [x, y]: [number, number], color: string): Promise<boolean> {
  return board.page.evaluate(
    ([x, y, color]) => {
      const want = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
      for (const c of document.querySelectorAll("canvas")) {
        const dpr = c.width / c.clientWidth;
        const d = c.getContext("2d")!.getImageData(Math.round((x - 2) * dpr), Math.round((y - 2) * dpr), 4 * dpr, 4 * dpr).data;
        for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && want.every((v, k) => Math.abs(d[i + k] - v) < 30)) return true;
      }
      return false;
    },
    [x, y, color] as const,
  );
}

/** Checks that each object is drawn: ink, or its colour, at a point that only it covers on
 * the boards of the fixtures (make-fixtures.spec.ts lays them out apart). */
async function drawn(board: Board, objects: BoardObject[]): Promise<void> {
  for (const o of objects) {
    const n = o as BoardObject & Record<string, number>;
    // From format 20 it can lie at an angle about the middle of its box, which for a text follows from its lines.
    const angle = (Number(o.angle ?? 0) * Math.PI) / 180;
    const { w, h } = angle && o.type === "text" ? (await board.textSize(o.id))! : n;
    const [cx, cy] = [n.x + w / 2, n.y + h / 2];
    const at = async (x: number, y: number) =>
      angle ? onPage(board, cx + (x - cx) * Math.cos(angle) - (y - cy) * Math.sin(angle), cy + (x - cx) * Math.sin(angle) + (y - cy) * Math.cos(angle)) : onPage(board, x, y);
    // From format 20 an object and its groups can be see-through as a whole: then as much shows of its colour.
    const share = Object.values((o.groupOpacity ?? {}) as Record<string, number>).reduce((all, v) => all * v, Number(o.opacity ?? 1));
    if (share < 1 && (o.type === "note" || o.outline === "none")) {
      // Between the lines of the grid, which show through it.
      expect(Math.abs((await board.ink(...(await at(n.x + 30, n.y + n.h - 30)), 0)) - 255 * share), `opacity of ${o.id}`).toBeLessThan(3);
      continue;
    }
    switch (o.type) {
      case "stroke": {
        const points = o.points as number[];
        const i = 2 * Math.floor(points.length / 4);
        expect(await board.ink(...(await at(points[i], points[i + 1])), 2), `stroke ${o.id}`).toBeGreaterThan(100);
        // From format 20 it can be the highlighter's; the fixture's ends on the empty board, where it has its own colour.
        if (o.highlight) expect(await shows(board, await at(points.at(-2)!, points.at(-1)!), String(o.color)), `mark ${o.id}`).toBe(true);
        break;
      }
      case "connector": {
        // From format 19 an end can be drawn at its place inside an object.
        if ((o.end as { exact?: true } | undefined)?.exact) expect(await shows(board, await at(n.x2, n.y2), String(o.color)), `end of ${o.id}`).toBe(true);
        // From format 15: its texts, in its colour where they lie.
        for (const place of ["text", "startText", "endText"]) {
          if (!o[place]) continue;
          const { box } = (await board.connectorLabels(o.id)).find((l) => l.place === place)!;
          expect(await board.ink(...(await at(box.x + box.w / 2, box.y + box.h / 2)), box.w / 2), `${place} of ${o.id}`).toBeGreaterThan(100);
        }
        if (o.text) {
          expect(await shows(board, await at(n.x1 + (n.x2 - n.x1) / 4, n.y1 + (n.y2 - n.y1) / 4), String(o.color)), `${o.type} ${o.id}`).toBe(true);
          break;
        }
        // The first control point, or the middle of an elbow's first moved segment, from its start
        // to the next one (ADR-6J5CE00R).
        const [via] = (o.via ?? []) as { t: number; dx: number; dy: number }[];
        const [leg, next] = (o.legs ?? []) as { t: number; d: number }[];
        if (via || leg) {
          const px = via ? n.x1 + via.t * (n.x2 - n.x1) + via.dx : (n.x1 + n.x1 + next.t * (n.x2 - n.x1) + next.d) / 2;
          const py = via ? n.y1 + via.t * (n.y2 - n.y1) + via.dy : n.y1 + leg.t * (n.y2 - n.y1) + leg.d;
          expect(await shows(board, await at(px, py), String(o.color)), `${o.type} ${o.id}`).toBe(true);
          break;
        }
        // The middle of the line, which a curve's bend moves aside along the normal (ADR-6J5CE00R);
        // an elbow between free ends passes through the middle.
        const length = Math.hypot(n.x2 - n.x1, n.y2 - n.y1) || 1;
        const bend = o.route === "curve" ? Number(o.bend ?? 0) : 0;
        const x = (n.x1 + n.x2) / 2 - (bend * (n.y2 - n.y1)) / length;
        const y = (n.y1 + n.y2) / 2 + (bend * (n.x2 - n.x1)) / length;
        expect(await shows(board, await at(x, y), String(o.color)), `${o.type} ${o.id}`).toBe(true);
        break;
      }
      case "shape":
        // From format 19 a polygon, of which the first corner is where it says.
        if (o.shape === "polygon") {
          const [[fx, fy]] = o.corners as [number, number][];
          expect(await shows(board, await at(n.x + fx * n.w, n.y + fy * n.h), String(o.color)), `${o.shape} ${o.id}`).toBe(true);
          // From format 20 its last corner can be smooth: the outline there runs outside of where the straight side is.
          const [lx, ly] = (o.corners as [number, number][]).at(-1)!;
          const [mx, my] = [n.x + ((fx + lx) / 2) * n.w - 4, n.y + ((fy + ly) / 2) * n.h + 4];
          expect(await shows(board, await at(mx, my), String(o.color)), `the curve of ${o.id}`).toBe(!!o.smooth);
          break;
        }
        // From format 20 an arc, a line that is open at the bottom of its box.
        if (o.shape === "arc") {
          expect(await shows(board, await at(n.x, n.y + n.h / 2), String(o.color)), `${o.shape} ${o.id}`).toBe(true);
          expect(await shows(board, await at(n.x + n.w / 2, n.y + n.h), String(o.color)), `the gap of ${o.id}`).toBe(false);
          break;
        }
        // From format 20 it can have a shadow: here one that is seen below it.
        if (o.shadow) {
          const shade = await board.ink(...(await at(n.x + n.w / 2, n.y + n.h + 5)), 0);
          expect(shade > 10 && shade < 100, `shadow of ${o.id}: ${shade}`).toBe(true);
        }
        // From format 20 its fill can be a gradient: here from a light colour to a darker one.
        if (o.gradient) {
          const { from, to } = o.gradient as { from: [number, number]; to: [number, number] };
          const light = async (f: number) => {
            const [x, y] = await at(n.x + (from[0] + (to[0] - from[0]) * f) * n.w, n.y + (from[1] + (to[1] - from[1]) * f) * n.h);
            return parseInt((await board.colorAt(x, y, 0)).slice(1, 3), 16);
          };
          expect(await light(0.15), `gradient of ${o.id}`).toBeGreaterThan((await light(0.85)) + 25);
          break;
        }
        // From format 20 it can have no outline: then its fill begins at its edge, with nothing outside it.
        if (o.outline === "none") {
          expect(await shows(board, await at(n.x + 3, n.y + n.h / 2), String(o.fill)), `${o.shape} ${o.id}`).toBe(true);
          expect(await shows(board, await at(n.x, n.y + n.h / 2), String(o.color)), `outline of ${o.id}`).toBe(false);
          break;
        }
        // The left end of the middle line is on the outline of every other kind the fixtures have.
        expect(await shows(board, await at(n.x, n.y + n.h / 2), String(o.color)), `${o.shape} ${o.id}`).toBe(true);
        if (o.fill) {
          const [x, y] = await at(n.x + n.w / 4 + 4, n.y + n.h / 2);
          // From format 17 a fill can let the board through: then it is only as much ink as its opacity.
          const fill = String(o.fill);
          if (fill.length === 9) expect(Math.abs((await board.ink(x, y, 0)) - parseInt(fill.slice(7), 16)), `fill of ${o.id}`).toBeLessThan(8);
          else expect(await board.colorAt(x, y, 0), `fill of ${o.id}`).toBe(fill);
        }
        // From format 22 its text can be aligned right: here a short one, which leaves the middle empty.
        if (o.textAlign === "right") {
          expect(await board.ink(...(await at(n.x + n.w - 18, n.y + n.h / 2)), 8), `text of ${o.id}`).toBeGreaterThan(100);
          expect(await board.ink(...(await at(n.x + n.w / 2 - 10, n.y + n.h / 2)), 8), `middle of ${o.id}`).toBe(0);
          break;
        }
        if (o.text) expect(await board.ink(...(await at(n.x + n.w / 2, n.y + n.h / 2)), 12), `text of ${o.id}`).toBeGreaterThan(100);
        break;
      case "text":
        expect(await board.ink(...(await at(n.x + 10, n.y + 15)), 8), `text ${o.id}`).toBeGreaterThan(100);
        // From format 19 it can have a width: the text of the fixtures wraps, so there is a second line.
        if (o.w) expect(await board.ink(...(await at(n.x + 10, n.y + 45)), 8), `second line of ${o.id}`).toBeGreaterThan(100);
        // From format 20 it can be spaced: the last of the fixture's five letters is then where none would reach without that.
        if (o.letterSpacing) expect(await board.ink(...(await at(n.x + 105, n.y + 15)), 10), `last letter of ${o.id}`).toBeGreaterThan(100);
        break;
      case "note":
        expect(await board.colorAt(...(await at(n.x + 20, n.y + n.h - 20)), 0), `note ${o.id}`).toBe(o.color);
        break;
      case "mermaid":
        expect(await board.ink(...(await at(n.x + n.w / 2, n.y + n.h / 2)), Math.min(n.w, n.h) / 2), `diagram ${o.id}`).toBeGreaterThan(100);
        // From format 18 it can have a look: inside its last box, after the text, it is light blue in Board.
        if (o.look) expect(await board.colorAt(...(await at(n.x + n.w - 20, n.y + n.h / 2)), 0), `look of ${o.id}`).toBe("#d0ebff");
        break;
      case "image": {
        // The picture of the fixtures: green in its lower right part. A cropped image's picture
        // is where its crop puts it, from format 12; that point is inside the box on the fixtures.
        const crop = o.crop as { x: number; y: number; w: number; h: number } | undefined;
        const p = crop ? { x: n.x + crop.x, y: n.y + crop.y, w: crop.w, h: crop.h } : n;
        await expect.poll(async () => board.colorAt(...(await at(p.x + 0.75 * p.w, p.y + 0.75 * p.h)), 0), `image ${o.id}`).toBe("#2f9e44");
        break;
      }
      case "frame":
        // From format 21 it can have a fill, here with a gradient to a darker colour below, and an outline.
        if (o.fill) {
          expect(await shows(board, await at(n.x + 5, n.y + 5), String(o.fill)), `fill of ${o.id}`).toBe(true);
          expect(await shows(board, await at(n.x + 5, n.y + n.h - 5), String(o.fill)), `gradient of ${o.id}`).toBe(false);
          expect(await shows(board, await at(n.x, n.y + 15), String(o.color)), `outline of ${o.id}`).toBe(true);
          break;
        }
        // White a little inside its corner, off its grid, where only the frame is; its edge is grey.
        expect(await board.colorAt(...(await at(n.x + 5, n.y + 5)), 0), `frame ${o.id}`).toBe("#ffffff");
        expect(await board.ink(...(await at(n.x, n.y + 15)), 2), `edge of ${o.id}`).toBeGreaterThan(100);
        break;
      default:
        throw new Error(`no check for ${o.type}`);
    }
  }
}

// What an old version left in the browser takes the place of the board this browser kept.
const update = test.extend({ freshBrowser: true });

for (const version of VERSIONS) {
  test(`An old file: the board saved by malzeit ${version} opens and is drawn`, async ({ board }) => {
    await openFile(board, `${version}.malzeit`, fixture(`${version}.malzeit`));
    const objects = await board.objects();
    expect(objects).toEqual(expectedObjects(version));
    expect(await board.about()).toEqual(expectedAbout(version)[0] ?? { id: "about", type: "about" });
    await settled(board, objects);
    await drawn(board, objects);
    await expect(board.page.getByRole("button", { name: "Grid", exact: true })).toHaveAttribute("aria-pressed", String(expectedGrid(version).length > 0));
  });

  update(`After an update: the board kept in the browser by malzeit ${version} comes back and is drawn`, async ({ board, page }) => {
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
    expect(await board.about()).toEqual(expectedAbout(version)[0] ?? { id: "about", type: "about" });
    await settled(board, objects);
    await drawn(board, objects);
    await expect(board.page.getByRole("button", { name: "Grid", exact: true })).toHaveAttribute("aria-pressed", String(expectedGrid(version).length > 0));
  });
}

test("Old lines and arrows: a 0.2.0 line and arrow are connectors, the arrow still stuck, and both take heads, line styles and routes", async ({ board }) => {
  await openFile(board, "0.2.0.malzeit", fixture("0.2.0.malzeit"));
  const objects = await board.objects();
  const line = objects.find((o) => o.type === "connector" && o.color === "#e03131")!;
  const arrow = objects.find((o) => o.type === "connector" && o.color !== "#e03131")!;
  expect(line).not.toHaveProperty("startHead");
  expect(line).not.toHaveProperty("endHead");
  expect(arrow).toMatchObject({ endHead: "arrow", start: { fx: 0.5 }, end: { fx: 0.5 } });
  await board.press("v");
  for (const o of [line, arrow]) {
    const c = o as BoardObject & { x1: number; y1: number; x2: number; y2: number };
    // A point on each that nothing else covers: a quarter of the way along, outside the shapes.
    const [x, y] = await onPage(board, c.x1 + (c.x2 - c.x1) * (o === arrow ? 0.45 : 0.25), c.y1 + (c.y2 - c.y1) * 0.25);
    await board.page.keyboard.down("Shift");
    await board.click(x, y);
    await board.page.keyboard.up("Shift");
  }
  expect((await board.selection()).sort()).toEqual([line.id, arrow.id].sort());
  await (await board.style("Start: Bar")).click();
  await (await board.style("Dotted")).click();
  await (await board.style("Elbow")).click();
  for (const id of [line.id, arrow.id]) {
    expect((await board.objects()).find((o) => o.id === id)).toMatchObject({ type: "connector", startHead: "bar", dash: "dotted", route: "elbow" });
  }
});

test("An old curve: a curve of format 5 runs through the middle of its bend, shown and dragged as a control point", async ({ board }) => {
  await openFile(board, "develop-77.malzeit", fixture("develop-77.malzeit"));
  const curve = (await board.objects()).find((o) => o.type === "connector" && o.route === "curve")! as BoardObject & Record<string, number>;
  // From (870, 200) down to (870, 450), bent 50 to the left of the way: the point (820, 325).
  expect(curve).toMatchObject({ x1: 870, y1: 200, x2: 870, y2: 450, bend: 50 });
  const [x, y] = await onPage(board, 820, 325);
  expect(await board.colorAt(x, y)).toBe(curve.color);
  await board.press("v");
  await board.click(x, y);
  await board.frame();
  expect(await board.selectionPixels(x, y, 6)).toBeGreaterThan(5);
  const zoom = (await board.view()).zoom;
  await board.drag([[x, y], [x - 20 * zoom, y]]);
  const moved = (await board.objects()).find((o) => o.id === curve.id)!;
  expect(moved).not.toHaveProperty("bend");
  expect(moved).toMatchObject({ via: [{ t: 0.5, dx: expect.closeTo(-70, 0), dy: expect.closeTo(0, 0) }] });
});

test("An old rounded box: a 0.6.0 rounded box opens as a rectangle with the radius it was drawn with", async ({ board }) => {
  await openFile(board, "0.6.0.malzeit", fixture("0.6.0.malzeit"));
  const box = (await board.objects()).find((o) => o.type === "shape" && o.x === 300 && o.y === 430)!;
  expect(box).toMatchObject({ shape: "rect", w: 160, h: 100, radius: expect.closeTo(16.67, 2) });
  await board.press("v");
  await board.click(...(await onPage(board, 300, 480)));
  expect(await board.selection()).toEqual([box.id]);
  await expect(await board.style("Rounded box")).toHaveAttribute("aria-pressed", "true");
  // The corner of its box is left out, as before.
  await board.deselect();
  expect(await board.ink(...(await onPage(board, 301, 431)), 1)).toBe(0);
});

test("An old image takes any proportions: a 0.6.0 image opens without Keep proportions", async ({ board }) => {
  await openFile(board, "0.6.0.malzeit", fixture("0.6.0.malzeit"));
  const image = (await board.objects()).find((o) => o.type === "image")!;
  expect(image).not.toHaveProperty("keepRatio");
  await board.press("v");
  await board.click(...(await onPage(board, (image.x as number) + (image.w as number) / 2, (image.y as number) + (image.h as number) / 2)));
  expect(await board.selection()).toEqual([image.id]);
  await expect(await board.keepProportions()).toHaveAttribute("aria-pressed", "false");
});

test("An old note: a 0.6.0 note with marks shows them as typed, centred, and the inspector shows Plain", async ({ board }) => {
  // The note of the 0.6.0 file, given marks and taken out of its group with the text, so that a
  // click selects it alone.
  const file = JSON.parse(fixture("0.6.0.malzeit")) as { objects: BoardObject[] };
  const old = file.objects.find((o) => o.type === "note")!;
  old.text = "**API**";
  delete old.groups;
  await openFile(board, "0.6.0.malzeit", JSON.stringify(file));
  const opened = (await board.objects()).find((o) => o.id === old.id)!;
  expect(opened).toMatchObject({ text: "**API**" });
  expect(opened).not.toHaveProperty("markdown");
  const box = opened as unknown as { x: number; y: number; w: number; h: number };
  await board.press("v");
  await board.click(...(await onPage(board, box.x + 4, box.y + 4)));
  expect(await board.selection()).toEqual([old.id]);
  await expect(await board.style("Plain")).toHaveAttribute("aria-pressed", "true");
  // Centred, as before: the text crosses the note's middle.
  await board.press("Escape");
  expect(await board.darkPixels(...(await onPage(board, box.x + box.w / 2, box.y + box.h / 2)), 6)).toBeGreaterThan(3);
});

test("An old shape and an old text: in a 0.7.0 file with marks both show them as typed, and the inspector shows Plain", async ({ board }) => {
  // The diamond and the text of the 0.7.0 file, given marks; the text out of its group with the note.
  const file = JSON.parse(fixture("0.7.0.malzeit")) as { objects: BoardObject[] };
  const old = file.objects.filter((o) => o.text !== undefined && o.type !== "note");
  expect(old.map((o) => o.type)).toEqual(["text", "shape"]);
  for (const o of old) {
    o.text = "**API**";
    delete o.groups;
  }
  await openFile(board, "0.7.0.malzeit", JSON.stringify(file));
  for (const o of old) {
    const opened = (await board.objects()).find((n) => n.id === o.id)! as BoardObject & Record<string, number>;
    expect(opened).toEqual(o);
    expect(await board.page.evaluate((id) => (window as unknown as { malzeit: { formattedText(id: string): unknown } }).malzeit.formattedText(id), o.id)).toBeNull();
    await board.press("v");
    // The diamond is filled, and the text is hit in its box.
    await board.click(...(await onPage(board, opened.x + (o.type === "text" ? 10 : opened.w / 2), opened.y + (o.type === "text" ? 15 : opened.h / 2))));
    expect(await board.selection()).toEqual([o.id]);
    await expect(await board.style("Plain")).toHaveAttribute("aria-pressed", "true");
    await board.press("Escape");
  }
});
