import { describe, expect, it } from "vitest";
import { parseMarkdown } from "../src/engine/markdown";
import { storedPatch } from "../src/engine/format";
import { mended, reticked, tickAt, withTick } from "../src/engine/ticks";
import type { Patch } from "../src/engine/patch";
import type { BoardObject } from "../src/engine/types";

const ticked = (text: string, line: number) => withTick(text, tickAt(text, line)!);
const note = (text: string): BoardObject => ({ id: "n", type: "note", x: 0, y: 0, w: 100, h: 100, text, color: "#ffec99", markdown: true });
/** What ticking line `line` of `text` gives, as the board records it. */
const change = (text: string, line: number): Patch => ({ set: "n", props: { text: ticked(text, line) }, tick: tickAt(text, line)! });

describe("tickAt and withTick", () => {
  it("turn one box round and leave the rest as typed", () => {
    expect(ticked("# Plan\r\n  1) [X] a \r* [ ] b\n", 1)).toBe("# Plan\r\n  1) [ ] a \r* [ ] b\n");
    expect(ticked("# Plan\r\n  1) [X] a \r* [ ] b\n", 2)).toBe("# Plan\r\n  1) [X] a \r* [x] b\n");
  });

  it("see a box exactly where the Markdown reader shows one", () => {
    const text = ["- [ ] a", "- [x]", "+ [X]\tb", "12) [ ] c", "- [ ]d", "-[ ] e", "[ ] f", "- [y] g", "- []", "   * [ ]  h", "# [ ] i", "- a [ ] j", ""].join("\n");
    for (const block of parseMarkdown(text).blocks) {
      const check = block.kind === "item" && block.marker.kind === "check" ? block.marker : null;
      expect(tickAt(text, block.line)?.checked, `line ${block.line}`).toBe(check ? !check.checked : undefined);
    }
  });

  it("find the line again after others came or went, and tell equal lines apart", () => {
    const tick = tickAt("- [ ] a\n- [ ] b\n- [x] b", 2)!;
    expect(tick).toEqual({ item: "- [ ] b", nth: 1, checked: false });
    expect(withTick("new\n- [x] b\n- [x] b", tick)).toBe("new\n- [x] b\n- [ ] b");
    expect(withTick("- [ ] a", tick)).toBe("- [ ] a");
  });
});

describe("reticked", () => {
  it("makes ticks on the text of the moment, and drops those that change nothing", () => {
    const tick = change("- [ ] a\n- [ ] b", 0);
    expect(reticked([note("- [ ] a\n- [x] b")], [tick])).toMatchObject([{ props: { text: "- [x] a\n- [x] b" } }]);
    expect(reticked([note("- [x] a")], [tick])).toEqual([]);
    expect(reticked([], [tick])).toEqual([]);
  });

  it("keeps the tick out of the room's messages", () => {
    expect(storedPatch(change("- [ ] a", 0))).toEqual({ set: "n", props: { text: "- [x] a" } });
  });
});

describe("mended", () => {
  const before = "- [ ] a\n- [ ] b\n- [ ] c";
  const theirs = "- [ ] a\n- [ ] b\n- [x] c";

  it("rewrites a tick not sent yet and needs nothing more", () => {
    const changes = [{ patches: [change(before, 0)] }];
    expect(mended([note(theirs)], changes, "n")).toEqual([]);
    expect(changes[0].patches).toMatchObject([{ props: { text: "- [x] a\n- [ ] b\n- [x] c" } }]);
  });

  it("sends the right text after a tick already sent", () => {
    const changes = [{ patches: [change(before, 0)], sent: true as const }];
    const more = mended([note(theirs)], changes, "n");
    expect(more).toMatchObject([{ set: "n", props: { text: "- [x] a\n- [ ] b\n- [x] c" } }]);
    // Once that is on its way too, nothing is left to mend; another text is mended the same way.
    const both = [...changes, { patches: more, sent: true as const }];
    expect(mended([note(theirs)], both, "n")).toEqual([]);
    expect(mended([note("d\n" + theirs)], both, "n")).toMatchObject([{ props: { text: "d\n- [x] a\n- [ ] b\n- [x] c" } }]);
  });

  it("gives the colleague's text back when the line is gone", () => {
    expect(mended([note("- [ ] b")], [{ patches: [change(before, 0)], sent: true }], "n")).toMatchObject([{ props: { text: "- [ ] b" } }]);
  });

  it("takes the text of a shape away again when the colleague deleted it", () => {
    const shape = (text?: string): BoardObject => ({ id: "n", type: "shape", shape: "rect", x: 0, y: 0, w: 100, h: 100, color: "#1e1e1e", width: 3, markdown: true, ...(text !== undefined && { text }) });
    const changes = [{ patches: [change(before, 0)], sent: true as const }];
    const more = mended([shape()], changes, "n");
    expect(more).toMatchObject([{ set: "n", props: { text: null } }]);
    expect(mended([shape()], [...changes, { patches: more, sent: true as const }], "n")).toEqual([]);
    // Not sent yet, it is dropped, and there is nothing to mend.
    const waiting = [{ patches: [change(before, 0)] }];
    expect(mended([shape()], waiting, "n")).toEqual([]);
    expect(waiting[0].patches).toEqual([]);
  });

  it("mends each text of a connector by itself", () => {
    const arrow = (text: string, startText: string): BoardObject => ({ id: "n", type: "connector", x1: 0, y1: 0, x2: 300, y2: 0, color: "#1e1e1e", width: 3, markdown: true, text, startText });
    const start: Patch = { set: "n", props: { startText: ticked(before, 0) }, tick: { ...tickAt(before, 0)!, place: "startText" } };
    const sent = [{ patches: [change(before, 1)], sent: true as const }, { patches: [start], sent: true as const }];
    // Stefan changed the text at the start only: the tick on the line stands as it was sent.
    expect(mended([arrow(before, theirs)], sent, "n")).toMatchObject([{ set: "n", props: { startText: "- [x] a\n- [ ] b\n- [x] c" } }]);
    // The same line ticked in both texts is two ticks.
    const same = [{ patches: [change(before, 0)], sent: true as const }, { patches: [start], sent: true as const }];
    expect(mended([arrow(theirs, theirs)], same, "n")).toMatchObject([
      { props: { text: "- [x] a\n- [ ] b\n- [x] c" } },
      { props: { startText: "- [x] a\n- [ ] b\n- [x] c" } },
    ]);
  });

  it("leaves a written text and a deleted note alone", () => {
    expect(mended([note(theirs)], [{ patches: [{ set: "n", props: { text: "mine" } }], sent: true }], "n")).toEqual([]);
    expect(mended([], [{ patches: [change(before, 0)], sent: true }], "n")).toEqual([]);
  });
});
