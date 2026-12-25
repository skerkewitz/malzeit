// How large boards behave: the size of each as saved, how long it takes to open, whether the
// browser keeps it, and how fast it pans and takes strokes, without the overview map, with it and with the hierarchy panel, and how long a letter typed into the search takes (ADR-6HPH4XF4). It runs only when asked for, because it
// takes minutes and its numbers depend on the machine:
//
//   MALZEIT_BENCHMARK=1 npx playwright test e2e/benchmark.spec.ts
//
// MALZEIT_BENCHMARK_BOARDS picks boards by name, such as "empty,9-dense,25-typical"; by default
// all run but "100-dense", which takes several minutes alone. The numbers go to the console,
// one line per board, and a table at the end. The window is one 4K screen, 3840 x 2160 pixels at
// 100%, as in the record. Panning redraws the whole window each frame, so the empty board shows
// what that costs on the machine before any object is drawn.
import { writeFileSync } from "node:fs";
import { serializeBoard } from "../src/engine/format";
import { board, type Density } from "./boards";
import { expect, test, type Board } from "./fixtures";
import { show } from "./hierarchies";

test.skip(!process.env.MALZEIT_BENCHMARK, "a benchmark; run it with MALZEIT_BENCHMARK=1");
test.use({ viewport: { width: 3840, height: 2160 }, deviceScaleFactor: 1 });
test.describe.configure({ mode: "serial" });

/** The boards, from an empty one, whose panning shows what drawing the window itself costs. */
const BOARDS: { screens: number; density: Density }[] = [{ screens: 0, density: "typical" as const }, ...[1, 9, 25, 100].flatMap((screens) => (["typical", "dense"] as const).map((density) => ({ screens, density })))];

const chosen = process.env.MALZEIT_BENCHMARK_BOARDS?.split(",").map((s) => s.trim());

/** Opens `text` as a file through the menu. Through a file on disk, because Playwright passes
 * no more than 50 MB from memory. */
async function open(page: Board, path: string, text: string): Promise<void> {
  writeFileSync(path, text);
  const [chooser] = await Promise.all([page.page.waitForEvent("filechooser"), page.frame().then(() => page.menu("Open"))]);
  await chooser.setFiles(path);
}

interface Frames {
  /** Frames a second, and the longest time between two of them, in ms. */
  fps: number;
  longest: number;
}

/** Counts the frames drawn in three seconds while the view is panned with the middle button, or while strokes of half a
 * second are drawn with the pen, with a pause between them in which the overview map is drawn again. The button goes down through Playwright, so the engine captures a real
 * pointer; the moves, and the ends of the strokes, are sent in the page, so that the round trip to Playwright
 * does not count. */
