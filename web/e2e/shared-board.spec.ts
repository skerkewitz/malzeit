// Everyone in a room drawing at once: work in progress, which change wins, per-person undo,
// opening a file in a room, pointers and following (shared-board, undo-history, board-files
// and presence specs).
import { expect, test, type Person } from "./room";
import { largeBoard } from "./boards";
import { dragFiles, dropLine } from "./files";
import { kindOf } from "./fixtures";
import type { People } from "./room";

const YELLOW = "#ffec99";
const BLUE_NOTE = "#a5d8ff";

/** Stefan shares an empty board and Anna joins it: both see the board at the same place. */
async function pair(people: People): Promise<{ stefan: Person; anna: Person }> {
  const stefan = await people.open("Stefan");
  const link = await stefan.share();
  const anna = await people.join("Anna", link);
  await expect.poll(() => stefan.row()).toEqual(["Stefan (you)", "Anna"]);
  return { stefan, anna };
}

async function types(person: Person): Promise<string[]> {
  return (await person.objects()).map(kindOf).sort();
}

/** A note centred at (x, y), written and closed. */
async function placeNote(person: Person, x: number, y: number, text = ""): Promise<void> {
  await person.press("n");
  await person.click(x, y);
  if (text) await person.page.keyboard.type(text);
  await person.press("Escape");
}

/** Waits until `others` have the same objects as `person`. */
async function sameAs(person: Person, ...others: Person[]): Promise<void> {
  await person.synced();
  const want = JSON.stringify(await person.objects());
  for (const other of others) await expect.poll(async () => JSON.stringify(await other.objects())).toBe(want);
}

test.describe("work in progress", () => {
  test("A stroke in progress: the others see it grow before the button is released", async ({ people }) => {
    const { stefan, anna } = await pair(people);
    await stefan.press("p");
    const mouse = stefan.page.mouse;
    await mouse.move(200, 400);
    await mouse.down();
    for (let x = 200; x <= 500; x += 10) await mouse.move(x, 400);
    await expect.poll(() => anna.ink(300, 400, 3)).toBeGreaterThan(100);
    expect(await anna.objects()).toEqual([]);
    await mouse.up();
    await expect.poll(() => types(anna)).toEqual(["stroke"]);
  });

  test("A note being moved: the others see it move before it is let go", async ({ people }) => {
    const { stefan, anna } = await pair(people);
    await placeNote(stefan, 400, 300);
    await expect.poll(() => types(anna)).toEqual(["note"]);
    await stefan.press("v");
    const mouse = stefan.page.mouse;
    await mouse.move(400, 300);
    await mouse.down();
    await mouse.move(700, 300, { steps: 10 });
    // The note's top left part, away from Stefan's pointer drawn at its middle.
    await expect.poll(() => anna.colorAt(640, 240)).toBe(YELLOW);
    expect(await anna.ink(340, 240)).toBe(0);
    expect((await anna.objects())[0]).toMatchObject({ x: 300 });
    await mouse.up();
    await expect.poll(async () => (await anna.objects())[0].x).toBe(600);
  });

  test("Erased while moved: the object goes and the drag ends", async ({ people }) => {
    const { stefan, anna } = await pair(people);
    await anna.press("r");
    await anna.drag([[300, 300], [500, 450]]);
    await expect.poll(() => types(stefan)).toEqual(["rect"]);
    await anna.press("v");
    await anna.page.mouse.move(300, 375);
    await anna.page.mouse.down();
    await anna.page.mouse.move(340, 375, { steps: 4 });
    await stefan.press("e");
    await stefan.drag([[300, 340], [300, 410]]);
    await expect.poll(() => anna.objects()).toEqual([]);
    await anna.page.mouse.move(380, 375, { steps: 4 });
    await anna.page.mouse.up();
    await anna.synced();
    expect(await anna.objects()).toEqual([]);
    expect(await stefan.objects()).toEqual([]);
  });

  test("Erased while written in: the note goes and the writing field closes", async ({ people }) => {
    const { stefan, anna } = await pair(people);
    await placeNote(stefan, 400, 300, "API");
    await expect.poll(() => types(anna)).toEqual(["note"]);
    await anna.press("n");
    await anna.click(400, 300);
    await expect(anna.noteField()).toBeVisible();
    await anna.page.keyboard.type(" v2");
    await stefan.press("e");
    await stefan.drag([[380, 280], [420, 320]]);
    await expect(anna.noteField()).toHaveCount(0);
    await expect.poll(() => anna.objects()).toEqual([]);
    await anna.synced();
    expect(await stefan.objects()).toEqual([]);
  });

  test("Others change the board during the drag: the eraser takes neither what Anna deleted nor what she drew", async ({ people }) => {
    const { stefan, anna } = await pair(people);
    await stefan.press("l");
    await stefan.drag([[300, 300], [500, 300]]);
    await stefan.drag([[300, 400], [500, 400]]);
    await expect.poll(async () => (await anna.objects()).length).toBe(2);
    const [first] = await stefan.objects();
    await stefan.press("e");
    const { mouse } = stefan.page;
    await mouse.move(400, 250);
    await mouse.down();
    await anna.press("e");
    await anna.click(350, 400);
    await anna.press("p");
    await anna.drag([[300, 500], [500, 500]]);
    await expect.poll(async () => (await stefan.objects()).map(kindOf)).toEqual([kindOf(first), "stroke"]);
    await mouse.move(400, 550, { steps: 20 });
    await mouse.up();
    expect(await types(stefan)).toEqual(["stroke"]);
    await sameAs(stefan, anna);
    await stefan.press("Control+z");
    expect((await stefan.objects()).map((o) => o.id)).toContain(first.id);
    expect(await stefan.objects()).toHaveLength(2);
    await sameAs(stefan, anna);
  });

  test("a text or note shows to the others once it is finished", { tag: "@regression" }, async ({ people }) => {
    const { stefan, anna } = await pair(people);
    await stefan.press("n");
    await stefan.click(400, 300);
    await stefan.page.keyboard.type("draft");
    // The pointer goes with the work in progress: once Anna sees it at its new place, a draft
    // sent with it would be on her board too.
    const colour = (await stefan.room())!.you!.colour;
    await stefan.page.mouse.move(800, 600, { steps: 3 });
    await expect.poll(() => anna.seenAt(800, 600, 2)).toBe(colour);
    expect(await anna.ink(400, 300, 20)).toBe(0);
    await stefan.press("Escape");
    await expect.poll(async () => (await anna.objects())[0]?.text).toBe("draft");
  });
});

