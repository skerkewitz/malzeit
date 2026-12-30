import { parseMindmap } from "@mermaid-js/diagram-mindmap/language";
import { describe, expect, it } from "vitest";
import { addChild, addSibling, mindmapNodes, moveUnder, remove, rename, reorder, setShape, type Edit, type MindmapShape } from "../src/engine/mindmap";

const SHAPES: MindmapShape[] = ["default", "rect", "rounded", "circle", "hexagon", "cloud", "bang"];
const MAP = "mindmap\n  root((malzeit))\n    Draw\n      Pen\n      :::urgent\n      ::icon(fa fa-pen)\n    %% about the notes\n    Notes\n    b[A box]";

/** Each node as "parent:label". */
const tree = (source: string) => mindmapNodes(source).map((n) => `${n.parent}:${n.label}`);
const selected = ({ source, select }: Edit) => mindmapNodes(source)[select].label;

describe("adding nodes", () => {
  it("adds a sub-node after the last one, with its indentation", () => {
    const next = addChild(MAP, 1, "Ink");
    expect(next.source).toBe(MAP.replace("fa-pen)\n", "fa-pen)\n      Ink\n"));
    expect(selected(next)).toBe("Ink");
    expect(addChild(MAP, 3, "Yellow").source).toBe(MAP.replace("Notes\n", "Notes\n      Yellow\n"));
    expect(tree(addChild(MAP, 0, "Last").source).at(-1)).toBe("0:Last");
  });

  it("adds a sibling after the whole branch, on the root a sub-node", () => {
    const next = addSibling(MAP, 1, "New");
    expect(tree(next.source)).toEqual(["-1:malzeit", "0:Draw", "1:Pen", "0:New", "0:Notes", "0:A box"]);
    expect(selected(next)).toBe("New");
    expect(selected(addSibling(MAP, 4, "End"))).toBe("End");
    expect(addSibling(MAP, 0, "New")).toEqual(addChild(MAP, 0, "New"));
  });

  it("gives the new node the shape of the sibling before it", () => {
    expect(addSibling(MAP, 4, "New").source).toBe(`${MAP}\n    [New]`);
    expect(addChild(MAP, 0, "New").source).toBe(`${MAP}\n    [New]`);
    expect(addChild(MAP, 4, "New").source).toBe(`${MAP}\n      New`);
  });

  it("writes a name that is still empty as an ellipsis", () => {
    expect(selected(addChild(MAP, 1, ""))).toBe("…");
  });
});

