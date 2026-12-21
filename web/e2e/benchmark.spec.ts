// How large boards behave: the size of each as saved, how long it takes to open, whether the
// browser keeps it and how fast it pans (ADR-6HPH4XF4). It runs only when asked for, because it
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

interface Result {
  board: string;
  objects: number;
  points: number;
  savedMB: number;
  openSeconds: number;
  kept: boolean;
  keptMB: number;
  panFps: number;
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

    // Pan at 100% with the middle button for three seconds, counting the frames drawn. The
    // button goes down through Playwright, so the engine captures a real pointer; the moves are
    // sent in the page, one each frame, so that the round trip to Playwright does not count.
    await page.zoomDisplay().click();
    await page.frame();
    const mouse = page.page.mouse;
    await mouse.move(1920, 1080);
    // Listening before the button goes down: a call still on its way to the page would miss it.
    await page.page.evaluate(() => document.addEventListener("pointerdown", (e) => ((window as unknown as { benchPointer: number }).benchPointer = e.pointerId), { once: true, capture: true }));
    await mouse.down({ button: "middle" });
    const pointerId = await page.page.evaluate(() => (window as unknown as { benchPointer: number }).benchPointer);
    const panFps = await page.page.evaluate(
      (pointerId) =>
        new Promise<number>((resolve) => {
          const canvases = document.querySelectorAll("canvas");
          const live = canvases[canvases.length - 1]!;
          let frames = 0;
          const started = performance.now();
          const tick = (now: number) => {
            const t = (now - started) / 1000;
            if (t >= 3) {
              resolve(frames / t);
              return;
            }
            frames++;
            const init = { pointerId, pointerType: "mouse", isPrimary: true, buttons: 4, bubbles: true, clientX: 1920 + Math.sin(t * 2) * 800, clientY: 1080 + Math.cos(t * 2) * 400 };
            live.dispatchEvent(new PointerEvent("pointermove", init));
            requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }),
      pointerId,
    );
    await mouse.up({ button: "middle" });
    const heap = await page.page.evaluate(() => (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? null);

    const result: Result = {
      board: name,
      objects: objects.length,
      points,
      savedMB: Math.round((text.length / 1e6) * 100) / 100,
      openSeconds: Math.round(openSeconds * 10) / 10,
      kept: keptChars > 0 && !refused,
      keptMB: Math.round((keptChars / 1e6) * 100) / 100,
      panFps: Math.round(panFps),
      heapMB: heap === null ? null : Math.round(heap / 1e6),
    };
    results.push(result);
    console.log("benchmark:", JSON.stringify(result));
  });
}

test.afterAll(() => {
  if (!results.length) return;
  const rows = results.map((r) => `| ${r.board} | ${r.objects.toLocaleString("en")} | ${r.points.toLocaleString("en")} | ${r.savedMB} MB | ${r.openSeconds} s | ${r.kept ? `yes, ${r.keptMB} MB` : "no"} | ${r.panFps} | ${r.heapMB ?? "?"} MB |`);
  console.log(["| Board | Objects | Pen points | Saved | Open | Kept | Pan, frames/s | Heap |", "|---|---|---|---|---|---|---|---|", ...rows].join("\n"));
});