test.describe("the same board for everyone", () => {
  test("Two draw at once: both boards show both", async ({ people }) => {
    const { stefan, anna } = await pair(people);
    await anna.press("p");
    await stefan.press("r");
    await anna.page.mouse.move(200, 500);
    await stefan.page.mouse.move(600, 300);
    await anna.page.mouse.down();
    await stefan.page.mouse.down();
    for (let i = 1; i <= 8; i++) {
      await anna.page.mouse.move(200 + i * 20, 500 + i * 5);
      await stefan.page.mouse.move(600 + i * 15, 300 + i * 10);
    }
    await anna.page.mouse.up();
    await stefan.page.mouse.up();
    await expect.poll(() => types(anna)).toEqual(["rect", "stroke"]);
    await expect.poll(() => types(stefan)).toEqual(["rect", "stroke"]);
    await sameAs(anna, stefan);
  });

  test("Eight people: every board shows all eight strokes", async ({ people }) => {
    test.slow();
    const host = await people.open("Host");
    const link = await host.share();
    const everyone = [host];
    for (let i = 1; i < 8; i++) everyone.push(await people.join(`P${i}`, link));
    await expect.poll(async () => (await host.room())?.people.length).toBe(8);
    for (const person of everyone) await person.press("p");
    await Promise.all(everyone.map((person, i) => person.drag([[150 + i * 80, 200], [180 + i * 80, 500]], { steps: 6 })));
    for (const person of everyone) await expect.poll(async () => (await person.objects()).length, { timeout: 10000 }).toBe(8);
    await sameAs(host, ...everyone.slice(1));
  });

  test("Both drag the same note: it ends at the same one of the two places", async ({ people }) => {
    const { stefan, anna } = await pair(people);
    await placeNote(stefan, 400, 300);
    await expect.poll(() => types(anna)).toEqual(["note"]);
    for (const person of [anna, stefan]) {
      await person.press("v");
      await person.page.mouse.move(400, 300);
      await person.page.mouse.down();
    }
    await anna.page.mouse.move(700, 300, { steps: 5 });
    await stefan.page.mouse.move(400, 600, { steps: 5 });
    await anna.page.mouse.up();
    await stefan.page.mouse.up();
    await anna.synced();
    await stefan.synced();
    await expect.poll(async () => JSON.stringify(await anna.objects())).toBe(JSON.stringify(await stefan.objects()));
    const { x, y } = (await anna.objects())[0];
    expect([JSON.stringify([x, y])]).toEqual([expect.stringMatching(/^\[(600,200|300,500)\]$/)]);
  });

  test("Move and recolour: the note is blue and where it was moved", async ({ people }) => {
    const { stefan, anna } = await pair(people);
    await placeNote(stefan, 400, 300);
    await expect.poll(() => types(anna)).toEqual(["note"]);
    await stefan.press("v");
    await stefan.click(400, 300);
    await anna.press("v");
    await anna.page.mouse.move(400, 300);
    await anna.page.mouse.down();
    await anna.page.mouse.move(600, 300, { steps: 4 });
    await (await stefan.style("Blue")).click();
    await anna.page.mouse.move(700, 300, { steps: 4 });
    await anna.page.mouse.up();
    await anna.synced();
    await stefan.synced();
    for (const person of [anna, stefan]) {
      await expect.poll(async () => (await person.objects())[0]).toMatchObject({ x: 600, color: BLUE_NOTE });
    }
  });

  test("After a busy minute: four boards hold the same objects in the same order", async ({ people }) => {
    test.slow();
    const host = await people.open("Host");
    const link = await host.share();
    const everyone = [host, await people.join("A", link), await people.join("B", link), await people.join("C", link)];
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const plans = everyone.map(() => Array.from({ length: 12 }, () => ({ kind: Math.floor(random() * 4), x: 150 + random() * 600, y: 150 + random() * 500 })));
    await Promise.all(
      everyone.map(async (person, i) => {
        for (const step of plans[i]) {
          if (step.kind === 0) {
            await person.press("p");
            await person.drag([[step.x, step.y], [step.x + 60, step.y + 30]]);
          } else if (step.kind === 1) {
            await person.press("r");
            await person.drag([[step.x, step.y], [step.x + 80, step.y + 50]]);
          } else if (step.kind === 2) {
            await person.press("v");
            await person.drag([[step.x, step.y], [step.x + 40, step.y - 30]]);
          } else {
            await person.press("e");
            await person.drag([[step.x, step.y], [step.x + 50, step.y + 50]]);
          }
        }
      }),
    );
    await sameAs(host, ...everyone.slice(1));
  });
});