describe("naming", () => {
  it("takes any text and keeps the shape", () => {
    const texts = ["a (b) [c] {d}", 'say "hi"', "C#", "#40; raw", "&amp; raw", "&#40; raw", "100%% sure", ":::x", "::icon(x)", "mindmap", "ünï 😀", "a: b; c", "`x`", "<b>x</b>", "---", "%% no", "*a* **b**", "_a_ b_c", "- a", "C:\\temp", "\\\\server\\x", "~~x~~", "[t](https://x.yz)", "2*3*4", "**a** 2*3*4"];
    for (const text of texts)
      for (const i of [0, 1, 4]) {
        const next = rename(MAP, i, text);
        expect(mindmapNodes(next)[i]).toMatchObject({ label: text, shape: mindmapNodes(MAP)[i].shape });
        expect(mindmapNodes(next)).toHaveLength(5);
      }
  });

  it("escapes only what Mermaid would not show as it is", () => {
    expect(rename("mindmap\n  r", 0, "snake_case C# 100% a-b :) Q&A 1. x")).toBe("mindmap\n  snake_case C# 100% a-b :#41; Q&A 1. x");
    expect(rename("mindmap\n  r", 0, "_a_ *b*")).toBe("mindmap\n  _a_ *b*");
    expect(rename("mindmap\n  r", 0, "2*3*4 *x ä_ö_ü")).toBe("mindmap\n  2#42;3#42;4 #42;x ä#95;ö#95;ü");
  });

  // As typed, as written into the source, and as the source opens again when that differs.
  const MARKED: [string, string, string?][] = [
    ["**d**", "**d**"],
    ["__d__ and _e_", "__d__ and _e_"],
    ["***d*** `npm ci`.", "***d*** `npm ci`."],
    ["*a **b** c*", "*a **b** c*"],
    ["***a** b*", "***a** b*"],
    ["**a (b) c**", "**a #40;b#41; c**"],
    ["\\*new\\*", "#42;new#42;"],
    ["\\*new*", "#42;new#42;", "\\*new\\*"],
    ["a \\* b", "a #42; b", "a * b"],
    ["\\\\*d*", "#92;*d*"],
    ["\\`c\\`", "#96;c#96;"],
    ["`f(x)` *y*", "#96;f#40;x#41;#96; *y*"],
    ["`f(*x*)`", "#96;f#40;#42;x#42;#41;#96;"],
    ["`a*b*c\\`", "`a*b*c\\`"],
    ["`C:\\new`", "#96;C:#92;new#96;"],
    ["a**b**c", "a#42;#42;b#42;#42;c"],
    ["**d", "#42;#42;d"],
    ["***a**", "#42;#42;#42;a#42;#42;"],
    ["*a *b*", "#42;a *b*"],
    ["___a___", "#95;#95;#95;a#95;#95;#95;"],
    ["** a **", "#42;#42; a #42;#42;"],
  ];
  it("keeps the marks that format and writes the others as entities", () => {
    for (const [text, source, again] of MARKED) {
      expect(rename("mindmap\n  r", 0, text)).toBe(`mindmap\n  ${source}`);
      const label = mindmapNodes(`mindmap\n  ${source}`)[0].label;
      expect(label).toBe(again ?? text);
      expect(rename("mindmap\n  r", 0, label)).toBe(`mindmap\n  ${source}`);
    }
  });

  it("opens a name saved with stars so that it keeps them", () => {
    expect(tree("mindmap\n  #42;#42;d#42;#42;")).toEqual(["-1:\\*\\*d\\*\\*"]);
    expect(tree("mindmap\n  2#42;3#42;4 #45; #42;x#42;")).toEqual(["-1:2*3*4 - \\*x\\*"]);
    expect(tree("mindmap\n  a\\-b \\*c\\*")).toEqual(["-1:a-b \\*c\\*"]);
  });

  // The text between the brackets, how it opens, what the user makes of it, and how it is written then.
  it.each([
    ["one<br>two", "one two", "one two!", "one<br>two!"],
    ["one<br/>two", "one two", "one, two", "one,<br/>two"],
    ["one\\ntwo", "one two", "zero one two", "zero one\\ntwo"],
    ["x #copy; y &mdash; #8594;", "x © y — →", "x © z — →", "x #copy; z &mdash; #8594;"],
    ["#copy;#nbsp;2026", "© 2026", "© 2027", "#copy;#nbsp;2027"],
    ["&copy 2026", "© 2026", "©2026", "©2026"],
    ["#nope; a", "#nope; a", "#nope; ab", "#nope; ab"],
    ["<b>x</b> y", "<b>x</b> y", "<b>x</b> yz", "<b>x</b> yz"],
    ["2*3*4", "2*3*4", "2*3*4 = 24", "2*3*4 = 24"],
    ["2*3*4", "2*3*4", "2*3*45 *x*", "2#42;3#42;45 *x*"],
    ["\\*a\\* b", "\\*a\\* b", "\\*a\\* bc", "\\*a\\* bc"],
    ['"a (b)<br>c"', "a (b) c", "a (b) cd", '"a (b)<br>cd"'],
    ['"`**a** (b)`"', "**a** (b)", "**a** (b) `c`", '" **a** (b) `c`"'],
    ['"x"', "x", "`x`", '" `x`"'],
    ["a", "a", "a &copy b #copy;", "a #38;copy b #35;copy;"],
  ])("keeps what was not touched in %s", (inner, opens, typed, then) => {
    const source = (text: string) => `mindmap\n  r[${text}]`;
    expect(mindmapNodes(source(inner))[0].label).toBe(opens);
    expect(rename(source(inner), 0, typed)).toBe(source(then));
    expect(mindmapNodes(source(then))[0].label).toBe(typed);
    expect(rename(source(inner), 0, opens)).toBe(source(inner));
  });

  // 1200 names in a row from the seed 11, in three tests, each with a limit of its own for a busy machine (issue #561).
  // The other seeds are where the row stands after every 400 names.
  it.each([11, 1948506886, 760932308])("reads a changed name back as it was typed, whatever the source had: 400 from the seed %i", (start) => {
    // A fixed sequence of numbers, so that a failure comes again.
    let seed = start;
    const next = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    const written = ["a", "b c", " ", "*", "**", "_", "`", "\\", "<br>", "#copy;", "&mdash;", "&copy", "#foo;", "&", "#", "<", ">", "<b>", "</b>", "#42;", "#lt;", "%", "%%", ";", "copy;", "(", "]", "é", "\\n", "\\*", "#nbsp;", "mindmap", "-", ":"];
    const typed = ["a", " ", "*", "**", "_", "`", "\\", "<", ">", "&", "#", ";", "copy;", "(", '"', "%", "b>", "mindmap", "-", ":"];
    const quotes = [["", ""], ['"', '"'], ['"`', '`"']];
    let tried = 0;
    for (let k = 0; k < 400; k++) {
      const [open, close] = quotes[next(3)];
      const inner = Array.from({ length: 1 + next(6) }, () => written[next(written.length)]).join("");
      const source = `mindmap\n  r[${open}${inner}${close}]`;
      const { ast, diagnostics } = parseMindmap(source);
      if (diagnostics.length || ast.children[0].range.end !== source.length) continue;
      const { label, shape } = mindmapNodes(source)[0];
      if (!label || shape !== "rect") continue;
      const at = next(label.length + 1);
      const name = label.slice(0, at) + typed[next(typed.length)] + label.slice(at + (next(3) ? 0 : next(label.length - at + 1)));
      const renamed = rename(source, 0, name);
      // As in a node that had nothing to keep.
      const expected = mindmapNodes(rename("mindmap\n  r[z]", 0, name))[0].label;
      expect(mindmapNodes(renamed)[0].label, `${source} renamed to ${name}`).toBe(expected);
      expect(mindmapNodes(setShape(renamed, 0, "default").source).map((n) => n.label), `${source} renamed to ${name}: ${renamed}`).toEqual([expected]);
      tried++;
    }
    expect(tried).toBeGreaterThan(135);
  });

  it("changes nothing but the name, an id before the brackets included", () => {
    expect(rename(MAP, 4, "New")).toBe(MAP.replace("A box", "New"));
    expect(rename(MAP, 0, "New")).toBe(MAP.replace("malzeit", "New"));
  });

  it("shows a line break and quotes in a hand-written name as plain text", () => {
    expect(tree('mindmap\n  r["a<br/>b (c)"]')).toEqual(["-1:a b (c)"]);
  });
});

