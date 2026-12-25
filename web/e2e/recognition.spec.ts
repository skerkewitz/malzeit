// Live shape recognition: the switch, which strokes become which shape, arrows from two
// strokes, sticking ends and undo (shape-recognition spec).
import { expect, test, type Board, type BoardObject, kindOf } from "./fixtures";
import { openFile } from "./files";

/** Corner points with a little wobble between them, as a mouse draws them. */
function wobbly(corners: [number, number][], seed = 1): [number, number][] {
  let s = seed;
  const r = () => {
    s = (s * 1664525 + 1013904223) % 2 ** 32;
    return (s / 2 ** 32) * 2 - 1;
  };
  const out: [number, number][] = [corners[0]];
  for (let i = 1; i < corners.length; i++) {
    const [ax, ay] = corners[i - 1];
    const [bx, by] = corners[i];
    for (const t of [0.25, 0.5, 0.75]) out.push([ax + (bx - ax) * t + r() * 2, ay + (by - ay) * t + r() * 2]);
    out.push(corners[i]);
  }
  return out;
}

function circle(cx: number, cy: number, rx: number, ry: number): [number, number][] {
  const out: [number, number][] = [];
  for (let k = 0; k <= 36; k++) out.push([cx + rx * Math.cos((k * Math.PI) / 18), cy + ry * Math.sin((k * Math.PI) / 18)]);
  return out;
}

const BOX: [number, number][] = [[200, 200], [400, 200], [400, 330], [200, 330], [200, 204]];

async function switchOn(board: Board): Promise<void> {
  await board.button("Recognise shapes").click();
  await expect(board.button("Recognise shapes")).toHaveAttribute("aria-pressed", "true");
}

async function types(board: Board): Promise<string[]> {
  return (await board.objects()).map(kindOf);
}

async function only(board: Board): Promise<BoardObject> {
  const objects = await board.objects();
  expect(objects).toHaveLength(1);
  return objects[0];
}

test.describe("the switch", () => {
  test("Off at first: a rough box stays a stroke", async ({ board }) => {
    await expect(board.button("Recognise shapes")).toHaveAttribute("aria-pressed", "false");
    await board.drag(wobbly(BOX), { steps: 6 });
    expect(await types(board)).toEqual(["stroke"]);
  });

  test("Switched on: it looks pressed and the pen stays active", async ({ board }) => {
    await switchOn(board);
    expect(await board.tool()).toBe("Pen");
  });

  test("Kept for the next visit", async ({ board, page }) => {
    await switchOn(board);
    await page.reload();
    await board.frame();
    await expect(board.button("Recognise shapes")).toHaveAttribute("aria-pressed", "true");
    await board.button("Recognise shapes").click();
    await page.reload();
    await board.frame();
    await expect(board.button("Recognise shapes")).toHaveAttribute("aria-pressed", "false");
  });
});