test.describe("undo in a room", () => {
  test("The tooltip of undo in a room: it says that only one's own changes are taken back", async ({ people }) => {
    const anna = await people.open("Anna");
    expect(await anna.tip(anna.history("Undo"))).toBe("Undo [Ctrl+Z]");
    await anna.share();
    expect(await anna.tip(anna.history("Undo"))).toBe("Undo [Ctrl+Z] Only what you changed yourself");
    expect(await anna.tip(anna.history("Redo"))).toBe("Redo [Ctrl+Y] Only what you changed yourself");
  });

  test("Drag a board file in a room: the line says that it replaces the board for everyone", async ({ people }) => {
    const anna = await people.open("Anna");
    await anna.share();
    await dragFiles(anna, "dragover", [{ name: "two.malzeit", type: "" }]);
    await expect(dropLine(anna)).toHaveText("A board file replaces the board for everyone in the room");
  });

  test("Only my own stroke: undo takes back the user's own change only", async ({ people }) => {
    const { stefan, anna } = await pair(people);
    await anna.press("p");
    await anna.drag([[200, 500], [300, 550]]);
    await anna.synced();
    await stefan.press("r");
    await stefan.drag([[600, 300], [700, 400]]);
    await expect.poll(() => types(anna)).toEqual(["rect", "stroke"]);
    await anna.press("Control+z");
    await expect.poll(() => types(stefan)).toEqual(["rect"]);
    expect(await types(anna)).toEqual(["rect"]);
  });

  test("Undo erasing a colleague's stroke: it comes back for everyone", async ({ people }) => {
    const { stefan, anna } = await pair(people);
    await stefan.press("p");
    await stefan.drag([[200, 500], [300, 500]]);
    await expect.poll(() => types(anna)).toEqual(["stroke"]);
    await anna.press("e");
    await anna.drag([[250, 480], [250, 520]]);
    await expect.poll(() => types(stefan)).toEqual([]);
    await anna.press("Control+z");
    await expect.poll(() => types(stefan)).toEqual(["stroke"]);
  });

  test("Others do not end my redo", async ({ people }) => {
    const { stefan, anna } = await pair(people);
    await anna.press("p");
    await anna.drag([[200, 500], [300, 550]]);
    await anna.press("Control+z");
    await anna.synced();
    await stefan.press("r");
    await stefan.drag([[600, 300], [700, 400]]);
    await expect.poll(() => types(anna)).toEqual(["rect"]);
    await expect(anna.history("Redo")).toBeEnabled();
    await anna.press("Control+y");
    await expect.poll(() => types(stefan)).toEqual(["rect", "stroke"]);
  });

  test("Undo a move after a colleague's change: back in place, and still blue", async ({ people }) => {
    const { stefan, anna } = await pair(people);
    await placeNote(stefan, 400, 300);
    await expect.poll(() => types(anna)).toEqual(["note"]);
    await anna.press("v");
    await anna.drag([[400, 300], [600, 300]]);
    await anna.synced();
    await expect.poll(async () => (await stefan.objects())[0].x).toBe(500);
    await stefan.press("v");
    await stefan.click(600, 300);
    await (await stefan.style("Blue")).click();
    await expect.poll(async () => (await anna.objects())[0].color).toBe(BLUE_NOTE);
    await anna.press("Escape");
    await anna.press("Control+z");
    for (const person of [anna, stefan]) {
      await expect.poll(async () => (await person.objects())[0]).toMatchObject({ x: 300, color: BLUE_NOTE });
    }
  });

  test("The object is gone: undoing a move of an erased note changes nothing", async ({ people }) => {
    const { stefan, anna } = await pair(people);
    await placeNote(stefan, 400, 300);
    await stefan.press("r");
    await stefan.drag([[700, 500], [800, 600]]);
    await expect.poll(() => types(anna)).toEqual(["note", "rect"]);
    await anna.press("v");
    await anna.drag([[400, 300], [500, 300]]);
    await anna.synced();
    await stefan.press("e");
    await expect.poll(async () => (await stefan.objects()).find((o) => o.type === "note")?.x).toBe(400);
    await stefan.drag([[480, 280], [520, 320]]);
    await expect.poll(() => types(anna)).toEqual(["rect"]);
    await anna.press("Escape");
    await anna.press("Control+z");
    await anna.synced();
    expect(await types(anna)).toEqual(["rect"]);
    expect(await types(stefan)).toEqual(["rect"]);
  });
});

