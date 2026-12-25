// flowchart-conversion, and where the quick bar and the inspector have it.
import { Board, expect, test, type BoardObject } from "./fixtures";
import { openFile } from "./files";

const PLAIN = "flowchart LR\n  A[Start] --> B[End]";
type Any = BoardObject & Record<string, any>;

/** Opens a board with one diagram of `source`, drawn and selected. */
async function open(board: Board, source: string, [w, h] = [400, 300], answer?: "Replace"): Promise<void> {
  await openFile(board, "b.malzeit", JSON.stringify({ malzeit: 1, objects: [{ id: "d", type: "mermaid", x: 100, y: 150, w, h, source }] }), answer ? { answer } : {});
  await expect.poll(() => board.page.evaluate(() => (window as unknown as { malzeit: { diagramState(id: string): string } }).malzeit.diagramState("d"))).toBe("drawn");
  await board.press("v");
  await board.press("Control+a");
}

async function openMore(board: Board): Promise<void> {
  await board.quickBar().getByRole("button", { name: "More", exact: true }).click();
}

const item = (board: Board) => board.page.getByRole("menuitem", { name: "Convert to shapes", exact: true });

/** Converts `source` and gives what came of it, without the diagram. */
async function convert(board: Board, source: string, size?: [number, number], answer?: "Replace"): Promise<Any[]> {
  await open(board, source, size, answer);
  await openMore(board);
  await item(board).click();
  await expect.poll(async () => (await board.objects()).length).toBeGreaterThan(1);
  await board.frame();
  return ((await board.objects()) as Any[]).filter((o) => o.id !== "d");
}

const byText = (objects: Any[], text: string) => objects.find((o) => o.text === text)!;
const notice = (board: Board) => board.page.getByRole("alert");

test("A flowchart becomes shapes; Nothing to tell: two shapes and a connector beside the diagram, all selected, no message", async ({ board }) => {
  const made = await convert(board, PLAIN);
  expect(made.map((o) => o.type).sort()).toEqual(["connector", "shape", "shape"]);
  const [a, b, line] = [byText(made, "Start"), byText(made, "End"), made.find((o) => o.type === "connector")!];
  expect(line).toMatchObject({ start: { id: a.id }, end: { id: b.id }, endHead: "arrow" });
  expect(a.x).toBeGreaterThanOrEqual(500);
  expect(b.x).toBeGreaterThan(a.x + a.w);
  expect((await board.selection()).sort()).toEqual(made.map((o) => o.id).sort());
  expect(made.some((o) => o.groups)).toBe(false);
  expect((await board.objects()).find((o) => o.id === "d")).toMatchObject({ x: 100, y: 150, w: 400, h: 300 });
  await expect(notice(board)).toHaveCount(0);
});

test("Undo a conversion: one step takes everything back", async ({ board }) => {
  await convert(board, PLAIN);
  await board.press("Control+z");
  expect(await board.ids()).toEqual(["d"]);
});

test("Only a flowchart is converted: a sequence diagram has no Convert to shapes", async ({ board }) => {
  await open(board, "sequenceDiagram\n  A->>B: Hi");
  await openMore(board);
  await expect(board.page.getByRole("menuitem", { name: "Edit source" })).toBeVisible();
  await expect(item(board)).toHaveCount(0);
  await board.press("Escape");
  await open(board, PLAIN);
  await openMore(board);
  await expect(item(board)).toBeVisible();
});

test("Convert from the inspector", async ({ board }) => {
  await open(board, PLAIN);
  await board.inspector().getByRole("button", { name: "Convert to shapes" }).click();
  await expect.poll(async () => (await board.objects()).length).toBe(4);
});