test.describe("strokes become shapes", () => {
  test.beforeEach(async ({ board }) => {
    await switchOn(board);
  });

  test("A rough box: a rectangle of the box it spans, in the stroke's colour and width", async ({ board }) => {
    await (await board.style("Blue")).click();
    await board.width(6);
    await board.drag(wobbly(BOX), { steps: 6 });
    const rect = await only(board);
    expect(rect).toMatchObject({ type: "shape", shape: "rect", color: "#1971c2" });
    expect(rect).not.toHaveProperty("fill");
    expect(rect.x as number).toBeCloseTo(200, -1);
    expect(rect.y as number).toBeCloseTo(200, -1);
    expect(rect.w as number).toBeCloseTo(200, -1);
    expect(rect.h as number).toBeCloseTo(130, -1);
    expect(rect.width as number).toBeGreaterThan(3);
  });

  test("A box while a fill is chosen: the rectangle has no fill", async ({ board }) => {
    await board.press("r");
    await (await board.style("Light blue")).click();
    await board.press("p");
    await board.drag(wobbly(BOX), { steps: 6 });
    const rect = await only(board);
    expect(rect).toMatchObject({ type: "shape", shape: "rect" });
    expect(rect).not.toHaveProperty("fill");
  });

  test("A wobbly circle: an ellipse filling the box it spans", async ({ board }) => {
    await board.drag(wobbly(circle(400, 400, 120, 80)), { steps: 2 });
    const ellipse = await only(board);
    expect(ellipse).toMatchObject({ type: "shape", shape: "ellipse" });
    expect(ellipse.w as number).toBeCloseTo(240, -1);
    expect(ellipse.h as number).toBeCloseTo(160, -1);
  });

  test("A straight-ish line: a line between its ends", async ({ board }) => {
    await board.drag(wobbly([[150, 300], [600, 340]]), { steps: 8 });
    const line = await only(board);
    expect(kindOf(line)).toBe("line");
    if (line.type !== "connector") return;
    expect(line.x1).toBeCloseTo(150, -1);
    expect(line.x2).toBeCloseTo(600, -1);
  });

  test("An arrow in one stroke: from the line's start to the head", async ({ board }) => {
    await board.drag([[150, 300], [550, 300], [520, 280], [550, 300], [520, 322]], { steps: 10 });
    const arrow = await only(board);
    expect(kindOf(arrow)).toBe("arrow");
    if (arrow.type !== "connector") return;
    expect(arrow.x1).toBeCloseTo(150, -1);
    expect(arrow.x2).toBeCloseTo(550, -1);
  });

  test("A scribble: a written word stays strokes", async ({ board }) => {
    await board.drag([[200, 340], [200, 300], [220, 290], [240, 300], [240, 340], [240, 300], [260, 290], [280, 300], [280, 340]], { steps: 3 });
    await board.drag([[300, 340], [330, 290], [360, 340], [390, 290]], { steps: 3 });
    expect(await types(board)).toEqual(["stroke", "stroke"]);
  });

  test("A small o: it stays as drawn", async ({ board }) => {
    await board.drag(circle(300, 300, 7, 8), { steps: 1 });
    expect(await types(board)).toEqual(["stroke"]);
  });

  test("A dot: it stays a dot", async ({ board }) => {
    await board.click(300, 300);
    expect(await types(board)).toEqual(["stroke"]);
  });

  test("A tilted box: it becomes one line through its corners, not a rectangle", async ({ board }) => {
    const a = Math.PI / 6;
    const tilt = ([x, y]: [number, number]): [number, number] => [400 + (x - 300) * Math.cos(a) - (y - 265) * Math.sin(a), 300 + (x - 300) * Math.sin(a) + (y - 265) * Math.cos(a)];
    await board.drag(wobbly(BOX.map(tilt)), { steps: 6 });
    const line = await only(board);
    expect(kindOf(line)).toBe("line");
    expect((line as BoardObject & { via: unknown[] }).via).toHaveLength(3);
  });

  test("A sloppy open box: one line of four straight segments, with the gap left open", async ({ board }) => {
    const corners: [number, number][] = [[260, 200], [450, 255], [395, 410], [175, 360], [215, 250]];
    await board.drag(wobbly(corners), { steps: 6 });
    const line = (await only(board)) as BoardObject & { x1: number; y1: number; x2: number; y2: number; via: { t: number; dx: number; dy: number }[] };
    expect(kindOf(line)).toBe("line");
    const points = [[line.x1, line.y1], ...line.via.map((v) => [line.x1 + v.t * (line.x2 - line.x1) + v.dx, line.y1 + v.t * (line.y2 - line.y1) + v.dy]), [line.x2, line.y2]];
    expect(points).toHaveLength(5);
    points.forEach(([x, y], i) => expect(Math.hypot(x - corners[i][0], y - corners[i][1]), `point ${i}`).toBeLessThan(10));
    // The gap between the end and the start stays open.
    await board.frame();
    expect(await board.ink(235, 222, 3)).toBe(0);
  });

  test("An L: one line with a sharp corner where it turned", async ({ board }) => {
    await board.drag(wobbly([[200, 200], [200, 400], [450, 400]]), { steps: 6 });
    const line = (await only(board)) as BoardObject & { via: unknown[] };
    expect(kindOf(line)).toBe("line");
    expect(line.via).toHaveLength(1);
    await board.frame();
    expect(await board.ink(201, 399, 2)).toBeGreaterThan(100);
  });

  test("A tick: a small V stays as drawn", async ({ board }) => {
    await board.drag([[300, 300], [312, 315], [340, 280]], { steps: 6 });
    expect(await types(board)).toEqual(["stroke"]);
  });

  test("A curved run: straight and then round in an arc, it stays as drawn", async ({ board }) => {
    const arc: [number, number][] = [];
    for (let k = 0; k <= 18; k++) arc.push([400 + 100 * Math.sin((k * Math.PI) / 18), 300 - 100 * Math.cos((k * Math.PI) / 18)]);
    await board.drag([[200, 200], ...arc], { steps: 4 });
    expect(await types(board)).toEqual(["stroke"]);
  });

  test("Head on an L: one arrow that keeps the corner, pointing right, and no stroke", async ({ board }) => {
    await board.drag(wobbly([[200, 200], [200, 400], [450, 400]]), { steps: 6 });
    expect(await types(board)).toEqual(["line"]);
    await board.drag([[420, 380], [451, 401], [420, 422]], { steps: 6 });
    const arrow = (await only(board)) as BoardObject & { x2: number; via: unknown[] };
    expect(kindOf(arrow)).toBe("arrow");
    expect(arrow.x2).toBeCloseTo(450, -1);
    expect(arrow.via).toHaveLength(1);
  });

  test("Stop short of a box: both ends of the line go onto the points and stick", async ({ board }) => {
    for (const x of [200, 600]) {
      await board.press("r");
      await board.drag([[x, 300], [x + 100, 400]]);
    }
    await board.press("p");
    await board.drag([[308, 353], [592, 347]], { steps: 10 });
    const [a, b, line] = await board.objects();
    expect(line).toMatchObject({ x1: 300, y1: 350, x2: 600, y2: 350, start: { id: a.id, fx: 1, fy: 0.5 }, end: { id: b.id, fx: 0, fy: 0.5 } });
  });

  test("Arrow between two notes: the ends stick, and moving a note moves its end", async ({ board }) => {
    for (const x of [250, 750]) {
      await board.press("n");
      await board.click(x, 400);
      await board.press("Escape");
    }
    await board.press("p");
    await board.drag([[250, 400], [750, 400], [720, 380], [750, 400], [720, 422]], { steps: 10 });
    const arrow = (await board.objects()).find((o) => kindOf(o) === "arrow");
    expect(arrow).toBeDefined();
    if (arrow?.type !== "connector") return;
    expect(arrow.start).toBeDefined();
    expect(arrow.end).toBeDefined();
    const end = arrow.end as { id: string };
    const target = (await board.objects()).find((o) => o.type === "note" && o.id === end.id);
    expect(target).toBeDefined();
    await board.press("v");
    await board.drag([[750, 330], [750, 530]]);
    const moved = (await board.objects()).find((o) => o.id === arrow.id);
    if (moved?.type !== "connector") throw new Error("the arrow is gone");
    expect(moved.y2).toBeCloseTo((arrow.y2 as number) + 200, 0);
  });
});