test.describe("opening a file in a room", () => {
  const file = {
    name: "two-notes.malzeit",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({
        malzeit: 1,
        objects: [
          { id: "f1", type: "note", x: 100, y: 100, w: 200, h: 200, text: "one", color: YELLOW },
          { id: "f2", type: "note", x: 400, y: 100, w: 200, h: 200, text: "two", color: YELLOW },
        ],
      }),
    ),
  };

  async function openFile(person: Person): Promise<void> {
    // Clicking Open only once the browser has answered a frame: see openFile in files.ts.
    const [chooser] = await Promise.all([person.page.waitForEvent("filechooser"), person.frame().then(() => person.menu("Open"))]);
    await chooser.setFiles(file);
    await expect(person.page.getByRole("dialog", { name: "Replace the board for everyone?" })).toBeVisible();
  }

  test("Replace for everyone: both boards get the file and lose the stroke", async ({ people }) => {
    const { stefan, anna } = await pair(people);
    await stefan.press("p");
    await stefan.drag([[200, 500], [300, 550]]);
    await expect.poll(() => types(anna)).toEqual(["stroke"]);
    await openFile(anna);
    await anna.page.getByRole("button", { name: "Replace" }).click();
    await expect.poll(async () => (await stefan.objects()).map((o) => o.text)).toEqual(["one", "two"]);
    expect((await anna.objects()).map((o) => o.text)).toEqual(["one", "two"]);
  });

  test("Unsaved for the others only: whoever opened the file has no unsaved changes until the board changes", async ({ people }) => {
    const { stefan, anna } = await pair(people);
    await stefan.press("p");
    await stefan.drag([[200, 500], [300, 550]]);
    await expect.poll(() => types(anna)).toEqual(["stroke"]);
    await openFile(anna);
    await anna.page.getByRole("button", { name: "Replace" }).click();
    await expect.poll(() => types(stefan)).toEqual(["note", "note"]);
    // Also once the server has confirmed the change.
    await anna.synced();
    await expect(anna.page).toHaveTitle(/^[^\u2022]+ \u00b7 malzeit$/);
    await anna.roomKept({ unsaved: false });
    await expect(stefan.page).toHaveTitle(/^\u2022 /);
    await stefan.drag([[200, 600], [300, 650]]);
    await expect(anna.page).toHaveTitle(/^\u2022 .+ \u00b7 malzeit$/);
  });

  test("Cancel in a room: nothing changes", async ({ people }) => {
    const { stefan, anna } = await pair(people);
    await stefan.press("p");
    await stefan.drag([[200, 500], [300, 550]]);
    await expect.poll(() => types(anna)).toEqual(["stroke"]);
    await openFile(anna);
    await anna.page.getByRole("button", { name: "Cancel" }).click();
    // The server orders the changes: once Stefan has the line Anna drew after cancelling, a
    // replaced board would have reached him before it.
    await anna.press("l");
    await anna.drag([[500, 500], [600, 550]]);
    await expect.poll(() => types(stefan)).toEqual(["line", "stroke"]);
    expect(await types(anna)).toEqual(["line", "stroke"]);
  });

  test("Undo the replaced board: the stroke is back for both", async ({ people }) => {
    const { stefan, anna } = await pair(people);
    await stefan.press("p");
    await stefan.drag([[200, 500], [300, 550]]);
    await expect.poll(() => types(anna)).toEqual(["stroke"]);
    await openFile(anna);
    await anna.page.getByRole("button", { name: "Replace" }).click();
    await expect.poll(() => types(stefan)).toEqual(["note", "note"]);
    await anna.press("Control+z");
    await expect.poll(() => types(stefan)).toEqual(["stroke"]);
    expect(await types(anna)).toEqual(["stroke"]);
  });
});