describe("blanks between the brackets and the quotes", () => {
  const BRACKETS: Record<string, [string, string]> = { rect: ["[", "]"], rounded: ["(", ")"], circle: ["((", "))"], hexagon: ["{{", "}}"], cloud: [")", "("], bang: ["))", "(("] };
  const all = Object.entries(BRACKETS) as [MindmapShape, [string, string]][];
  const map = (node: string) => `mindmap\n  root\n    ${node}\n      sub\n    last`;

  // Mermaid refuses these sources, but they reach an open editor through the inspector, undo and a room.
  it("keeps the quotes and a blank before the closing bracket, in every shape", () => {
    for (const [shape, [open, close]] of all)
      for (const id of ["b", ""])
        for (const blank of [" ", "\t", "  "])
          for (const [quote, end] of [['"', '"'], ['"`', '`"']]) {
            const node = (text: string, [o, c] = [open, close]) => map(`${id}${o}${quote}${text}${end}${blank}${c}`);
            expect(mindmapNodes(node("x"))[1]).toMatchObject({ label: "x", shape });
            expect(rename(node("x"), 1, "new name")).toBe(node("new name"));
            expect(tree(node("new name"))).toEqual(["-1:root", "0:new name", "1:sub", "0:last"]);
            for (const [next, brackets] of all) expect(setShape(node("x"), 1, next).source).toBe(node("x", brackets));
            expect(setShape(node("x"), 1, "default").source).toBe(map("x"));
          }
  });

  // 1500 names in a row from the seed 17, in three tests as above.
  it.each([17, 160292961, 570287891])("reads any changed name back as it was typed: 500 from the seed %i", (start) => {
    // A fixed sequence of numbers, so that a failure comes again.
    let seed = start;
    const next = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    const parts = ["a", "b c", " ", "*", "_", "`", "\\", "<br>", "#copy;", "(", ")", "[", "]", "{", "}", "((", "}}", "-", ":", "%", ";", "&", '"', "mindmap"];
    const make = (from: string[]) => Array.from({ length: 1 + next(5) }, () => from[next(from.length)]).join("");
    let tried = 0;
    for (let k = 0; k < 500; k++) {
      const [shape, [open, close]] = all[next(all.length)];
      const [quote, end] = [['"', '"'], ['"`', '`"'], ["", ""]][next(3)];
      const [before, after] = [[" ", ""], ["", " "], [" ", "\t"]][next(3)];
      const source = map(`b${open}${before}${quote}${make(parts.filter((p) => !/["`]/.test(p)))}${end}${after}${close}`);
      // Apart from the blank behind the quote, Mermaid has to take it.
      const refused = quote && !before ? source.replace(`${end}${after}${close}`, end + close) : source;
      if (parseMindmap(refused).diagnostics.length) continue;
      const node = mindmapNodes(refused)[1];
      if (node.shape !== shape || !node.label) continue;
      const name = make(parts);
      const expected = mindmapNodes(rename("mindmap\n  r[z]", 0, name))[0].label;
      const renamed = rename(source, 1, name);
      expect(tree(renamed), `${source} renamed to ${name}: ${renamed}`).toEqual(["-1:root", `0:${expected}`, "1:sub", "0:last"]);
      const cut = (s: string) => [s.slice(0, s.indexOf(open) + open.length + before.length), s.slice(s.lastIndexOf(close) - after.length)];
      expect(cut(renamed), `${source} renamed to ${name}`).toEqual(cut(source));
      const bare = setShape(renamed, 1, "default").source;
      expect(tree(bare), `${renamed} without brackets: ${bare}`).toEqual(["-1:root", `0:${expected}`, "1:sub", "0:last"]);
      tried++;
    }
    expect(tried).toBeGreaterThan(235);
  });

  // Quotes behind a blank are a part of the name for Mermaid, which draws them.
  it("writes a name as typed where the quotes are a part of it", () => {
    for (const [, [open, close]] of all) {
      const node = (text: string) => map(`b${open} ${text} ${close}`);
      expect(tree(node('"x"'))[1]).toBe('0:"x"');
      expect(rename(node('"x"'), 1, '"y"')).toBe(node('"y"'));
      expect(rename(node('"x"'), 1, "new name")).toBe(node("new name"));
    }
  });
});

describe("removing", () => {
  it("removes a branch and leaves the comment before the next node", () => {
    const next = remove(MAP, 1);
    expect(next.source).toBe("mindmap\n  root((malzeit))\n    %% about the notes\n    Notes\n    b[A box]");
    expect(selected(next)).toBe("Notes");
  });

  it("selects the sibling before a last node, or the parent of an only one", () => {
    expect(selected(remove(MAP, 4))).toBe("Notes");
    expect(selected(remove(MAP, 2))).toBe("Draw");
  });

  it("never removes the root", () => {
    expect(remove(MAP, 0)).toEqual({ source: MAP, select: 0 });
  });
});

describe("moving", () => {
  it("moves a branch down with its class and icon, indented for its new place", () => {
    const next = moveUnder(MAP, 1, 4);
    expect(next.source).toBe(
      "mindmap\n  root((malzeit))\n    %% about the notes\n    Notes\n    b[A box]\n      Draw\n        Pen\n        :::urgent\n        ::icon(fa fa-pen)",
    );
    expect(selected(next)).toBe("Draw");
  });

  it("moves a node up, and up to the root", () => {
    const up = moveUnder(MAP, 4, 2);
    expect(tree(up.source)).toEqual(["-1:malzeit", "0:Draw", "1:Pen", "2:A box", "0:Notes"]);
    expect(selected(up)).toBe("A box");
    const toRoot = moveUnder(MAP, 2, 0);
    expect(tree(toRoot.source).at(-1)).toBe("0:Pen");
    expect(selected(toRoot)).toBe("Pen");
  });

  it("moves nothing into its own branch, and never the root", () => {
    for (const [i, target] of [[1, 1], [1, 2], [0, 3]]) expect(moveUnder(MAP, i, target)).toEqual({ source: MAP, select: i });
  });
});

describe("ordering", () => {
  it("swaps siblings with their branches and leaves a comment between them", () => {
    const next = reorder(MAP, 1, 1);
    expect(next.source).toBe(
      "mindmap\n  root((malzeit))\n    Notes\n    %% about the notes\n    Draw\n      Pen\n      :::urgent\n      ::icon(fa fa-pen)\n    b[A box]",
    );
    expect(selected(next)).toBe("Draw");
    expect(reorder(next.source, next.select, -1)).toEqual({ source: MAP, select: 1 });
  });

  it("does nothing at the ends and on the root", () => {
    expect(reorder(MAP, 1, -1).source).toBe(MAP);
    expect(reorder(MAP, 4, 1).source).toBe(MAP);
    expect(reorder(MAP, 0, 1).source).toBe(MAP);
  });
});

describe("shapes", () => {
  it("gives a node any shape and any other after it, with its text", () => {
    for (const text of ["Plain", "a (b) [c]", ": x"])
      for (const i of [0, 1, 4])
        for (const shape of SHAPES)
          for (const next of SHAPES) {
            const source = setShape(setShape(rename(MAP, i, text), i, shape).source, i, next).source;
            expect(mindmapNodes(source)[i]).toMatchObject({ label: text, shape: next });
            expect(mindmapNodes(source)).toHaveLength(5);
          }
  });

  it("keeps an id and a line break", () => {
    expect(setShape(MAP, 4, "circle").source).toBe(MAP.replace("b[A box]", "b((A box))"));
    expect(setShape("mindmap\n  r[a<br/>b]", 0, "cloud").source).toBe("mindmap\n  r)a<br/>b(");
    expect(setShape("mindmap\n  r[a<br/>b]", 0, "default").source).toBe("mindmap\n  a<br/>b");
    expect(setShape('mindmap\n  r["a (#copy;)<br>b"]', 0, "default").source).toBe("mindmap\n  a #40;#copy;#41;<br>b");
  });
});

describe("sources written by hand", () => {
  it("takes the root on the line of the keyword", () => {
    const next = addChild("mindmap root((x))", 0, "a");
    expect(tree(next.source)).toEqual(["-1:x", "0:a"]);
  });

  it("keeps the structure with tabs, uneven indentation and repeated names", () => {
    const uneven = "mindmap\n\troot\n\t\t\t\tA\n\t\t\t\t\tx\n\t\t\tB\n\t\t\t\tx\n  C\n   x\n";
    expect(tree(uneven)).toEqual(["-1:root", "0:A", "1:x", "0:B", "3:x", "0:C", "5:x"]);
    expect(tree(reorder(uneven, 3, -1).source)).toEqual(["-1:root", "0:B", "1:x", "0:A", "3:x", "0:C", "5:x"]);
    expect(tree(reorder(uneven, 3, 1).source)).toEqual(["-1:root", "0:A", "1:x", "0:C", "3:x", "0:B", "5:x"]);
    expect(tree(moveUnder(uneven, 1, 6).source)).toEqual(["-1:root", "0:B", "1:x", "0:C", "3:x", "4:A", "5:x"]);
    expect(tree(rename(uneven, 4, "y"))[4]).toBe("3:y");
  });

  it("leaves settings and what follows the map alone", () => {
    const source = `---\ntitle: Trip\n---\n${MAP}\n\n%% the end\n`;
    expect(addChild(source, 0, "New").source).toBe(source.replace("b[A box]\n", "b[A box]\n    [New]\n"));
  });
});

/** A small tree to compare with, as the edits should change it. */
interface Item {
  name: string;
  items: Item[];
}
const flat = (item: Item, parent: Item | null = null): { item: Item; parent: Item | null }[] => [{ item, parent }, ...item.items.flatMap((c) => flat(c, item))];

it("keeps source and tree in step over many edits in a row", () => {
  // A fixed sequence of numbers, so that a failure comes again.
  let seed = 7;
  const next = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
  const root: Item = { name: "r", items: [] };
  let source = "mindmap\n  %% first\n  ((r))\n";
  for (let step = 0; step < 600; step++) {
    const all = flat(root);
    const i = next(all.length);
    const { item, parent } = all[i];
    const at = parent ? parent.items.indexOf(item) : -1;
    const fresh = { name: `n${step}`, items: [] };
    const action = all.length > 40 ? 3 : next(6);
    let edit: Edit = { source, select: i };
    if (action === 0) {
      edit = addChild(source, i, fresh.name);
      item.items.push(fresh);
    } else if (action === 1) {
      edit = addSibling(source, i, fresh.name);
      if (parent) parent.items.splice(at + 1, 0, fresh);
      else item.items.push(fresh);
    } else if (action === 2) {
      edit = setShape(rename(source, i, fresh.name), i, SHAPES[next(SHAPES.length)]);
      item.name = fresh.name;
    } else if (action === 3) {
      edit = remove(source, i);
      parent?.items.splice(at, 1);
    } else if (action === 4) {
      const target = next(all.length);
      edit = moveUnder(source, i, target);
      if (parent && !flat(item).some((o) => o.item === all[target].item)) {
        parent.items.splice(at, 1);
        all[target].item.items.push(item);
      }
    } else {
      const by = next(2) ? 1 : -1;
      edit = reorder(source, i, by);
      if (parent && parent.items[at + by]) [parent.items[at], parent.items[at + by]] = [parent.items[at + by], parent.items[at]];
    }
    source = edit.source;
    const items = flat(root);
    expect(tree(source)).toEqual(items.map((o) => `${items.findIndex((p) => p.item === o.parent)}:${o.item.name}`));
    expect(source).toContain("  %% first\n");
    if (action !== 3 && action !== 0 && action !== 1) expect(selected(edit)).toBe(item.name);
  }
});