test.describe("arrows from two strokes", () => {
  test.beforeEach(async ({ board }) => {
    await switchOn(board);
    await board.drag([[200, 400], [600, 400]], { steps: 10 });
    expect(await types(board)).toEqual(["line"]);
  });

  test("Head drawn second: one arrow pointing right, and no stroke", async ({ board }) => {
    await board.drag([[570, 380], [601, 401], [570, 422]], { steps: 6 });
    const arrow = await only(board);
    expect(kindOf(arrow)).toBe("arrow");
    if (arrow.type !== "connector") return;
    expect(arrow.x2).toBeCloseTo(600, -1);
  });

  test("Head at the start: the arrow points at that end", async ({ board }) => {
    await board.drag([[230, 380], [199, 401], [230, 422]], { steps: 6 });
    const arrow = await only(board);
    expect(kindOf(arrow)).toBe("arrow");
    if (arrow.type !== "connector") return;
    expect(arrow.x2).toBeCloseTo(200, -1);
    expect(arrow.x1).toBeCloseTo(600, -1);
  });

  test("Something else in between: the line stays a line and the head stays a stroke", async ({ board }) => {
    await board.press("r");
    await board.drag([[200, 200], [300, 300]]);
    await board.press("p");
    await board.drag([[570, 380], [601, 401], [570, 422]], { steps: 6 });
    expect(await types(board)).toEqual(["line", "rect", "stroke"]);
  });
});

test.describe("undo a recognition", () => {
  test("Keep the stroke after all: Ctrl+Z gives back the stroke, a second removes it", async ({ board }) => {
    await switchOn(board);
    await board.drag(wobbly(BOX), { steps: 6 });
    expect(await types(board)).toEqual(["rect"]);
    await board.press("Control+z");
    expect(await types(board)).toEqual(["stroke"]);
    await board.press("Control+z");
    expect(await types(board)).toEqual([]);
  });

  test("Undo a two-stroke arrow: the line and the head stroke come back", async ({ board }) => {
    await switchOn(board);
    await board.drag([[200, 400], [600, 400]], { steps: 10 });
    await board.drag([[570, 380], [601, 401], [570, 422]], { steps: 6 });
    expect(await types(board)).toEqual(["arrow"]);
    await board.press("Control+z");
    expect(await types(board)).toEqual(["line", "stroke"]);
  });
});