test.describe("pointers and following", () => {
  test("Pointing at a note: the others see a dot in the pointer's colour where it points", async ({ people }) => {
    const { stefan, anna } = await pair(people);
    await placeNote(stefan, 400, 300);
    await expect.poll(() => types(anna)).toEqual(["note"]);
    // Anna's view shows the board 100 to the right and 50 down.
    await anna.drag([[500, 500], [600, 550]], { button: "middle" });
    const colour = (await stefan.room())!.you!.colour;
    await stefan.page.mouse.move(380, 280, { steps: 3 });
    await expect.poll(() => anna.seenAt(480, 330, 2)).toBe(colour);
    // Not drawn on Stefan's own board.
    expect(await stefan.colorAt(380, 280, 2)).not.toBe(colour);
  });

  test("Pointer leaves the board: the dot goes", async ({ people }) => {
    const { stefan, anna } = await pair(people);
    const colour = (await stefan.room())!.you!.colour;
    await stefan.page.mouse.move(300, 400, { steps: 3 });
    await expect.poll(() => anna.colorAt(300, 400, 2)).toBe(colour);
    await stefan.button("Pen").hover();
    await expect.poll(() => anna.ink(300, 400, 4)).toBe(0);
  });

  test("Follow Stefan: the view shows what Stefan sees, also in a smaller window", async ({ people }) => {
    const stefan = await people.open("Stefan");
    const link = await stefan.share();
    const anna = await people.join("Anna", link, { width: 900, height: 700 });
    await expect.poll(() => anna.row()).toEqual(["Anna (you)", "Stefan"]);
    await anna.page.getByRole("button", { name: "Stefan" }).click();
    await expect(anna.page.getByRole("button", { name: "Stefan" })).toHaveAttribute("aria-pressed", "true");
    await stefan.page.mouse.move(400, 300);
    for (let i = 0; i < 5; i++) await stefan.page.mouse.wheel(0, -100);
    await stefan.frame();
    const theirs = await stefan.area();
    await expect.poll(async () => {
      const mine = await anna.area();
      const inside = mine.x <= theirs.x + 0.01 && mine.y <= theirs.y + 0.01 && mine.x + mine.w >= theirs.x + theirs.w - 0.01 && mine.y + mine.h >= theirs.y + theirs.h - 0.01;
      const centred = Math.abs(mine.x + mine.w / 2 - (theirs.x + theirs.w / 2)) < 0.5 && Math.abs(mine.y + mine.h / 2 - (theirs.y + theirs.h / 2)) < 0.5;
      return inside && centred;
    }).toBe(true);
  });

  test("Look away: the user's own zoom stops following", async ({ people }) => {
    const { stefan, anna } = await pair(people);
    await anna.page.getByRole("button", { name: "Stefan" }).click();
    await anna.page.mouse.move(300, 300);
    await anna.page.mouse.wheel(0, -200);
    await expect.poll(async () => (await anna.room())?.following).toBeNull();
    await expect(anna.page.getByRole("button", { name: "Stefan" })).toHaveAttribute("aria-pressed", "false");
    const before = await anna.view();
    await stefan.drag([[500, 500], [700, 600]], { button: "middle" });
    // Stefan's view goes with his changes: once Anna has his stroke, she has his new view.
    await stefan.press("p");
    await stefan.drag([[300, 300], [400, 350]]);
    await expect.poll(() => types(anna)).toEqual(["stroke"]);
    expect(await anna.view()).toEqual(before);
  });

  test("following keeps drawing possible", { tag: "@regression" }, async ({ people }) => {
    const { stefan, anna } = await pair(people);
    await anna.page.getByRole("button", { name: "Stefan" }).click();
    await anna.press("p");
    await anna.drag([[200, 500], [300, 550]]);
    await expect.poll(() => types(stefan)).toEqual(["stroke"]);
    expect((await anna.room())?.following).not.toBeNull();
  });
});

