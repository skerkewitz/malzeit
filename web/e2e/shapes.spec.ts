// shape-tools, the fill and outline styles of drawing-style, and "Undo a change of kind" in
// undo-history.
import { Board, expect, test } from "./fixtures";
import { openFile } from "./files";

const LIGHT_BLUE = "#d0ebff";
const LIGHT_GREEN = "#d3f9d8";
const LIGHT_GREY = "#f1f3f5";


/** Draws a shape of `kind` from (x1, y1) to (x2, y2) and returns it. */
async function shape(board: Board, kind: string, x1: number, y1: number, x2: number, y2: number) {
  await board.chooseShape(kind);
  await board.drag([[x1, y1], [x2, y2]]);
  const objects = await board.objects();
  return objects[objects.length - 1];
}

test("Rectangle: it spans the two points of the drag, also dragged up and left", async ({ board }) => {
  await board.press("r");
  await board.drag([[400, 300], [200, 200]]);
  expect((await board.objects())[0]).toMatchObject({ type: "shape", shape: "rect", x: 200, y: 200, w: 200, h: 100 });
  expect(await board.ink(300, 200)).toBeGreaterThan(100);
  expect(await board.ink(400, 250)).toBeGreaterThan(100);
});

test("Ellipse: it touches the four sides of its box", async ({ board }) => {
  await board.press("o");
  await board.drag([[200, 200], [400, 300]]);
  expect((await board.objects())[0]).toMatchObject({ type: "shape", shape: "ellipse", x: 200, y: 200, w: 200, h: 100 });
  for (const [x, y] of [[300, 200], [400, 250], [300, 300], [200, 250]] as const) {
    expect(await board.ink(x, y)).toBeGreaterThan(100);
  }
  expect(await board.ink(200, 200, 2)).toBe(0);
});

test("Line: it goes from the first point to the second", async ({ board }) => {
  await board.press("l");
  await board.drag([[200, 200], [400, 300]]);
  expect((await board.objects())[0]).toMatchObject({ type: "connector", x1: 200, y1: 200, x2: 400, y2: 300 });
  expect(await board.ink(300, 250)).toBeGreaterThan(100);
});

test("Shape follows the pointer: the rectangle follows the pointer while dragging", async ({ board, page }) => {
  await board.press("r");
  await page.mouse.move(200, 200);
  await page.mouse.down();
  await page.mouse.move(300, 300, { steps: 3 });
  await board.frame();
  expect(await board.ink(300, 250)).toBeGreaterThan(100);
  await page.mouse.move(500, 400, { steps: 3 });
  await board.frame();
  expect(await board.ink(300, 250)).toBe(0);
  expect(await board.ink(500, 300)).toBeGreaterThan(100);
  expect(await board.objects()).toEqual([]);
  await page.mouse.up();
  await board.frame();
  expect(await board.objects()).toHaveLength(1);
});

test("Arrow: dragged to the right, its head is on the right, pointing right", async ({ board }) => {
  await board.press("a");
  await board.drag([[200, 300], [500, 300]]);
  expect((await board.objects())[0]).toMatchObject({ type: "connector", endHead: "arrow", x1: 200, x2: 500 });
  // Medium width: the head lines are 17 long at 30 degrees, ending near (485, 291.5) and (485, 308.5).
  expect(await board.ink(486, 292)).toBeGreaterThan(100);
  expect(await board.ink(486, 308)).toBeGreaterThan(100);
  expect(await board.ink(214, 292)).toBe(0);
});

test("Pick Line: Line in the connector's tool option bar draws a connector without heads", async ({ board }) => {
  await board.press("a");
  await board.toolRow("Connector choices").getByRole("button", { name: "Line", exact: true }).click();
  await expect(board.toolRow("Connector choices").getByRole("button", { name: "Line", exact: true })).toHaveAttribute("aria-pressed", "true");
  expect(await board.tool()).toBe("Connector");
  expect(await board.tip(board.button("Connector"))).toBe("Connector [L] Line");
  await board.drag([[200, 300], [500, 300]]);
  const line = (await board.objects())[0]!;
  expect(line).toMatchObject({ type: "connector", x1: 200, x2: 500 });
  expect(line).not.toHaveProperty("endHead");
  expect(await board.ink(486, 292)).toBe(0);
});

