// The Content Security Policy (server spec, "The browser keeps the page to its own origin";
// ADR-6HR8ZMTT): the policy is on, it stops what it should, and a session that uses every kind
// of object, a room, pictures and both exports breaks none of it. Every other test fails on a
// breach as well (fixtures.ts, room.ts); this one goes through the parts most likely to.
import { readFile } from "node:fs/promises";
import { test as plain } from "@playwright/test";
import { expect, toolbar, watchPolicy } from "./fixtures";
import { images, pastePicture, pictureInfo } from "./pictures";
import { test, type Person } from "./room";

const POLICY = "default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'none'";

async function violations(person: Person): Promise<string[]> {
  return person.page.evaluate(() => (window as unknown as { malzeitViolations: string[] }).malzeitViolations);
}

/** Presses M at (x, y), writes `source` into the editor, closes it and waits for the drawing. */
async function diagram(person: Person, x: number, y: number, source: string): Promise<void> {
  await person.page.mouse.move(x, y);
  await person.press("m");
  const editor = person.page.getByRole("dialog", { name: "Mermaid source" });
  await expect(editor).toBeVisible();
  await editor.getByRole("textbox", { name: "Mermaid source" }).fill(source);
  await expect.poll(async () => (await person.objects()).some((o) => o.source === source)).toBe(true);
  await person.press("Escape");
  await expect(editor).toBeHidden();
  await drawn(person, source);
}

/** Waits until the diagram with `source` is drawn on `person`'s page. */
async function drawn(person: Person, source: string): Promise<void> {
  await expect
    .poll(async () => {
      const found = (await person.objects()).find((o) => o.source === source);
      return found ? person.page.evaluate((id) => (window as unknown as { malzeit: { diagramState(id: string): string | null } }).malzeit.diagramState(id), found.id) : null;
    })
    .toBe("drawn");
}

/** Exports the board as `button` and returns the file's bytes. */
async function exported(person: Person, button: "Download PNG" | "Download SVG"): Promise<Buffer> {
  await person.press("Escape");
  await person.page.keyboard.press("Control+Shift+E");
  const dialog = person.page.getByRole("dialog", { name: "Export" });
  await expect(dialog).toBeVisible();
  const [file] = await Promise.all([person.page.waitForEvent("download"), dialog.getByRole("button", { name: button }).click()]);
  const bytes = await readFile((await file.path())!);
  await person.press("Escape");
  return bytes;
}

plain("Open the app: the page, a room link and an error carry the policy", async ({ request }) => {
  for (const path of ["/", "/r/0b7e8d4c-5f6a-4b3c-9d2e-1f0a9b8c7d6e", "/no-such-file.js"]) {
    const response = await request.get(path);
    expect(response.headers()["content-security-policy"], path).toBe(POLICY);
  }
});

plain("Content that tries to reach another host: the policy stops a request to another host, a script in the page and eval", async ({ page, baseURL }) => {
  // Chromium reports a blocked image as a request that fails for "csp"; none may get an answer.
  const foreign: string[] = [];
  page.on("requestfinished", (r) => {
    if (!r.url().startsWith(new URL(baseURL!).origin)) foreign.push(r.url());
  });
  page.on("requestfailed", (r) => {
    if (!r.url().startsWith(new URL(baseURL!).origin) && !/^(csp|net::ERR_BLOCKED_BY_CSP)$/.test(r.failure()?.errorText ?? "")) foreign.push(`${r.url()} ${r.failure()?.errorText}`);
  });
  await page.addInitScript(watchPolicy);
  await page.goto("/?test");
  await expect(toolbar(page)).toBeVisible();
  // Code that Playwright evaluates may use eval itself; a timer's callback is the page's own.
  const outcome = await page.evaluate(`(async () => {
    const fetched = await fetch("http://example.invalid/").then(() => "fetched", () => "refused");
    const script = document.createElement("script");
    script.textContent = "window.malzeitInline = true";
    document.body.append(script);
    const image = new Image();
    const loaded = new Promise((resolve) => { image.onload = () => resolve("loaded"); image.onerror = () => resolve("refused"); });
    image.src = "http://example.invalid/picture.png";
    const evaluated = await new Promise((resolve) => setTimeout(() => {
      try { resolve(new Function("return 'ran'")()); } catch { resolve("refused"); }
    }));
    return { fetched, inline: window.malzeitInline === true, image: await loaded, evaluated };
  })()`);
  expect(outcome).toEqual({ fetched: "refused", inline: false, image: "refused", evaluated: "refused" });
  const seen = await page.evaluate(() => (window as unknown as { malzeitViolations: string[] }).malzeitViolations.map((v) => v.split(" ")[2]));
  expect(seen).toEqual(expect.arrayContaining(["connect-src", "script-src-elem", "img-src", "script-src"]));
  expect(foreign).toEqual([]);
});

test("Work in a room: notes, diagrams, pictures and both exports break no rule of the policy", async ({ people }) => {
  const stefan = await people.open("Stefan");
  await stefan.press("n");
  await stefan.click(150, 150);
  await stefan.page.keyboard.type("Login service");
  await stefan.press("Escape");
  await stefan.press("r");
  await stefan.drag([[100, 600], [250, 700]]);
  await diagram(stefan, 450, 200, "flowchart LR\n  A[Start] --> B{Ok?} --> C[End]");
  await diagram(stefan, 800, 200, "sequenceDiagram\n  Alice->>Bob: Hello\n  Bob-->>Alice: Hi");
  await diagram(stefan, 450, 500, 'pie title Pets\n  "Dogs" : 3\n  "Cats" : 2');
  await diagram(stefan, 800, 500, "classDiagram\n  class Board {\n    +objects\n    +add()\n  }");
  await pastePicture(stefan, "screenshot", 400, 300, 1100, 350);
  const [image] = await images(stefan);
  const link = await stefan.share();
  const anna = await people.join("Anna", link);
  await expect.poll(async () => (await anna.objects()).length).toBe((await stefan.objects()).length);
  for (const o of await stefan.objects()) if (typeof o.source === "string") await drawn(anna, o.source);
  // Anna's page loaded the screenshot from the room.
  await expect.poll(() => pictureInfo(anna.page, image.picture)).not.toBeNull();
  for (const person of [stefan, anna]) {
    expect((await exported(person, "Download PNG")).subarray(1, 4).toString()).toBe("PNG");
    expect((await exported(person, "Download SVG")).toString("utf8")).toContain("<svg");
    expect(await violations(person)).toEqual([]);
  }
});