test("Pasting into a full board: a refused change is taken back and a message says the board is full", async ({ people }) => {
  const stefan = await people.open("Stefan");
  const link = await stefan.share();
  const anna = await people.join("Anna", link);
  const id = new URL(link).pathname.slice(3);
  // The server's answer when the board would hold more than 20,000 objects.
  await stefan.page.route(`**/api/rooms/${id}/messages`, (route) =>
    route.request().postData()?.includes('"type":"change"')
      ? route.fulfill({ status: 413, headers: { "Malzeit-Refusal": "too-many-objects" }, body: "the board would hold more than 20000 objects" })
      : route.continue(),
  );
  await stefan.press("r");
  await stefan.drag([[300, 300], [500, 420]]);
  await expect(stefan.page.getByRole("alert")).toContainText("The board in this room is full, so your last change was taken back.");
  await expect.poll(async () => (await stefan.objects()).length).toBe(0);
  // The server orders the changes: once Anna has a line Stefan draws after the refusal, the
  // rectangle would have reached her before it.
  await stefan.page.unroute(`**/api/rooms/${id}/messages`);
  await stefan.press("l");
  await stefan.drag([[300, 500], [500, 550]]);
  await expect.poll(async () => (await anna.objects()).map(kindOf)).toEqual(["line"]);
});

test("A change too large to send; A refusal that names no reason: a message says so, and not that the board is full", async ({ people }) => {
  const stefan = await people.open("Stefan");
  const link = await stefan.share();
  const messages = `**/api/rooms/${new URL(link).pathname.slice(3)}/messages`;
  const alert = stefan.page.getByRole("alert");
  // The server's answer to a request above its limit, and that of a proxy in front of it, which knows
  // nothing of rooms.
  for (const [headers, says] of [
    [{ "Malzeit-Refusal": "request-too-large" }, "Your last change is too large to send to the room, so it was taken back."],
    [{}, "The server did not take your last change, so it was taken back."],
  ] as const) {
    await stefan.page.route(messages, (route) => (route.request().postData()?.includes('"type":"change"') ? route.fulfill({ status: 413, headers, body: "" }) : route.continue()));
    await stefan.press("r");
    await stefan.drag([[300, 300], [500, 420]]);
    await expect(alert).toContainText(says);
    await expect.poll(async () => (await stefan.objects()).length).toBe(0);
    await stefan.page.unroute(messages);
  }
});