async function frames(board: Board, what: "pan" | "draw"): Promise<Frames> {
  const { page } = board;
  const button = what === "pan" ? "middle" : "left";
  await board.press("p");
  await page.mouse.move(1920, 1080);
  // Listening before the button goes down: a call still on its way to the page would miss it.
  await page.evaluate(() => document.addEventListener("pointerdown", (e) => ((window as unknown as { benchPointer: number }).benchPointer = e.pointerId), { once: true, capture: true }));
  await page.mouse.down({ button });
  const result = await page.evaluate(
    (what) =>
      new Promise<Frames>((resolve) => {
        const { benchPointer: pointerId } = window as unknown as { benchPointer: number };
        const live = [...document.querySelectorAll(".board canvas")].at(-1)!;
        let [frames, longest, last, down] = [0, 0, performance.now(), true];
        const started = last;
        const tick = (now: number) => {
          const t = (now - started) / 1000;
          if (frames) longest = Math.max(longest, now - last);
          last = now;
          if (t >= 3) {
            resolve({ fps: Math.round(frames / t), longest: Math.round(longest) });
            return;
          }
          frames++;
          const init = { pointerId, pointerType: "mouse", isPrimary: true, button: 0, buttons: what === "pan" ? 4 : 1, bubbles: true, cancelable: true, clientX: 1920 + Math.sin(t * 2) * 800, clientY: 1080 + Math.cos(t * 2) * 400 };
          const drawing = what === "pan" || t % 1 < 0.5;
          if (drawing !== down) live.dispatchEvent(new PointerEvent(drawing ? "pointerdown" : "pointerup", init));
          else live.dispatchEvent(new PointerEvent("pointermove", init));
          down = drawing;
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
    what,
  );
  await page.mouse.up({ button });
  await board.frame();
  return result;
}

/** The longest time, in ms, that a letter typed into the search keeps the page busy, and until what it changed is painted. */
interface Typing {
  letter: number;
  painted: number;
}

/** Types `text` into the search letter by letter and deletes it again, three times, in the page, as `frames` does. */
async function typing(board: Board, text: string): Promise<Typing> {
  await board.press("Control+f");
  await board.frame();
  const result = await board.page.evaluate(async (text) => {
    const field = document.querySelector<HTMLInputElement>('[role="search"] input')!;
    const longest = { letter: 0, painted: 0 };
    const steps = [...text].map((_, i) => text.slice(0, i + 1));
    for (const value of [...steps, ...[...steps].reverse(), ...steps, ...[...steps].reverse(), ...steps]) {
      const started = await new Promise<number>((r) => requestAnimationFrame(() => setTimeout(() => r(performance.now()))));
      field.value = value;
      field.dispatchEvent(new Event("input", { bubbles: true }));
      longest.letter = Math.max(longest.letter, performance.now() - started);
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
      longest.painted = Math.max(longest.painted, performance.now() - started);
    }
    return { letter: Math.round(longest.letter * 10) / 10, painted: Math.round(longest.painted) };
  }, text);
  await board.press("Escape");
  await board.press("Escape");
  return result;
}

interface Result {
  board: string;
  objects: number;
  points: number;
  savedMB: number;
  openSeconds: number;
  kept: boolean;
  keptMB: number;
  pan: Frames;
  draw: Frames;
  /** The same with the overview map open. */
  mapPan: Frames;
  mapDraw: Frames;
  /** The same with the hierarchy panel open, without the map. */
  treePan: Frames;
  treeDraw: Frames;
  find: Typing;
  heapMB: number | null;
}

const results: Result[] = [];

for (const { screens, density } of BOARDS) {
  const name = screens ? `${screens}-${density}` : "empty";
  const runs = chosen ? chosen.includes(name) : name !== "100-dense";
  test(screens ? `A board of ${screens} ${density} screens: its size, opening, keeping and panning` : "An empty board: panning it", { tag: "@internal" }, async ({ board: page }, info) => {
    test.skip(!runs, `${name} is not among MALZEIT_BENCHMARK_BOARDS`);
    test.setTimeout(15 * 60 * 1000);
    const objects = board(screens, density);
    const points = objects.reduce((sum, o) => sum + (o.type === "stroke" ? o.points.length / 2 : 0), 0);
    const text = serializeBoard(objects);

    const started = Date.now();
    await open(page, info.outputPath(`${name}.malzeit`), text);
    if (objects.length) await expect.poll(async () => page.page.evaluate(() => (window as unknown as { malzeit: { objects(): unknown[] } }).malzeit.objects().length), { timeout: 10 * 60 * 1000 }).toBe(objects.length);
    await page.frame();
    const openSeconds = (Date.now() - started) / 1000;

    // The browser writes the board a moment after a change; opening is one.
    await page.writesDone();
    const keptChars = await page.page.evaluate(() => localStorage.getItem("malzeit.board")?.length ?? 0);
    const refused = await page.page.getByText("This browser does not keep the board").isVisible();

    // Each without the overview map and then with it, back to back.
    await page.zoomDisplay().click();
    await page.frame();
    const [pan, draw] = [await frames(page, "pan"), await frames(page, "draw")];
    const find = await typing(page, "text 1");
    await page.press("w");
    await expect.poll(async () => (await page.overview())?.objects).toBeGreaterThanOrEqual(objects.length);
    const [mapPan, mapDraw] = [await frames(page, "pan"), await frames(page, "draw")];
    await page.press("w");
    await expect(page.overviewMap()).toHaveCount(0);
    await show(page.page);
    const [treePan, treeDraw] = [await frames(page, "pan"), await frames(page, "draw")];
    const heap = await page.page.evaluate(() => (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? null);

    const result: Result = {
      board: name,
      objects: objects.length,
      points,
      savedMB: Math.round((text.length / 1e6) * 100) / 100,
      openSeconds: Math.round(openSeconds * 10) / 10,
      kept: keptChars > 0 && !refused,
      keptMB: Math.round((keptChars / 1e6) * 100) / 100,
      pan,
      draw,
      mapPan,
      mapDraw,
      treePan,
      treeDraw,
      find,
      heapMB: heap === null ? null : Math.round(heap / 1e6),
    };
    results.push(result);
    console.log("benchmark:", JSON.stringify(result));
  });
}

test.afterAll(() => {
  if (!results.length) return;
  const rows = results.map((r) => `| ${r.board} | ${r.objects.toLocaleString("en")} | ${r.points.toLocaleString("en")} | ${r.savedMB} MB | ${r.openSeconds} s | ${r.kept ? `yes, ${r.keptMB} MB` : "no"} | ${[r.pan, r.mapPan, r.treePan, r.draw, r.mapDraw, r.treeDraw].map((f) => `${f.fps} (${f.longest} ms)`).join(" | ")} | ${r.find.letter} ms (${r.find.painted} ms) | ${r.heapMB ?? "?"} MB |`);
  console.log(["| Board | Objects | Pen points | Saved | Open | Kept | Pan, frames/s (longest frame) | Pan with the map | Pan with the hierarchy | Draw | Draw with the map | Draw with the hierarchy | A letter in the search (until painted) | Heap |", "|---|---|---|---|---|---|---|---|---|---|---|---|---|---|", ...rows].join("\n"));
});