test("Every shape in brackets: each becomes the shape of its form", async ({ board }) => {
  const made = await convert(
    board,
    String.raw`flowchart LR
  a[a] --> b(b) --> c([c]) --> d[(d)] --> e((e))
  f(-f-) --> g{g} --> h{{h}} --> i[/i/] --> j[\j\]
  k[/k\] --> l[\l/] --> m[[m]] --> n(((n))) --> o>o]`,
  );
  expect("abcdefghijklmno".split("").map((t) => byText(made, t).shape)).toEqual([
    "rect", "rect", "rect", "cylinder", "ellipse", "ellipse", "diamond", "hexagon", "parallelogram-right", "parallelogram-left",
    "trapezoid", "trapezoid-down", "double-box", "double-circle", "flag",
  ]);
  expect(byText(made, "c")).toMatchObject({ radius: 9999 });
  expect(byText(made, "c").meaning).toBeUndefined();
  expect(made.filter((o) => o.type === "connector" && o.start && o.end)).toHaveLength(12);
});

test("A subgraph in a subgraph; An arrow to a subgraph: a frame in a frame, the box in the inner one, the arrow at the edge", async ({ board }) => {
  const made = await convert(board, "flowchart LR\n  subgraph O[Outer]\n    subgraph I[Inner]\n      A[In]\n    end\n    C[Between]\n  end\n  B[Out] --> O");
  const frames = made.filter((o) => o.type === "frame");
  expect(frames.map((f) => f.name)).toEqual(["Outer", "Inner"]);
  expect(byText(made, "In").frame).toBe(frames[1].id);
  expect(byText(made, "Between").frame).toBe(frames[0].id);
  const line = made.find((o) => o.type === "connector")!;
  expect(line.end.id).toBe(frames[0].id);
  expect([line.end.fx, line.end.fy].some((f: number) => Math.abs(f) < 1e-6 || Math.abs(f - 1) < 1e-6)).toBe(true);
  expect(frames.map((f) => f.frame)).toEqual([undefined, frames[0].id]);
  await expect(notice(board)).toHaveCount(0);
});

test("Kinds of arrows: dash, text, width and heads", async ({ board }) => {
  const made = await convert(board, "flowchart TB\n  A -.->|maybe| B\n  B ==> C\n  C --x D\n  D <--> E");
  expect(made.filter((o) => o.type === "connector").map((o) => [o.dash, o.text, o.width > 2, o.startHead, o.endHead])).toEqual([
    ["dotted", "maybe", false, undefined, "arrow"],
    [undefined, undefined, true, undefined, "arrow"],
    [undefined, undefined, false, undefined, "cross"],
    [undefined, undefined, false, "arrow", "arrow"],
  ]);
});

test("Colours from classes and styles", async ({ board }) => {
  const source = "flowchart LR\n  A[a]:::hot --> B[b]\n  classDef hot fill:#ffd8a8\n  style B fill:lightblue\n  linkStyle 0 stroke:red,stroke-width:4px";
  const made = await convert(board, source);
  expect(byText(made, "a").fill).toBe("#ffd8a8");
  expect(byText(made, "b").fill).toBe("#add8e6");
  const line = made.find((o) => o.type === "connector")!;
  expect(line.color).toBe("#ff0000");
  // The diagram is shown at another scale than Mermaid draws it at.
  expect(line.width / byText(made, "a").width).toBeCloseTo(2, 0);
});

test("A box with two colours: a gold outline and white text, and no message", async ({ board }) => {
  const [box] = await convert(board, "flowchart LR\n  A[a]\n  style A fill:navy,stroke:gold,color:white");
  expect(box).toMatchObject({ fill: "#000080", color: "#ffd700", textColor: "#ffffff" });
  await expect(board.page.getByRole("alert")).toHaveCount(0);
});

test("Dashes from styles: each becomes the nearest line, without a message", async ({ board }) => {
  const made = await convert(board, "flowchart LR\n  A[a] --> B[b]\n  style A stroke-dasharray:8 4\n  linkStyle 0 stroke-dasharray:2 2");
  expect(byText(made, "a").outline).toBe("dashed");
  expect(byText(made, "b").outline).toBeUndefined();
  expect(made.find((o) => o.type === "connector")!.dash).toBe("dotted");
  await expect(notice(board)).toHaveCount(0);
});