test.describe("tidy up", () => {
  const inspector = (board: Board) => board.page.getByRole("complementary", { name: "Inspector" });

  /** A box, a circle and a written word, drawn with live recognition off. */
  async function sketch(board: Board): Promise<void> {
    await board.drag(wobbly(BOX), { steps: 6 });
    await board.drag(wobbly(circle(650, 300, 90, 70)), { steps: 2 });
    await board.drag([[200, 540], [200, 500], [220, 490], [240, 500], [240, 540], [240, 500], [260, 490], [280, 500], [280, 540]], { steps: 3 });
    expect(await types(board)).toEqual(["stroke", "stroke", "stroke"]);
  }

  test("Strokes selected: the inspector offers Tidy up", async ({ board }) => {
    await board.drag(wobbly(BOX), { steps: 6 });
    await board.drag([[500, 500], [560, 540]], { steps: 4 });
    await board.press("n");
    await board.click(800, 600);
    await board.press("Escape");
    await board.press("v");
    await board.press("Control+a");
    await expect(inspector(board).getByRole("button", { name: "Tidy up" })).toBeVisible();
  });

  test("Strokes and a diagram selected: Tidy up shows with the looks, and leaves the diagram", async ({ board }) => {
    const box = { id: "box", type: "stroke", points: wobbly(BOX).flat(), color: "#1e1e1e", width: 3 };
    const diagram = { id: "m", type: "mermaid", x: 600, y: 300, w: 200, h: 100, source: "flowchart LR\n  A --> B" };
    await openFile(board, "b.malzeit", JSON.stringify({ malzeit: 1, objects: [box, diagram] }));
    await expect.poll(() => types(board)).toEqual(["stroke", "mermaid"]);
    await board.press("v");
    await board.press("Control+a");
    await expect(inspector(board).getByRole("group", { name: "Look" })).toBeVisible();
    await inspector(board).getByRole("button", { name: "Tidy up" }).click();
    expect(await types(board)).toEqual(["rect", "mermaid"]);
  });

  test("Tidy up a sketch: the box and circle become shapes, the word stays, all selected", async ({ board }) => {
    await sketch(board);
    await board.press("v");
    await board.press("Control+a");
    await inspector(board).getByRole("button", { name: "Tidy up" }).click();
    await board.frame();
    const objects = await board.objects();
    expect(objects.map(kindOf)).toEqual(["rect", "ellipse", "stroke"]);
    expect(await board.selection()).toEqual(objects.map((o) => o.id));
  });

  test("Tidy up a line to a box: its end goes onto the point and sticks", async ({ board }) => {
    await board.press("r");
    await board.drag([[600, 300], [700, 400]]);
    await board.press("p");
    await board.drag([[200, 353], [592, 347]], { steps: 10 });
    await board.press("v");
    await board.press("Control+a");
    await inspector(board).getByRole("button", { name: "Tidy up" }).click();
    await board.frame();
    const [box, line] = await board.objects();
    expect(kindOf(line)).toBe("line");
    expect(line).toMatchObject({ x2: 600, y2: 350, end: { id: box.id, fx: 0, fy: 0.5 } });
    expect(line).not.toHaveProperty("start");
  });

  test("Undo a tidy up: every stroke is back as drawn", async ({ board }) => {
    await sketch(board);
    const drawn = await board.objects();
    await board.press("v");
    await board.press("Control+a");
    await inspector(board).getByRole("button", { name: "Tidy up" }).click();
    await board.press("Control+z");
    expect(await board.objects()).toEqual(drawn);
  });

  test("Nothing to tidy: the board does not change and malzeit says so", async ({ board }) => {
    await board.drag([[200, 540], [200, 500], [220, 490], [240, 500], [240, 540], [240, 500], [260, 490], [280, 500], [280, 540]], { steps: 3 });
    const drawn = await board.objects();
    await board.press("v");
    await board.press("Control+a");
    await inspector(board).getByRole("button", { name: "Tidy up" }).click();
    await expect(inspector(board).getByRole("status")).toHaveText("No shape found.");
    expect(await board.objects()).toEqual(drawn);
    await expect(board.history("Undo")).toBeEnabled();
    await board.press("Control+z");
    expect(await board.objects()).toEqual([]);
  });
});