test("Back to Arrow: after Line, Arrow draws a connector with an open arrow at its end", async ({ board }) => {
  await board.press("l");
  await board.toolRow("Connector choices").getByRole("button", { name: "Arrow", exact: true }).click();
  await board.drag([[200, 300], [500, 300]]);
  expect((await board.objects())[0]).toMatchObject({ type: "connector", endHead: "arrow" });
});

test("Choosing Arrow again: the key, the row and the button bring its head back, and Line takes heads away", async ({ board }) => {
  const row = (name: string) => board.toolRow("Connector choices").getByRole("button", { name, exact: true });
  const noHead = async () => (await board.style("End: No head")).click();
  const heads = async () => {
    const { startHead, endHead } = (await board.objects()).at(-1)!;
    return [startHead ?? "none", endHead ?? "none"];
  };
  let y = 200;
  const draw = async () => {
    y += 60;
    await board.drag([[200, y], [500, y]]);
    return heads();
  };
  await board.press("a");
  // A head picked with the tool active holds from one connector to the next.
  await noHead();
  expect(await draw()).toEqual(["none", "none"]);
  expect(await draw()).toEqual(["none", "none"]);
  await board.press("a");
  expect(await draw()).toEqual(["none", "arrow"]);
  await noHead();
  await row("Arrow").click();
  expect(await draw()).toEqual(["none", "arrow"]);
  await noHead();
  await board.press("v");
  await board.button("Connector").click();
  expect(await draw()).toEqual(["none", "arrow"]);
  // One picked for a selected arrow becomes the style of new ones until Arrow is chosen.
  await board.press("v");
  await board.click(350, y);
  await noHead();
  expect(await heads()).toEqual(["none", "none"]);
  await board.press("a");
  expect(await draw()).toEqual(["none", "arrow"]);
  await board.press("l");
  await (await board.style("End: Arrow")).click();
  expect(await draw()).toEqual(["none", "arrow"]);
  await board.press("l");
  expect(await draw()).toEqual(["none", "none"]);
});

test("Almost horizontal line: Shift makes it horizontal", async ({ board, page }) => {
  await board.press("l");
  await page.keyboard.down("Shift");
  await board.drag([[200, 300], [400, 315]]);
  await page.keyboard.up("Shift");
  const [line] = await board.objects();
  expect(line.y2).toBe(300);
  expect(line.x2 as number).toBeCloseTo(200 + Math.hypot(200, 15));
});

test("Square: Shift makes a square towards the drag", async ({ board, page }) => {
  await board.press("r");
  await page.keyboard.down("Shift");
  await board.drag([[200, 200], [320, 280]]);
  await page.keyboard.up("Shift");
  expect((await board.objects())[0]).toMatchObject({ x: 200, y: 200, w: 120, h: 120 });
});

test("pressing Shift during a drag changes the preview without a move", { tag: "@regression" }, async ({ board, page }) => {
  await board.press("r");
  await page.mouse.move(200, 200);
  await page.mouse.down();
  await page.mouse.move(320, 260, { steps: 3 });
  await board.frame();
  expect(await board.ink(260, 320)).toBe(0);
  await page.keyboard.down("Shift");
  await board.frame();
  expect(await board.ink(260, 320)).toBeGreaterThan(100);
  await page.keyboard.up("Shift");
  await board.frame();
  expect(await board.ink(260, 320)).toBe(0);
  await page.mouse.up();
});

test("a shape without a fill leaves a stroke inside it visible", { tag: "@regression" }, async ({ board }) => {
  await board.drag([[280, 250], [320, 250]]);
  await board.press("r");
  await board.drag([[200, 200], [400, 300]]);
  expect(await board.ink(300, 250)).toBeGreaterThan(100);
});