test("Open a board of 5 MB: everyone gets it as one change that one undo takes back, and nobody loses the connection", async ({ people }) => {
  const { stefan, anna } = await pair(people);
  await stefan.press("p");
  await stefan.drag([[200, 500], [300, 550]]);
  await expect.poll(() => types(anna)).toEqual(["stroke"]);
  const states: string[] = [];
  for (const person of [stefan, anna]) {
    await person.page.exposeFunction("said", (text: string) => states.push(text));
    await person.page.evaluate(() => {
      const said = (window as unknown as { said(text: string): void }).said;
      new MutationObserver(() => {
        for (const e of document.querySelectorAll("[role=status], [role=alert]")) said(e.textContent ?? "");
      }).observe(document.body, { childList: true, subtree: true });
    });
  }
  const content = largeBoard(5);
  expect(content.length).toBeGreaterThan(5 * 1024 * 1024);
  const [chooser] = await Promise.all([anna.page.waitForEvent("filechooser"), anna.frame().then(() => anna.menu("Open"))]);
  await chooser.setFiles({ name: "large.malzeit", mimeType: "application/octet-stream", buffer: Buffer.from(content) });
  await anna.page.getByRole("button", { name: "Replace" }).click();
  // Counted in the page: its millions of points need not come here on every try.
  const count = () => stefan.page.evaluate(() => (window as unknown as { malzeit: { objects(): unknown[] } }).malzeit.objects().length);
  await expect.poll(count, { timeout: 15000 }).toBe(100);
  await anna.synced();
  await anna.press("Control+z");
  await expect.poll(count, { timeout: 15000 }).toBe(1);
  await anna.synced();
  expect(states.filter((text) => /lost|taken back/.test(text))).toEqual([]);
});