test("HTML in a label: it is text, and nothing is requested, a picture in a box neither", async ({ board, page }) => {
  await open(board, 'flowchart LR\n  A["one<br>&lt;img src=x&gt; <b>two</b>"]\n  B@{ img: "/picture-x", label: "pic", w: 60, h: 60 }');
  const requests: string[] = [];
  page.on("request", (r) => {
    if (/x$/.test(r.url())) requests.push(r.url());
  });
  await openMore(board);
  await item(board).click();
  await expect.poll(async () => (await board.objects()).length).toBe(3);
  expect(((await board.objects()) as Any[])[1].text).toBe("one\n<img src=x> two");
  await expect(notice(board)).toContainText("Left out: pictures.");
  expect(requests).toEqual([]);
  await expect(page.locator("img[src=x]")).toHaveCount(0);
});

test("Told what was left out: links, icons and the nearest shape in one message", async ({ board }) => {
  await convert(board, 'flowchart LR\n  A[fa:fa-car Drive] --> B@{ shape: bolt, label: "Zap" }\n  click A "https://example.com"');
  await expect(notice(board)).toHaveCount(1);
  await expect(notice(board)).toContainText("1 box took the nearest shape malzeit has. Left out: links, icons.");
});

test("there and back: a flowchart made into shapes and those into a flowchart keeps its boxes, arrows, texts and colours", { tag: "@regression" }, async ({ board }) => {
  const source = `flowchart TB
  square["Square"]
  round("Round")
  stadium(["Stadium"])
  cylinder[("Cylinder")]
  circle(("Circle"))
  ellipse(-"Ellipse"-)
  subgraph inner ["Inner"]
    diamond{"Diamond?"}
    hexagon{{"Hexagon"}}
    leanRight[/"Lean right"/]
    leanLeft[\\"Lean left"\\]
  end
  trapezoid[/"Trapezoid"\\]
  inverse[\\"Inverse"/]
  double[["Double"]]
  rings((("Rings")))
  flag>"Flag"]
  square -->|"yes & no"| round
  round ==> stadium
  stadium -.-> cylinder
  cylinder --- circle
  circle --x ellipse
  ellipse --o diamond
  diamond <--> hexagon
  hexagon --> leanRight
  leanRight --> leanLeft
  leanLeft --> trapezoid
  trapezoid --> inverse
  inverse --> double
  double --> rings
  rings --> flag
  inner --> flag
  style square fill:#ffd8a8,stroke:#e03131,color:#e03131
  style round fill:#1971c2,stroke:#1e1e1e,color:#ffffff
  style stadium fill:#ffffff,stroke:#e03131
  linkStyle 1 stroke:#e03131,color:#e03131`;
  /** The source that the shapes of the diagram `from` give. */
  const back = async (from: string, size: [number, number], answer?: "Replace"): Promise<string> => {
    await convert(board, from, size, answer);
    await openMore(board);
    await board.page.getByRole("menuitem", { name: "Convert to Mermaid", exact: true }).click();
    const sources = async () => (await board.objects()).filter((o) => o.type === "mermaid").map((o) => o.source as string);
    await expect.poll(async () => (await sources()).length).toBe(2);
    return (await sources())[1];
  };
  const lines = (s: string) => s.split("\n").map((l) => l.trim()).sort();
  // At about the size Mermaid draws it, and larger.
  const first = await back(source, [700, 1900]);
  expect(lines(first)).toEqual(lines(source));
  expect(lines(await back(first, [1400, 3800], "Replace"))).toEqual(lines(first));
});

test("Signs in a label: a box, an arrow and a subgraph have the signs Mermaid drew", async ({ board }) => {
  const made = await convert(board, "flowchart LR\n  subgraph s [#sect; 1]\n    A[x #copy; y] -->|a &mdash; b| B[#nope; #8594;]\n  end");
  expect(made.find((o) => o.type === "frame")!.name).toBe("§ 1");
  expect(made.find((o) => o.type === "connector")!.text).toBe("a — b");
  expect(made.filter((o) => o.type === "shape").map((o) => o.text)).toEqual(["x © y", "#nope; →"]);
});
