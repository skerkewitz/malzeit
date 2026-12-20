// Eight people on a board of 2000 objects, drawing, moving and erasing at the same time
// (task 7.1 of add-collaboration). It runs only when asked for, because it takes a minute and
// measures a server of its own:
//
//   MALZEIT_LOAD=1 npx playwright test e2e/load.spec.ts
//
// MALZEIT_LOAD_SECONDS sets how long the eight work (default 60). The numbers go to the
// console: the lag of each change from the POST leaving its author's page to its arrival in
// every other page, the longest frame of each page, and the server's processor time (Linux).
import { spawn, execSync, type ChildProcess } from "node:child_process";
import { readFileSync } from "node:fs";
import { FORMAT_VERSION, storedObject } from "../src/engine/format";
import type { BoardObject } from "../src/engine/types";
import { expect, test, type Person } from "./room";

const PORT = 8766;
const SECONDS = Number(process.env.MALZEIT_LOAD_SECONDS ?? 60);
const PEOPLE = 8;
const OBJECTS = 2000;

test.skip(!process.env.MALZEIT_LOAD, "a load test; run it with MALZEIT_LOAD=1");
test.use({ baseURL: `http://127.0.0.1:${PORT}` });

let server: ChildProcess;

test.beforeAll(async () => {
  server = spawn("python3", ["../server/run.py", "--host", "127.0.0.1", "--port", String(PORT)], { stdio: "ignore" });
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(`http://127.0.0.1:${PORT}/`)).ok) return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error("the server did not start");
});

test.afterAll(() => {
  server?.kill();
});

/** The server's processor time so far, in seconds; null where /proc is missing. */
function serverSeconds(): number | null {
  try {
    const stat = readFileSync(`/proc/${server.pid}/stat`, "utf8");
    const fields = stat.slice(stat.lastIndexOf(")") + 2).split(" ");
    const ticks = Number(execSync("getconf CLK_TCK").toString());
    return (Number(fields[11]) + Number(fields[12])) / ticks;
  } catch {
    return null;
  }
}

/** A repeatable random number in [0, 1). */
function random(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/** A board of strokes, rectangles, ellipses and notes over the part a page shows. */
function board(): BoardObject[] {
  const r = random(7);
  const objects: BoardObject[] = [];
  for (let i = 0; i < OBJECTS; i++) {
    const x = 80 + r() * 1000;
    const y = 120 + r() * 560;
    const id = `load-${i}`;
    const kind = i % 4;
    if (kind === 0) {
      const points: number[] = [];
      for (let k = 0; k < 12; k++) points.push(Math.round(x + k * 4), Math.round(y + Math.sin(k) * 10));
      objects.push({ id, type: "stroke", points, color: "#1e1e1e", width: 2 });
    } else if (kind === 1 || kind === 2) {
      objects.push({ id, type: "shape", shape: kind === 1 ? "rect" : "ellipse", x, y, w: 20 + r() * 40, h: 20 + r() * 40, color: "#1971c2", width: 2 });
    } else {
      objects.push({ id, type: "note", x, y, w: 60, h: 60, text: `n${i}`, color: "#ffec99" });
    }
  }
  return objects;
}

interface Load {
  sent: Record<string, number>;
  got: Record<string, number>;
  worst: number;
}

/** Runs in every page before the app: notes when each change leaves and arrives, and the
 * longest gap between two frames. */
function measure(): void {
  const load = { sent: {} as Record<string, number>, got: {} as Record<string, number>, worst: 0 };
  Object.assign(window, { __load: load });
  const realFetch = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (url.includes("/messages") && typeof init?.body === "string") {
      const now = Date.now();
      try {
        for (const m of JSON.parse(init.body).messages) if (m.type === "change" && !(m.id in load.sent)) load.sent[m.id] = now;
      } catch {
        // not a batch of messages
      }
    }
    return realFetch(input, init);
  };
  const Real = window.EventSource;
  window.EventSource = class extends Real {
    constructor(url: string | URL, options?: EventSourceInit) {
      super(url, options);
      this.addEventListener("message", (e: MessageEvent<string>) => {
        try {
          const m = JSON.parse(e.data);
          if (m.type === "change" && !(m.id in load.got)) load.got[m.id] = Date.now();
        } catch {
          // not JSON
        }
      });
    }
  };
  let last = performance.now();
  const tick = (t: number) => {
    load.worst = Math.max(load.worst, t - last);
    last = t;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/** One person working at random until `until`: strokes, moves, erasing and pointing. */
async function work(person: Person, seed: number, until: number): Promise<number> {
  const r = random(seed);
  const mouse = person.page.mouse;
  const at = (): [number, number] => [100 + r() * 900, 130 + r() * 560];
  let actions = 0;
  while (Date.now() < until) {
    const pick = r();
    const [x, y] = at();
    if (pick < 0.45) {
      await person.press("p");
      await person.drag([[x, y], [x + 30 + r() * 60, y + r() * 40], [x + r() * 80, y + 40 + r() * 40]]);
    } else if (pick < 0.8) {
      await person.press("v");
      await person.drag([[x, y], [x + (r() - 0.5) * 200, y + (r() - 0.5) * 200]]);
    } else if (pick < 0.9) {
      await person.press("e");
      await person.drag([[x, y], [x + 20, y + 10]], { steps: 2 });
    } else {
      await mouse.move(x, y, { steps: 5 });
    }
    actions++;
    await person.page.waitForTimeout(100 + r() * 200);
  }
  return actions;
}

function percentile(values: number[], p: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))] ?? 0;
}

