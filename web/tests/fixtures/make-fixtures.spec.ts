// Makes the fixtures of one malzeit version with that version's own app (tests/fixtures/README.md).
// Copy this file into the `e2e/` folder of a checkout of the version, build it, and run
//   MALZEIT_FIXTURE_OUT=<folder> MALZEIT_FIXTURE_VERSION=<version> npx playwright test e2e/make-fixtures.spec.ts
// It draws one of each object the version has, saves the board with Ctrl+S, and writes
// <version>.malzeit, <version>.storage.json (what the browser kept) and <version>.objects.json
// (the objects the app held). It uses nothing but Playwright and the `?test` hook, so that it
// runs against old versions too; parts an old version lacks are skipped.
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";

const OUT = process.env.MALZEIT_FIXTURE_OUT;
const VERSION = process.env.MALZEIT_FIXTURE_VERSION;

interface Hook {
  objects(): { id: string; type: string }[];
  diagramState(id: string): string | null;
}

function objects(page: Page) {
  return page.evaluate(() => (window as unknown as { malzeit: Hook }).malzeit.objects());
}

async function frame(page: Page): Promise<void> {
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}

async function drag(page: Page, points: [number, number][]): Promise<void> {
  await page.mouse.move(...points[0]);
  await page.mouse.down();
  for (const p of points.slice(1)) await page.mouse.move(...p, { steps: 4 });
  await page.mouse.up();
  await frame(page);
}

async function write(page: Page, key: string, x: number, y: number, text: string): Promise<void> {
  await page.keyboard.press(key);
  await page.mouse.click(x, y);
  await page.keyboard.type(text);
  await page.keyboard.press("Escape");
  await frame(page);
}

/** Clicks the first button named `name`, if this version has one. */
async function press(page: Page, name: string): Promise<boolean> {
  const button = page.getByRole("button", { name, exact: true }).first();
  if (!(await button.isVisible())) return false;
  await button.click();
  return true;
}

/** Clicks `item` in the More menu of the selection's quick bar, if this version has it. */
async function more(page: Page, item: string): Promise<boolean> {
  await frame(page);
  const button = page.getByRole("button", { name: "More", exact: true }).first();
  if (!(await button.isVisible())) return false;
  await button.click();
  const entry = page.getByRole("menuitem", { name: item, exact: true });
  const there = await entry.isVisible();
  if (there) await entry.click();
  else await page.keyboard.press("Escape");
  await frame(page);
  return there;
}

/** Pastes a 48 × 32 PNG of three coloured bars at (x, y), as a screenshot tool's Ctrl+V. */
async function pasteTinyPicture(page: Page, x: number, y: number): Promise<void> {
  await page.mouse.move(x, y);
  await page.evaluate(async () => {
    const canvas = document.createElement("canvas");
    canvas.width = 48;
    canvas.height = 32;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#1971c2";
    ctx.fillRect(0, 0, 48, 10);
    ctx.fillStyle = "#e03131";
    ctx.fillRect(0, 10, 16, 22);
    ctx.fillStyle = "#2f9e44";
    ctx.fillRect(16, 10, 32, 22);
    const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), "image/png"));
    const data = new DataTransfer();
    data.items.add(new File([blob], "tiny.png", { type: "image/png" }));
    document.body.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
  });
  await page.waitForFunction(() => (window as unknown as { malzeit: Hook }).malzeit.objects().some((o) => o.type === "image"));
  await frame(page);
}

/** What the page keeps in localStorage and in the pictures' IndexedDB, with picture bytes as base64. */
function kept(page: Page) {
  return page.evaluate(async () => {
    const local: Record<string, string> = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)!;
      if (key === "malzeit.board") local[key] = localStorage.getItem(key)!;
    }
    const pictures: Record<string, { type: string; width: number; height: number; data: string }> = {};
    const names = (await indexedDB.databases()).map((d) => d.name);
    if (names.includes("malzeit")) {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const open = indexedDB.open("malzeit");
        open.onsuccess = () => resolve(open.result);
        open.onerror = () => reject(open.error);
      });
      if (db.objectStoreNames.contains("pictures")) {
        const store = db.transaction("pictures").objectStore("pictures");
        const keys = await new Promise<IDBValidKey[]>((r) => (store.getAllKeys().onsuccess = (e) => r((e.target as IDBRequest<IDBValidKey[]>).result)));
        for (const key of keys) {
          const value = await new Promise<{ type: string; width: number; height: number; data: Blob }>(
            (r) => (db.transaction("pictures").objectStore("pictures").get(key).onsuccess = (e) => r((e.target as IDBRequest).result)),
          );
          const bytes = new Uint8Array(await value.data.arrayBuffer());
          pictures[String(key)] = { type: value.type, width: value.width, height: value.height, data: btoa(String.fromCharCode(...bytes)) };
        }
      }
      db.close();
    }
    return { localStorage: local, pictures };
  });
}