test("Click near a connection point: a click with the arrow or the line tool adds nothing", async ({ board }) => {
  await board.press("r");
  await board.drag([[300, 300], [500, 400]]);
  for (const key of ["a", "l"]) {
    for (const [x, y] of [[490, 350], [407, 356], [508, 350]] as const) {
      await board.press(key);
      await board.click(x, y);
    }
  }
  expect(await board.objects()).toHaveLength(1);
});

test("Click with the rectangle tool: a click with a shape tool adds nothing", async ({ board }) => {
  for (const key of ["r", "o", "l", "a"]) {
    await board.press(key);
    await board.click(300, 300);
    await board.drag([[300, 300], [301, 301]]);
  }
  expect(await board.objects()).toEqual([]);
});

test.describe("Six shapes", () => {
  test("Diamond: its corners are at the middles of the box's sides", async ({ board }) => {
    expect(await shape(board, "Diamond", 200, 200, 400, 300)).toMatchObject({ type: "shape", shape: "diamond", x: 200, y: 200, w: 200, h: 100 });
    for (const [x, y] of [[300, 202], [398, 250], [300, 298], [202, 250]] as const) expect(await board.ink(x, y)).toBeGreaterThan(100);
    expect(await board.ink(205, 205, 2)).toBe(0);
    expect(await board.ink(395, 295, 2)).toBe(0);
  });

  test("Cylinder: upright, filling the box, with the front edge of its top", async ({ board }) => {
    expect(await shape(board, "Cylinder", 200, 200, 300, 400)).toMatchObject({ shape: "cylinder", x: 200, y: 200, w: 100, h: 200 });
    // The sides, the top and the bottom of the box are touched.
    for (const [x, y] of [[200, 300], [300, 300], [250, 200], [250, 400]] as const) expect(await board.ink(x, y)).toBeGreaterThan(100);
    // The top's front edge crosses the middle line below the top.
    let front = 0;
    for (let y = 205; y < 260; y++) if ((await board.ink(250, y, 0)) > 100) front++;
    expect(front).toBeGreaterThan(0);
  });

  test("Rounded box and cloud stay in their box", { tag: "@regression" }, async ({ board }) => {
    expect(await shape(board, "Rounded box", 200, 200, 400, 300)).toMatchObject({ shape: "rect", radius: 16 });
    expect(await board.ink(300, 200)).toBeGreaterThan(100);
    expect(await board.ink(201, 201, 1)).toBe(0);
    expect(await shape(board, "Cloud", 500, 200, 700, 320)).toMatchObject({ shape: "cloud" });
    expect(await board.ink(600, 260, 20)).toBe(0);
    expect(await board.ink(600, 205, 6)).toBeGreaterThan(100);
  });

  test("Square diamond: Shift gives a 120 by 120 box", async ({ board, page }) => {
    await board.chooseShape("Diamond");
    await page.keyboard.down("Shift");
    await board.drag([[200, 200], [320, 280]]);
    await page.keyboard.up("Shift");
    expect((await board.objects())[0]).toMatchObject({ shape: "diamond", x: 200, y: 200, w: 120, h: 120 });
  });
});