test.describe("two people writing in one text", () => {
  type Box = { x: number; y: number; w: number; h: number };

  /** Stefan's note "API" at (400, 300), open for writing on Stefan's board with " Tuesday" typed,
   * and changed to "API Monday" by Anna meanwhile. */
  async function bothWrite(people: People): Promise<{ stefan: Person; anna: Person }> {
    const { stefan, anna } = await pair(people);
    await placeNote(stefan, 400, 300, "API");
    await expect.poll(() => types(anna)).toEqual(["note"]);
    await stefan.press("n");
    await stefan.click(400, 300);
    await stefan.page.keyboard.type(" Tuesday");
    await placeNote(anna, 400, 300, " Monday");
    await expect.poll(async () => (await stefan.objects())[0]?.text).toBe("API Monday");
    return { stefan, anna };
  }

  const texts = async (person: Person) => (await person.objects()).map((o) => o.text);

  test("Anna sees Stefan writing; Stefan finishes: the note is outlined in his colour with his name until he is done", async ({ people }) => {
    const { stefan, anna } = await pair(people);
    await placeNote(stefan, 400, 300, "API");
    await expect.poll(() => types(anna)).toEqual(["note"]);
    const colour = (await stefan.room())!.you!.colour;
    await stefan.press("n");
    await stefan.click(400, 300);
    await stefan.page.keyboard.type(" v2");
    const note = (await anna.objects())[0] as unknown as Box;
    const view = await anna.view();
    const left = (note.x - view.x) * view.zoom - 4;
    const top = (note.y - view.y) * view.zoom - 4;
    // The outline at the note's left edge, and the label with the name above its corner.
    await expect.poll(() => anna.seenAt(left, top + 50, 1)).toBe(colour);
    expect(await anna.seenAt(left + 4, top - 9, 1)).toBe(colour);
    expect(await stefan.seenAt(left, top + 50, 1)).not.toBe(colour);
    await stefan.press("Escape");
    await expect.poll(async () => (await anna.objects())[0]?.text).toBe("API v2");
    await expect.poll(() => anna.seenAt(left, top + 50, 1)).not.toBe(colour);
  });

  test("Anna changes the note Stefan writes in: his field says so and keeps what he typed", async ({ people }) => {
    const { stefan } = await bothWrite(people);
    await expect(stefan.page.getByRole("status").filter({ hasText: "Anna changed this text" })).toBeVisible();
    await expect(stefan.noteField()).toHaveValue("API Tuesday");
  });

  test("Both write in the same note: Stefan is asked, and the note keeps Anna's text until he answers", async ({ people }) => {
    const { stefan, anna } = await bothWrite(people);
    await stefan.press("Escape");
    const dialog = stefan.page.getByRole("dialog", { name: "Anna changed this text" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Keep Anna's" })).toBeVisible();
    expect(await texts(stefan)).toEqual(["API Monday"]);
    expect(await texts(anna)).toEqual(["API Monday"]);
  });

  test("Keep both: Escape leaves Anna's text in the note and Stefan's in a copy to its right", async ({ people }) => {
    const { stefan, anna } = await bothWrite(people);
    await stefan.press("Escape");
    await expect(stefan.page.getByRole("dialog")).toBeVisible();
    await stefan.page.keyboard.press("Escape");
    await expect(stefan.page.getByRole("dialog")).toHaveCount(0);
    await expect.poll(() => texts(anna)).toEqual(["API Monday", "API Tuesday"]);
    const [note, copy] = (await stefan.objects()) as unknown as Box[];
    expect(copy!.x).toBeGreaterThan(note!.x + note!.w);
    expect(copy!.y).toBe(note!.y);
    expect(await texts(stefan)).toEqual(["API Monday", "API Tuesday"]);
  });

  test("Keep mine: Stefan's text replaces Anna's, without a copy", async ({ people }) => {
    const { stefan, anna } = await bothWrite(people);
    await stefan.press("Escape");
    await stefan.page.getByRole("button", { name: "Keep mine" }).click();
    await expect.poll(() => texts(anna)).toEqual(["API Tuesday"]);
    expect(await texts(stefan)).toEqual(["API Tuesday"]);
  });

  test("Only looked: Stefan closes the note without typing, and Anna's text stays without a question", async ({ people }) => {
    const { stefan, anna } = await pair(people);
    await placeNote(stefan, 400, 300, "API");
    await expect.poll(() => types(anna)).toEqual(["note"]);
    await stefan.press("n");
    await stefan.click(400, 300);
    await placeNote(anna, 400, 300, " Monday");
    await expect.poll(async () => (await stefan.objects())[0]?.text).toBe("API Monday");
    await stefan.press("Escape");
    await expect(stefan.noteField()).toHaveCount(0);
    // A change of Stefan's after it reaches Anna: had he sent his old text, it would have come first.
    await placeNote(stefan, 700, 300, "later");
    await expect.poll(() => texts(anna)).toEqual(["API Monday", "later"]);
    await expect(stefan.page.getByRole("dialog")).toHaveCount(0);
    expect(await texts(stefan)).toEqual(["API Monday", "later"]);
  });

  test("the text of a shape: Keep both leaves a copy of the shape with Stefan's text", { tag: "@regression" }, async ({ people }) => {
    const { stefan, anna } = await pair(people);
    const writeIn = async (person: Person, text: string, close: boolean) => {
      await person.press("v");
      await person.page.mouse.dblclick(400, 350);
      await expect(person.page.getByRole("textbox", { name: "Shape text" })).toBeFocused();
      await person.page.keyboard.type(text);
      if (close) await person.press("Escape");
    };
    await stefan.press("r");
    await stefan.drag([[300, 300], [500, 400]]);
    await expect.poll(() => types(anna)).toEqual(["rect"]);
    await writeIn(stefan, "Tuesday", false);
    await writeIn(anna, "Monday", true);
    await expect(stefan.page.getByRole("status").filter({ hasText: "Anna changed this text" })).toBeVisible();
    await stefan.press("Escape");
    await stefan.page.getByRole("button", { name: "Keep both" }).click();
    await expect.poll(() => texts(anna)).toEqual(["Monday", "Tuesday"]);
    expect(await types(anna)).toEqual(["rect", "rect"]);
  });
});

test("a malzeit of format 17, which cannot draw the look of a diagram, is refused in a room", { tag: "@regression" }, async ({ people }) => {
  const stefan = await people.open("Stefan");
  const room = new URL(await stefan.share()).pathname.slice(3);
  const refused = await stefan.page.request.get(`/api/rooms/${room}/events?client=old&name=Anna&version=17`);
  expect(refused.status()).toBe(409);
});