test("Eight people on a board of 2000 objects for a minute: the same board everywhere, nobody behind", { tag: "@internal" }, async ({ people }) => {
  test.setTimeout((SECONDS + 180) * 1000);
  const created = await fetch(`http://127.0.0.1:${PORT}/api/rooms`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    // As a browser sends it: strokes compact (ADR-6HRH9JCS).
    body: JSON.stringify({ objects: board().map(storedObject), version: FORMAT_VERSION }),
  });
  expect(created.ok).toBe(true);
  const { id } = (await created.json()) as { id: string };
  const link = `http://127.0.0.1:${PORT}/r/${id}`;
  const everyone: Person[] = [];
  for (let i = 0; i < PEOPLE; i++) everyone.push(await people.join(`P${i + 1}`, link, undefined, measure));
  await expect.poll(async () => (await everyone[0].room())?.people.length).toBe(PEOPLE);
  for (const person of everyone) expect((await person.objects()).length).toBe(OBJECTS);
  for (const person of everyone) await person.page.evaluate(() => ((window as unknown as { __load: Load }).__load.worst = 0));

  const cpuBefore = serverSeconds();
  const started = Date.now();
  const actions = await Promise.all(everyone.map((person, i) => work(person, 100 + i, started + SECONDS * 1000)));
  for (const person of everyone) await person.synced();
  const busy = (Date.now() - started) / 1000;
  const cpuAfter = serverSeconds();

  // The same objects, in the same order, with the same properties, on every board.
  const want = JSON.stringify(await everyone[0].objects());
  for (const person of everyone.slice(1)) await expect.poll(async () => JSON.stringify(await person.objects()), { timeout: 10000 }).toBe(want);

  const loads = await Promise.all(everyone.map((person) => person.page.evaluate(() => (window as unknown as { __load: Load }).__load)));
  const sentAt: Record<string, number> = {};
  for (const load of loads) Object.assign(sentAt, load.sent);
  const lags: number[] = [];
  for (const load of loads) {
    for (const [change, time] of Object.entries(load.got)) {
      if (change in load.sent || !(change in sentAt)) continue;
      lags.push(time - sentAt[change]);
    }
  }
  const changes = Object.keys(sentAt).length;
  const report = {
    people: PEOPLE,
    objectsAtStart: OBJECTS,
    objectsAtEnd: JSON.parse(want).length,
    seconds: Math.round(busy),
    actions: actions.reduce((a, b) => a + b, 0),
    changes,
    deliveries: lags.length,
    lagMedianMs: percentile(lags, 50),
    lag95Ms: percentile(lags, 95),
    lagMaxMs: Math.max(...lags),
    longestFrameMs: Math.round(Math.max(...loads.map((l) => l.worst))),
    serverCpuSeconds: cpuBefore === null || cpuAfter === null ? null : Math.round((cpuAfter - cpuBefore) * 10) / 10,
    serverCpuShare: cpuBefore === null || cpuAfter === null ? null : `${Math.round(((cpuAfter - cpuBefore) / busy) * 100)}%`,
  };
  console.log("load:", JSON.stringify(report, null, 2));
  expect(lags.length).toBeGreaterThan(0);
  expect(report.lagMaxMs, "no page falls behind by more than a second").toBeLessThan(1000);
});