test.describe("Choose the shape", () => {
  test("Pick the cloud: the cloud in the shape row is pressed, the button shows a cloud and the tool draws one", async ({ board }) => {
    await board.press("p");
    await board.chooseShape("Cloud");
    await expect(board.toolRow("Shapes").getByRole("button", { name: "Cloud", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(board.toolRow("Shapes").getByRole("button", { name: "Rectangle", exact: true })).toHaveAttribute("aria-pressed", "false");
    expect(await board.tool()).toBe("Shape");
    expect(await board.tip(board.button("Shape"))).toBe("Shape [R] Cloud");
    await board.drag([[200, 200], [400, 320]]);
    expect((await board.objects())[0]).toMatchObject({ type: "shape", shape: "cloud" });
  });

  test("The chooser does not draw: a click on the diamond in the row picks it and draws nothing", async ({ board }) => {
    await board.press("r");
    await board.toolRow("Shapes").getByRole("button", { name: "Diamond", exact: true }).click();
    await board.frame();
    expect(await board.tool()).toBe("Shape");
    expect(await board.tip(board.button("Shape"))).toBe("Shape [R] Diamond");
    expect(await board.objects()).toEqual([]);
  });

  test("The shape tool active: the inspector shows the six shapes", async ({ board }) => {
    await board.press("r");
    for (const name of ["Rectangle", "Ellipse", "Diamond", "Rounded box", "Cylinder", "Cloud"]) await expect(await board.style(name)).toBeVisible();
    await expect(await board.style("Rectangle")).toHaveAttribute("aria-pressed", "true");
    await (await board.style("Cylinder")).click();
    expect(await board.tip(board.button("Shape"))).toBe("Shape [R] Cylinder");
  });
});

test.describe("Change a shape's kind", () => {
  test("Rectangle to diamond: the box, the text and the stuck arrow stay; undo brings the rectangle back", async ({ board, page }) => {
    await board.press("r");
    await board.drag([[300, 300], [500, 400]]);
    await board.press("v");
    await page.mouse.dblclick(400, 350);
    await page.keyboard.type("ok?");
    await board.press("Escape");
    await board.press("a");
    await board.drag([[800, 350], [500, 350]]);
    const [rect] = await board.objects();
    await board.press("v");
    await board.click(300, 350);
    await board.quickBar().getByRole("button", { name: "Shape", exact: true }).click();
    await page.getByRole("menuitemradio", { name: "Diamond" }).click();
    await board.frame();
    const [diamond, arrow] = await board.objects();
    expect(diamond).toMatchObject({ id: rect.id, shape: "diamond", x: 300, y: 300, w: 200, h: 100, text: "ok?" });
    expect(arrow).toMatchObject({ end: { id: rect.id }, x2: 500, y2: 350 });
    // The change is the shape tool's chosen shape now.
    expect(await board.tip(board.button("Shape"))).toBe("Shape [R] Diamond");
    await board.press("Control+z");
    expect((await board.objects())[0]).toMatchObject({ shape: "rect", text: "ok?" });
  });

  test("Undo a change of kind: a cloud made from a rectangle turns back", async ({ board }) => {
    await board.press("r");
    await board.drag([[300, 300], [500, 400]]);
    await board.press("v");
    await board.click(300, 350);
    await (await board.style("Cloud")).click();
    expect((await board.objects())[0]).toMatchObject({ shape: "cloud" });
    await board.press("Control+z");
    expect(await board.objects()).toEqual([expect.objectContaining({ shape: "rect" })]);
  });
});

test.describe("Fill and outline", () => {
  test("Pick a fill: the next rectangle is filled light blue", async ({ board }) => {
    await board.press("r");
    await expect(await board.style("No fill")).toHaveAttribute("aria-pressed", "true");
    await expect(await board.style("Solid")).toHaveAttribute("aria-pressed", "true");
    await (await board.style("Light blue")).click();
    await board.drag([[200, 200], [400, 300]]);
    expect((await board.objects())[0]).toMatchObject({ fill: LIGHT_BLUE });
    expect(await board.colorAt(300, 250, 0)).toBe(LIGHT_BLUE);
  });

  test("inside a filled diamond the fill shows, outside its outline nothing", { tag: "@regression" }, async ({ board }) => {
    await board.press("r");
    await (await board.style("Light blue")).click();
    await shape(board, "Diamond", 200, 200, 400, 300);
    expect(await board.colorAt(300, 250, 0)).toBe(LIGHT_BLUE);
    expect(await board.colorAt(250, 230, 0)).toBe(LIGHT_BLUE);
    expect(await board.ink(210, 210, 2)).toBe(0);
  });

  test("the preview while dragging shows the fill", { tag: "@regression" }, async ({ board, page }) => {
    await board.press("r");
    await (await board.style("Light blue")).click();
    await page.mouse.move(200, 200);
    await page.mouse.down();
    await page.mouse.move(400, 300, { steps: 3 });
    await board.frame();
    expect(await board.colorAt(300, 250, 0)).toBe(LIGHT_BLUE);
    await page.mouse.up();
  });

  test("Dashed ellipse: the outline has gaps", async ({ board }) => {
    await board.press("o");
    await (await board.style("Dashed")).click();
    await board.drag([[300, 300], [600, 450]]);
    expect((await board.objects())[0]).toMatchObject({ shape: "ellipse", outline: "dashed" });
    let ink = 0;
    let gaps = 0;
    for (let x = 400; x <= 500; x++) {
      const t = (x - 450) / 150;
      const y = 375 - 75 * Math.sqrt(1 - t * t);
      if ((await board.ink(x, y, 0)) > 100) ink++;
      else gaps++;
    }
    expect(ink).toBeGreaterThan(20);
    expect(gaps).toBeGreaterThan(20);
  });

  test("A fill from elsewhere: a transparent blue shows, none of the six fills looks selected, and the inspector names it", async ({ board }) => {
    const file = { malzeit: 3, objects: [{ id: "a", type: "shape", shape: "rect", x: 0, y: 0, w: 200, h: 100, color: "#1e1e1e", width: 3, fill: "#1971c240" }] };
    await openFile(board, "fill.malzeit", JSON.stringify(file));
    const { x, y, zoom } = await board.view();
    const sx = (100 - x) * zoom;
    const sy = (50 - y) * zoom;
    const alpha = await board.ink(sx, sy, 0);
    expect(alpha).toBeGreaterThan(40);
    expect(alpha).toBeLessThan(100);
    // The canvas keeps colours premultiplied, so they come back a little off.
    const rgb = (await board.colorAt(sx, sy, 0)).match(/[0-9a-f]{2}/g)!.map((v) => parseInt(v, 16));
    [0x19, 0x71, 0xc2].forEach((v, i) => expect(Math.abs(rgb[i] - v)).toBeLessThan(6));
    await board.press("Control+a");
    const fills = (await board.setting("group", "Fill")).getByRole("button");
    await expect(fills).toHaveCount(6);
    for (const pressed of await fills.evaluateAll((els) => els.map((el) => el.getAttribute("aria-pressed")))) expect(pressed).toBe("false");
    await expect(board.inspectorRow("Fill")).toHaveAttribute("aria-label", "Fill: #1971c240");
  });

  test("Fill stays for the next shape: also through another tool", async ({ board }) => {
    await board.press("r");
    await (await board.style("Light green")).click();
    await shape(board, "Diamond", 200, 200, 400, 300);
    await board.press("p");
    await board.press("o");
    await board.drag([[500, 200], [700, 300]]);
    expect((await board.objects()).map((o) => [o.shape, o.fill])).toEqual([["diamond", LIGHT_GREEN], ["ellipse", LIGHT_GREEN]]);
  });

  test("Fill a selection: the shapes change, the stroke does not, in one step", async ({ board }) => {
    await board.press("r");
    await board.drag([[200, 200], [300, 300]]);
    await shape(board, "Cylinder", 400, 200, 500, 300);
    await board.press("p");
    await board.drag([[600, 200], [700, 250], [650, 300]]);
    const before = await board.objects();
    await board.press("Control+a");
    await (await board.style("Light orange")).click();
    await (await board.style("Dotted")).click();
    const after = await board.objects();
    expect(after[0]).toMatchObject({ shape: "rect", fill: "#ffe8cc", outline: "dotted" });
    expect(after[1]).toMatchObject({ shape: "cylinder", fill: "#ffe8cc", outline: "dotted" });
    expect(after[2]).toEqual(before[2]);
    // Both are the style for new shapes now.
    await board.press("Escape");
    await board.press("r");
    await expect(await board.style("Light orange")).toHaveAttribute("aria-pressed", "true");
    await expect(await board.style("Dotted")).toHaveAttribute("aria-pressed", "true");
  });

  test("No fill takes the fill away again", { tag: "@regression" }, async ({ board }) => {
    await board.press("r");
    await (await board.style("Light grey")).click();
    await board.drag([[200, 200], [400, 300]]);
    expect(await board.colorAt(300, 250, 0)).toBe(LIGHT_GREY);
    await board.press("v");
    await board.click(200, 250);
    await (await board.style("No fill")).click();
    await board.frame();
    expect((await board.objects())[0].fill).toBeUndefined();
    expect(await board.ink(300, 250, 0)).toBe(0);
  });
});