test("make the fixtures of this version", async ({ page }) => {
  test.skip(!OUT || !VERSION, "set MALZEIT_FIXTURE_OUT and MALZEIT_FIXTURE_VERSION");
  await page.goto("/?test");
  await expect(page.getByRole("toolbar", { name: "Drawing tools" })).toBeVisible();
  await frame(page);

  // From 0.7.0 a new board has the grid on, which would move what is drawn; the step for format 9
  // switches it on again.
  const grid = page.getByRole("button", { name: "Grid", exact: true });
  if ((await grid.isVisible()) && (await grid.getAttribute("aria-pressed")) === "true") await grid.click();

  // A freehand stroke, too wavy to be taken for a shape.
  await page.keyboard.press("p");
  await drag(page, [[180, 180], [220, 230], [260, 180], [300, 230], [340, 180]]);
  // A red line, then back to black.
  await page.keyboard.press("l");
  await press(page, "Red");
  await drag(page, [[420, 190], [580, 230]]);
  await press(page, "Black");
  // A rectangle and an ellipse, and an arrow stuck to both.
  await page.keyboard.press("r");
  await drag(page, [[180, 300], [300, 380]]);
  await page.keyboard.press("o");
  await drag(page, [[420, 300], [540, 380]]);
  await page.keyboard.press("a");
  await drag(page, [[240, 340], [480, 340]]);
  // A text and a note.
  await write(page, "t", 180, 460, "Hello");
  await write(page, "n", 700, 480, "Note");
  // A Mermaid diagram with the starter source.
  await page.mouse.move(300, 640);
  await page.keyboard.press("m");
  await expect(page.getByRole("dialog", { name: "Mermaid source" })).toBeVisible();
  const all = await objects(page);
  const diagram = all[all.length - 1].id;
  await expect.poll(() => page.evaluate((id) => (window as unknown as { malzeit: Hook }).malzeit.diagramState(id), diagram)).toBe("drawn");
  await page.keyboard.press("Escape");
  await frame(page);
  // From 0.2.0: an image, with a name and a description typed into the inspector.
  if (await page.evaluate(() => "picture" in (window as unknown as { malzeit: object }).malzeit)) {
    await pasteTinyPicture(page, 720, 220);
    const inspector = page.getByRole("complementary", { name: "Inspector" });
    await inspector.getByRole("textbox", { name: "Name" }).fill("Bars");
    await inspector.getByRole("textbox", { name: "Description" }).fill("Three coloured bars");
    await page.mouse.click(860, 120);
    await frame(page);
  }
  // From 0.3.0: a filled diamond with text.
  const chooser = page.getByRole("button", { name: "Choose the shape" });
  if (await chooser.isVisible()) {
    await page.keyboard.press("r");
    await chooser.click();
    // A menu up to 0.3.0, a row of buttons after it.
    await page.getByRole("menuitemradio", { name: "Diamond", exact: true }).or(page.getByRole("button", { name: "Diamond", exact: true })).first().click();
    await press(page, "Light blue");
    await drag(page, [[620, 600], [780, 700]]);
    await page.keyboard.press("v");
    await page.mouse.dblclick(700, 650);
    await page.keyboard.type("Yes?");
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await frame(page);
  }

  // From 0.3.0, for format 13: a rounded box of 160 by 100 without fill, which format 13 reads as
  // a rectangle with the radius it was drawn with.
  if (await chooser.isVisible()) {
    await page.keyboard.press("r");
    await chooser.click();
    await page.getByRole("menuitemradio", { name: "Rounded box", exact: true }).or(page.getByRole("button", { name: "Rounded box", exact: true })).first().click();
    await press(page, "No fill");
    await drag(page, [[300, 430], [460, 530]]);
    await page.keyboard.press("Escape");
    await frame(page);
  }

  // From format 5: connectors with heads and routes, a blue elbow with a filled diamond and an
  // outlined triangle, and a curve with a filled circle and a bar.
  if (await page.getByRole("button", { name: "Choose the connector" }).isVisible()) {
    await page.keyboard.press("a");
    await press(page, "Elbow");
    await press(page, "Start: Diamond");
    await press(page, "End: Hollow triangle");
    await press(page, "Blue");
    await drag(page, [[180, 110], [560, 160]]);
    await press(page, "Black");
    await press(page, "Curved");
    await press(page, "Start: Circle");
    await press(page, "End: Bar");
    await drag(page, [[870, 200], [870, 450]]);
    // From format 6: a straight line with a control point.
    await press(page, "Straight");
    await press(page, "Start: No head");
    await press(page, "End: No head");
    await drag(page, [[880, 520], [880, 720]]);
    await page.keyboard.press("v");
    await page.mouse.click(880, 570);
    await drag(page, [[880, 620], [840, 620]]);
    // From format 7: an elbow whose first segment was moved up; before, the whole elbow moves.
    await page.keyboard.press("Escape");
    await page.keyboard.press("a");
    await press(page, "Elbow");
    await drag(page, [[610, 130], [850, 170]]);
    await page.keyboard.press("v");
    await page.mouse.click(640, 130);
    await drag(page, [[670, 130], [670, 100]]);
    await page.keyboard.press("Escape");
  }

  // From format 8: the text and the note as a group, the diagram locked, and the red line, the
  // second object drawn, brought to the front.
  await page.keyboard.press("v");
  await page.keyboard.press("Escape");
  await page.mouse.click(500, 210);
  if (await more(page, "Bring to front")) {
    await page.keyboard.press("Escape");
    await page.mouse.click(300, 640);
    await more(page, "Lock");
    await page.keyboard.press("Escape");
    await page.mouse.click(190, 475);
    await page.keyboard.down("Shift");
    await page.mouse.click(620, 560);
    await page.keyboard.up("Shift");
    await more(page, "Group");
  }
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await frame(page);

  // From format 9: the board's grid, with large squares.
  if (await press(page, "Grid size")) await page.getByRole("menuitemradio", { name: "Large", exact: true }).click();
  await frame(page);

  // From format 10: a named frame with a grid of its own around the rectangle and the ellipse.
  if (await page.getByRole("button", { name: "Frame", exact: true }).isVisible()) {
    await page.keyboard.press("f");
    await drag(page, [[160, 280], [560, 400]]);
    // A menu of grid sizes in format 10; from format 11 the grids are set elsewhere.
    if (await press(page, "Frame grid")) {
      const small = page.getByRole("menuitemradio", { name: "Small", exact: true });
      if (await small.isVisible()) await small.click();
      else await page.keyboard.press("Escape");
    }
    const name = page.getByRole("complementary", { name: "Inspector" }).getByRole("textbox", { name: "Name" });
    await name.fill("Shapes");
    await name.press("Enter");
    await page.mouse.click(860, 120);
    await frame(page);
  }

  // From format 12: the image in Crop, its picture moved a quarter of its width to the left.
  const inspector = page.getByRole("complementary", { name: "Inspector" });
  const image = (await objects(page)).find((o) => o.type === "image") as { x: number; y: number; w: number; h: number } | undefined;
  if (image) {
    await page.mouse.click(720, 220);
    const crop = inspector.getByRole("group", { name: "Mode" }).getByRole("button", { name: "Crop", exact: true });
    if (await crop.isVisible()) {
      await crop.click();
      // The image was pasted with its middle at (720, 220).
      await drag(page, [[720, 220], [720 - image.w / 4, 220]]);
      await page.keyboard.press("Enter");
    }
    await page.keyboard.press("Escape");
    await frame(page);
  }

  // From format 14: a rectangle with a bold word whose text is aligned left, and a text with a
  // heading, both read as Markdown.
  await page.keyboard.press("r");
  if (await inspector.getByRole("button", { name: "Markdown", exact: true }).isVisible()) {
    await page.getByRole("button", { name: "Rectangle", exact: true }).first().click();
    await drag(page, [[640, 715], [830, 785]]);
    await page.keyboard.press("v");
    await page.mouse.dblclick(735, 750);
    await page.keyboard.type("**Plan** the next day");
    await page.keyboard.press("Escape");
    await page.mouse.click(640, 750);
    await press(page, "Text left");
    await page.keyboard.press("Escape");
    await write(page, "t", 540, 720, "# Hi");
  }
  // From format 15: a green arrow with a text at each end and a bold one on its line, in medium
  // text, slid towards its end. On the corners of the grid, which is on by now.
  await page.keyboard.press("a");
  if (await inspector.getByRole("button", { name: "Markdown", exact: true }).isVisible()) {
    await press(page, "Straight");
    await press(page, "Green");
    await drag(page, [[160, 80], [560, 80]]);
    await page.keyboard.press("v");
    for (const [x, text] of [[175, "1"], [360, "**reads**"], [545, "n"]] as const) {
      await page.mouse.dblclick(x, 80);
      await page.keyboard.type(text);
      await page.keyboard.press("Escape");
      await frame(page);
    }
    await page.mouse.click(240, 80);
    if (!(await press(page, "Medium text"))) await press(page, "Text size 24");
    await drag(page, [[360, 80], [440, 80]]);
    await page.keyboard.press("Escape");
  }
  // From format 16: a decision, whose meaning is kept beside its form, and a person.
  for (const [name, points] of [["Decision", [[160, 520], [280, 600]]], ["Person", [[600, 240], [680, 360]]]] as [string, [number, number][]][]) {
    await page.keyboard.press("r");
    if (await press(page, name)) await drag(page, points);
  }
  // From format 17: colours of one's own, on a violet rectangle with a see-through fill and a dark note.
  const colour = async (button: string, value: string, percent?: string) => {
    await press(page, button);
    const panel = page.getByRole("dialog", { name: button, exact: true });
    await panel.getByRole("button", { name: "Custom…" }).click();
    await panel.getByRole("textbox", { name: "Hex" }).fill(value);
    if (percent) await panel.getByRole("textbox", { name: "Opacity in percent" }).fill(percent);
    await page.keyboard.press("Enter");
    await page.keyboard.press("Escape");
  };
  await page.keyboard.press("r");
  if (await inspector.getByRole("button", { name: "More fills", exact: true }).isVisible()) {
    await page.getByRole("button", { name: "Rectangle", exact: true }).first().click();
    await colour("More colours", "#7048e8");
    await colour("More fills", "#f76707", "50");
    await drag(page, [[80, 240], [160, 280]]);
    await write(page, "n", 80, 680, "Dark");
    await page.keyboard.press("v");
    await page.mouse.click(100, 640);
    await colour("More colours", "#5f3dc4");
    await page.keyboard.press("Escape");
  }
  // From format 18: a rectangle on the corners of the grid with a line of code that is cut off, typed without a closing fence.
  await page.keyboard.press("r");
  if (await inspector.getByRole("button", { name: "Markdown", exact: true }).isVisible()) {
    await page.getByRole("button", { name: "Rectangle", exact: true }).first().click();
    await press(page, "Black");
    await press(page, "No fill");
    await drag(page, [[720, 280], [800, 360]]);
    await page.keyboard.press("v");
    await page.mouse.dblclick(760, 320);
    await page.keyboard.type("```sql");
    await page.keyboard.press("Enter");
    await page.keyboard.type("select name from people");
    await page.keyboard.press("Escape");
    await page.mouse.click(720, 320);
    await press(page, "Cut off");
    await page.keyboard.press("Escape");
  }
  // And a handwritten text. What is drawn before it is in Sans by itself.
  await page.keyboard.press("t");
  if (await press(page, "Handwritten font")) await write(page, "t", 640, 620, "Lunch");
  // From format 19: a caption with a width, which wraps. The inspector has the field for a selected text only.
  await page.keyboard.press("v");
  await page.mouse.click(650, 635);
  const textWidth = inspector.getByRole("spinbutton", { name: "Text width" });
  const hasWidth = await textWidth.isVisible();
  await page.keyboard.press("Escape");
  if (hasWidth) {
    await write(page, "t", 840, 420, "A caption that wraps");
    await page.keyboard.press("v");
    await page.mouse.click(850, 435);
    await textWidth.fill("120");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Escape");
  }
  // From format 19: an arrow drawn with Ctrl to its place inside the rounded box.
  await page.keyboard.press("a");
  await page.keyboard.down("Control");
  await drag(page, [[560, 480], [380, 500]]);
  await page.keyboard.up("Control");
  await page.keyboard.press("v");
  await page.mouse.click(520, 484);
  if (!(await inspector.getByRole("button", { name: "End at its place", exact: true }).isVisible())) await page.keyboard.press("Delete");
  await page.keyboard.press("Escape");
  // And a frame in the frame "Shapes", brought to the front there. An older version draws one
  // that is in none, which goes again.
  await page.keyboard.press("f");
  await drag(page, [[400, 290], [440, 310]]);
  const inner = (await objects(page)).find((o) => (o as { frame?: string }).frame !== undefined && o.type === "frame");
  if (inner) await page.keyboard.press("PageUp");
  else await page.keyboard.press("Control+z");
  await page.keyboard.press("v");
  await page.keyboard.press("Escape");
  // From format 19: a polygon with three corners on the grid. From format 20 Alt makes the last one smooth; before, it did nothing.
  await page.keyboard.press("r");
  if (await press(page, "Polygon")) {
    for (const [x, y] of [[320, 560], [400, 560]] as const) await page.mouse.click(x, y);
    await page.keyboard.down("Alt");
    await page.mouse.click(360, 600);
    await page.keyboard.up("Alt");
    await page.keyboard.press("Enter");
  }
  // From format 20: a light green rectangle without an outline. The inspector offers None once there is a fill.
  await page.keyboard.press("r");
  await page.getByRole("button", { name: "Rectangle", exact: true }).first().click();
  await press(page, "Light green");
  if (await press(page, "No outline")) await drag(page, [[480, 560], [560, 600]]);
  // And a stroke of the highlighter over its right part, whose tool older versions do not have.
  if (await press(page, "Highlighter")) await drag(page, [[530, 580], [600, 580]]);
  // And an arc with flat ends, from the range of a knob to the right.
  await page.keyboard.press("r");
  if (await press(page, "Arc")) {
    await press(page, "No fill");
    await press(page, "Flat ends");
    await drag(page, [[640, 560], [680, 600]]);
  }
  // And a semibold title with a letter spacing. Only a version that has them shows the field for a selected text.
  await page.keyboard.press("v");
  await page.keyboard.press("Escape");
  await page.mouse.click(650, 635);
  const letterSpacing = inspector.getByRole("spinbutton", { name: "Letter spacing" });
  const hasSpacing = await letterSpacing.isVisible();
  await page.keyboard.press("Escape");
  if (hasSpacing) {
    await write(page, "t", 760, 560, "TITLE");
    await page.keyboard.press("v");
    await page.mouse.click(770, 575);
    await press(page, "Semibold weight");
    await letterSpacing.fill("50");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Escape");
  }
  // And a raised rectangle and one with a shadow of its own, both without an outline.
  await page.keyboard.press("r");
  await page.getByRole("button", { name: "Rectangle", exact: true }).first().click();
  await press(page, "Light blue");
  if (await press(page, "Raised shadow")) {
    await drag(page, [[320, 640], [360, 680]]);
    await page.keyboard.press("Escape");
    await page.keyboard.press("r");
    await press(page, "Custom shadow");
    await drag(page, [[400, 640], [440, 680]]);
  }
  // And a rectangle with a linear gradient and an ellipse with a radial one.
  await page.keyboard.press("r");
  await page.getByRole("button", { name: "Rectangle", exact: true }).first().click();
  await press(page, "Light blue");
  if (await press(page, "Linear fill")) {
    await drag(page, [[720, 640], [760, 680]]);
    await page.keyboard.press("Escape");
    await page.keyboard.press("r");
    await press(page, "Radial fill");
    await page.getByRole("button", { name: "Ellipse", exact: true }).first().click();
    await drag(page, [[800, 640], [840, 680]]);
  }
  await page.keyboard.press("v");
  // From format 20: the image at an angle, and later the polygon and the text that wraps. Only a version that has the
  // field for one of them shows it when that is selected.
  const turn = async (x: number, y: number, degrees: number) => {
    await page.keyboard.press("Escape");
    await page.mouse.click(x, y);
    await frame(page);
    const angle = inspector.getByRole("spinbutton", { name: "Angle", exact: true });
    if (await angle.isVisible()) {
      await angle.fill(String(degrees));
      await page.keyboard.press("Enter");
    }
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
  };
  const picture = (await objects(page)).find((o) => o.type === "image") as { x: number; y: number; w: number; h: number } | undefined;
  if (picture) await turn(picture.x + picture.w / 2, picture.y + picture.h / 2, 30);
  if ((await objects(page)).some((o) => (o as { shape?: string }).shape === "polygon")) await turn(360, 560, 45);
  if (hasWidth) await turn(850, 435, 270);
  // And the group of the text and the note at 80%, the rectangle without an outline at 70%, where the version has an opacity.
  const fade = async (o: Record<string, unknown> | undefined, percent: string) => {
    if (!o) return;
    const { x, y, w, h } = o as { x: number; y: number; w: number; h: number };
    await page.mouse.click(x + w / 4, y + h / 2);
    await frame(page);
    const opacity = inspector.getByRole("spinbutton", { name: "Opacity in percent" });
    if (await opacity.isVisible()) {
      await opacity.fill(percent);
      await page.keyboard.press("Enter");
    }
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
  };
  const now = (await objects(page)) as Record<string, unknown>[];
  await fade(now.find((o) => o.type === "note" && o.groups), "80");
  await fade(now.find((o) => o.outline === "none"), "70");
  // From format 21: a frame with a gradient and a dashed outline. Only a version that has them shows the rows for a selected frame.
  if (await press(page, "Frame")) {
    await drag(page, [[520, 640], [600, 680]]);
    const row = async (name: string, ...picks: string[]) => {
      const button = inspector.getByRole("button", { name: new RegExp(`^${name}: `) });
      if (!(await button.isVisible())) return;
      await button.click();
      for (const pick of picks) await press(page, pick);
      await page.keyboard.press("Escape");
    };
    await row("Fill", "Light blue", "Linear fill");
    await row("Outline", "Red");
    await row("Stroke", "Dashed");
    // From format 22: its title is hidden.
    await press(page, "Hide title");
    await page.keyboard.press("Escape");
    await page.keyboard.press("v");
  }
  // From format 22: a rectangle with a number aligned right. A version whose inspector does not offer that in the row Layout leaves none.
  await page.keyboard.press("r");
  await page.getByRole("button", { name: "Rectangle", exact: true }).first().click();
  await drag(page, [[80, 360], [160, 400]]);
  await page.keyboard.press("v");
  await page.mouse.dblclick(120, 380);
  await page.keyboard.type("12");
  await page.keyboard.press("Escape");
  await page.mouse.click(80, 380);
  await frame(page);
  const layout = inspector.getByRole("button", { name: /^Layout: / });
  if (await layout.isVisible()) await layout.click();
  if (await press(page, "Text right")) await page.keyboard.press("Escape");
  else await page.keyboard.press("Delete");
  await page.keyboard.press("Escape");
  await frame(page);

  // What the board is about, where the version asks for it on saving.
  await page.getByRole("button", { name: "Main menu" }).click();
  const about = page.getByRole("menuitem", { name: "Description and tags" });
  if (await about.count()) {
    await about.click();
    const dialog = page.getByRole("dialog", { name: "Description and tags" });
    await dialog.getByRole("textbox", { name: "Description" }).fill("One of each kind of object");
    for (const tag of ["Test", "API"]) {
      await dialog.getByRole("textbox", { name: "Tags" }).fill(tag);
      await page.keyboard.press("Enter");
    }
    await dialog.getByRole("button", { name: "Done" }).click();
  } else await page.keyboard.press("Escape");
  await frame(page);

  const held = await objects(page);
  const [download] = await Promise.all([page.waitForEvent("download"), page.keyboard.press("Control+s")]);
  await download.saveAs(join(OUT!, `${VERSION}.malzeit`));
  // The board is written to the storage a little after a change (storage.ts).
  await page.waitForTimeout(1000);
  await writeFile(join(OUT!, `${VERSION}.objects.json`), JSON.stringify(held, null, 1) + "\n");
  await writeFile(join(OUT!, `${VERSION}.storage.json`), JSON.stringify(await kept(page), null, 1) + "\n");
});
