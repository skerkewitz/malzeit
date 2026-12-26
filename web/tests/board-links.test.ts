// Links in a text that lead to an object of the same board (formatted-text spec, "Links on the board"; ADR-6J688RHJ).
import { describe, expect, it } from "vitest";
import { deadLinks, linkTo, nameOf, targetOf, withLinksTo } from "../src/engine/boardLinks";
import { boardAddress, parseInline } from "../src/engine/markdown";
import type { BoardObject } from "../src/engine/types";

const ID = "3f2a91bc-5d1e-4c07-9a3b-0e6f7d8c9b1a";
const OTHER = "91bc3f2a-5d1e-4c07-9a3b-0e6f7d8c9b1a";
const NEW = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";
const frame = (name: string): BoardObject => ({ id: ID, type: "frame", x: 0, y: 0, w: 300, h: 200, name });
const note = (text: string, more: object = { markdown: true }): BoardObject => ({ id: OTHER, type: "note", x: 0, y: 0, w: 200, h: 200, text, color: "#ffec99", ...more });
const rect: BoardObject = { id: ID, type: "shape", shape: "rect", x: 0, y: 0, w: 100, h: 50, color: "#1e1e1e", width: 2 };

describe("the address", () => {
  it("is a hash and the ID or its first eight characters, in small letters", () => {
    expect(boardAddress("#3f2a91bc")).toBe("#3f2a91bc");
    expect(boardAddress(`#${ID.toUpperCase()}`)).toBe(`#${ID}`);
  });

  it("is nothing else", () => {
    for (const address of ["#Retro", "#3f2a91b", "#3f2a91bcd", "#3f2a91bc-", "#3f2a91bc-5d1e", " #3f2a91bc", "#3f2a91bc\n", "3f2a91bc", "#javascript:alert(1)", "#", `${ID}`, "x#3f2a91bc"]) expect(boardAddress(address), address).toBeNull();
  });
});

describe("the target", () => {
  it("is found by the start of the ID or all of it", () => {
    const objects = [note(""), rect];
    expect(targetOf(objects, "#3f2a91bc")).toBe(rect);
    expect(targetOf(objects, `#${ID}`)).toBe(rect);
    expect(targetOf(objects, `#${NEW}`)).toBeNull();
    expect(targetOf([], "#3f2a91bc")).toBeNull();
  });

  it("is missing for a dead link, and a web address is never dead", () => {
    const isDead = deadLinks([rect]);
    expect([`#${ID}`, "#3f2a91bc", "#91bc3f2a", `#3f2a91bc${NEW.slice(8)}`, "https://example.com/"].map(isDead)).toEqual([false, false, true, true, false]);
  });

  it("goes by its name, its first line as it reads, or its kind", () => {
    expect(nameOf(frame("Retro"))).toBe("Retro");
    expect(nameOf(frame(""))).toBe("Frame");
    expect(nameOf(note("\n# **Plan** for\nmay"))).toBe("Plan for");
    expect(nameOf(rect)).toBe("Rectangle");
    expect(nameOf({ id: ID, type: "mermaid", x: 0, y: 0, w: 10, h: 10, source: "flowchart LR\n  A --> B" })).toBe("Flowchart (Mermaid)");
  });
});

describe("Copy link", () => {
  it("reads as the name, whatever marks it has", () => {
    for (const name of ["Retro", "a [b](c) ] [", "2 * 3 * 4 _x_ `y` ~~z~~", "back\\slash\\", "a | b", "https://example.com"]) {
      expect(parseInline(linkTo(frame(name))!), name).toEqual([{ text: name, link: "#3f2a91bc" }]);
    }
  });

  it("cuts off a long name between two characters", () => {
    expect(linkTo(frame("😀".repeat(100)))).toBe(`[${"😀".repeat(59)}…](#3f2a91bc)`);
  });

  it("gives none for an ID that malzeit does not make", () => {
    expect(linkTo({ ...rect, id: "r" })).toBeNull();
  });
});

describe("links in copies (clipboard spec, 'Copies keep their links')", () => {
  const ids = new Map([[ID, NEW]]);
  const readdressed = (text: string) => (withLinksTo(note(text), ids) as { text: string }).text;

  it("lead to the copies, as long as they were written", () => {
    expect(readdressed(`- [a](#3f2a91bc) and [b](#${ID})\n| [c](#3F2A91BC) |`)).toBe(`- [a](#aaaaaaaa) and [b](#${NEW})\n| [c](#aaaaaaaa) |`);
  });

  it("stay as they are to what was not copied, in code and after a backslash", () => {
    for (const text of ["[a](#91bc3f2a) [w](https://example.com/#3f2a91bc)", "`[a](#3f2a91bc)` ``x ` [a](#3f2a91bc)``", "```\n[a](#3f2a91bc)\n```", "[a\\](#3f2a91bc)", "(#3f2a91bc) #3f2a91bc"]) expect(readdressed(text)).toBe(text);
    expect(readdressed("```\n[a](#3f2a91bc)\n```\n`x` ` [a](#3f2a91bc)")).toBe("```\n[a](#3f2a91bc)\n```\n`x` ` [a](#aaaaaaaa)");
  });

  it("count in all texts of a connector, and not without Markdown", () => {
    const line = { id: OTHER, type: "connector", x1: 0, y1: 0, x2: 9, y2: 0, color: "#000000", width: 2, markdown: true, text: "[a](#3f2a91bc)", endText: "[b](#3f2a91bc)" } as BoardObject;
    expect(withLinksTo(line, ids)).toEqual({ ...line, text: "[a](#aaaaaaaa)", endText: "[b](#aaaaaaaa)" });
    const plain = note("[a](#3f2a91bc)", {});
    expect(withLinksTo(plain, ids)).toBe(plain);
  });

  it("takes no longer than the text for a line of backticks", () => {
    const started = performance.now();
    readdressed(`](#${"`a ``b ".repeat(20000)}`);
    expect(performance.now() - started).toBeLessThan(1000);
  });
});
