import { describe, expect, it } from "vitest";
import { applyEdit, keyEdit, type TextEdit, writingKey, type WritingKey } from "../src/engine/markdownKeys";

/** The text after `key`, with the selection shown as « and » (or | for a caret). `before`
 * marks its selection the same way; `sign` stands for the caret where the text holds pipes. */
function press(before: string, key: WritingKey, sign = "|"): string | null {
  const caret = before.indexOf(sign);
  const [start, end] = caret >= 0 ? [caret, caret] : [before.indexOf("«"), before.indexOf("»") - 1];
  const text = before.replaceAll(sign, "").replace(/[«»]/g, "");
  const edit = keyEdit(text, start, end, key);
  if (!edit) return null;
  const after = text.slice(0, edit.from) + edit.insert + text.slice(edit.to);
  if (edit.selStart === edit.selEnd) return `${after.slice(0, edit.selStart)}${sign}${after.slice(edit.selStart)}`;
  return `${after.slice(0, edit.selStart)}«${after.slice(edit.selStart, edit.selEnd)}»${after.slice(edit.selEnd)}`;
}

describe("bold and italic", () => {
  it("puts marks around the selection and keeps it selected", () => {
    expect(press("ship «today»", "bold")).toBe("ship **«today»**");
    expect(press("ship «today»", "italic")).toBe("ship *«today»*");
  });

  it("takes marks away just outside the selection", () => {
    expect(press("ship **«today»**", "bold")).toBe("ship «today»");
    expect(press("ship *«today»*", "italic")).toBe("ship «today»");
    expect(press("__«a»__", "bold")).toBe("«a»");
    expect(press("_«a»_", "italic")).toBe("«a»");
  });

  it("takes marks away at the ends of the selection", () => {
    expect(press("ship «**today**»", "bold")).toBe("ship «today»");
    expect(press("«*a*»", "italic")).toBe("«a»");
  });

  it("tells bold and italic apart", () => {
    expect(press("**«a»**", "italic")).toBe("***«a»***");
    expect(press("*«a»*", "bold")).toBe("***«a»***");
    expect(press("***«a»***", "italic")).toBe("**«a»**");
    expect(press("***«a»***", "bold")).toBe("*«a»*");
  });

  it("leaves white space at the ends outside the marks", () => {
    expect(press("a« b »c", "bold")).toBe("a **«b»** c");
  });

  it("puts an empty pair at the caret, and takes it away again", () => {
    expect(press("a |", "bold")).toBe("a **|**");
    expect(press("a **|**", "bold")).toBe("a |");
    expect(press("|", "italic")).toBe("*|*");
    expect(press("*|*", "italic")).toBe("|");
  });

  it("marks several lines line by line, after list markers and hashes", () => {
    expect(press("«- a\n- [ ] b\n# c\n1. d»", "bold")).toBe("«- **a**\n- [ ] **b**\n# **c**\n1. **d**»");
    expect(press("«- **a**\n- **b**»", "bold")).toBe("«- a\n- b»");
  });

  it("adds marks only where they are missing when some lines have them", () => {
    expect(press("«**a**\nb»", "bold")).toBe("«**a**\n**b**»");
  });

  it("skips empty lines and a line the selection only touches at its start", () => {
    expect(press("«a\n\nb\n»c", "italic")).toBe("«*a*\n\n*b*\n»c");
  });

  it("marks the text of a whole selected item", () => {
    expect(press("«- a»", "bold")).toBe("- **«a»**");
  });

  it("does nothing for a selection of spaces", () => {
    expect(press("a«  »b", "bold")).toBeNull();
  });
});

describe("Enter in a list", () => {
  it("starts the next item with the same bullet and indent", () => {
    expect(press("- a|", "enter")).toBe("- a\n- |");
    expect(press("  * a|", "enter")).toBe("  * a\n  * |");
    expect(press("+ a|", "enter")).toBe("+ a\n+ |");
  });

  it("counts numbers on with the same delimiter", () => {
    expect(press("1. a|", "enter")).toBe("1. a\n2. |");
    expect(press("9) a|", "enter")).toBe("9) a\n10) |");
  });

  it("starts an empty box after a box", () => {
    expect(press("- [x] slides|", "enter")).toBe("- [x] slides\n- [ ] |");
    expect(press("1. [ ] a|", "enter")).toBe("1. [ ] a\n2. [ ] |");
  });

  it("moves the text after the caret into the new item", () => {
    expect(press("- ab| cd", "enter")).toBe("- ab\n- |cd");
  });

  it("ends the list in an item without text", () => {
    expect(press("- a\n- |", "enter")).toBe("- a\n|");
    expect(press("- a\n- [ ] |", "enter")).toBe("- a\n|");
    expect(press("1.|\nb", "enter")).toBe("|\nb");
  });

  it("keeps its usual meaning outside items, before the marker and with a selection", () => {
    expect(press("a|", "enter")).toBeNull();
    expect(press("|- a", "enter")).toBeNull();
    expect(press("-a|", "enter")).toBeNull();
    expect(press("**a**|", "enter")).toBeNull();
    expect(press("- «a»", "enter")).toBeNull();
  });
});

describe("writingKey", () => {
  const key = (k: string, mods: Partial<Record<"ctrlKey" | "metaKey" | "altKey" | "shiftKey" | "isComposing", boolean>> = {}) =>
    writingKey({ key: k, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, isComposing: false, ...mods });

  it("reads Ctrl or Cmd with B or I, and Enter", () => {
    expect(key("b", { ctrlKey: true })).toBe("bold");
    expect(key("B", { metaKey: true })).toBe("bold");
    expect(key("i", { ctrlKey: true })).toBe("italic");
    expect(key("Enter")).toBe("enter");
  });

  it("reads Tab with and without Shift", () => {
    expect(key("Tab")).toBe("indent");
    expect(key("Tab", { shiftKey: true })).toBe("outdent");
    expect(key("Tab", { ctrlKey: true })).toBeNull();
    expect(key("Tab", { altKey: true })).toBeNull();
  });

  it("ignores other keys and modifiers", () => {
    expect(key("b")).toBeNull();
    expect(key("b", { ctrlKey: true, shiftKey: true })).toBeNull();
    expect(key("b", { ctrlKey: true, altKey: true })).toBeNull();
    expect(key("Enter", { shiftKey: true })).toBeNull();
    expect(key("Enter", { ctrlKey: true })).toBeNull();
    expect(key("Enter", { isComposing: true })).toBeNull();
  });
});

describe("applyEdit", () => {
  const edit: TextEdit = { from: 1, to: 2, insert: "**b**", selStart: 3, selEnd: 4 };

  function field() {
    const calls: string[] = [];
    return {
      calls,
      setSelectionRange: (s: number, e: number) => void calls.push(`select ${s} ${e}`),
      setRangeText: (r: string, s: number, e: number) => void calls.push(`replace ${s} ${e} ${r}`),
      dispatchEvent: (event: Event) => (calls.push(event.type), true),
    };
  }

  it("inserts through the browser's command, for one undo step", () => {
    const f = field();
    applyEdit(f, edit, { execCommand: (c, _ui, value) => (f.calls.push(`${c} ${value}`), true) });
    expect(f.calls).toEqual(["select 1 2", "insertText **b**", "select 3 4"]);
  });

  it("deletes through the browser's command when nothing is inserted", () => {
    const f = field();
    applyEdit(f, { ...edit, insert: "" }, { execCommand: (c) => (f.calls.push(c), true) });
    expect(f.calls).toEqual(["select 1 2", "delete", "select 3 4"]);
  });

  it("does nothing for an edit that changes nothing, as deleting would take a character", () => {
    const f = field();
    applyEdit(f, { from: 1, to: 1, insert: "", selStart: 1, selEnd: 1 }, { execCommand: (c) => (f.calls.push(c), true) });
    expect(f.calls).toEqual([]);
  });

  it("replaces the text itself where the command is missing or fails", () => {
    for (const commands of [{}, { execCommand: () => false }]) {
      const f = field();
      applyEdit(f, edit, commands);
      expect(f.calls).toEqual(["select 1 2", "replace 1 2 **b**", "input", "select 3 4"]);
    }
  });
});

describe("in a code block", () => {
  it("leaves the marks out, also where a selection reaches into one", () => {
    expect(press("```\n«a»\n```", "bold")).toBeNull();
    expect(press("```\n|\n```", "italic")).toBeNull();
    expect(press("«```\na\n```»", "bold")).toBeNull();
    expect(press("«x\n```\na\n```\ny»", "bold")).toBe("«**x**\n```\na\n```\n**y**»");
    expect(press("```\na\n```\n«b»", "bold")).toBe("```\na\n```\n**«b»**");
  });

  it("starts no list item on Enter, but keeps the indent", () => {
    expect(press("```\n- a|\n```", "enter")).toBeNull();
    expect(press("```\n  - a|b\n```", "enter")).toBe("```\n  - a\n  |b\n```");
    expect(press("  ```\n  a\n  ```|", "enter")).toBeNull();
    expect(press("```\na\n```\n- b|", "enter")).toBe("```\na\n```\n- b\n- |");
  });

  it("indents with Tab, and back with Shift+Tab", () => {
    expect(press("```\n|a", "indent")).toBe("```\n  |a");
    expect(press("```\na«b»c", "indent")).toBe("```\na  |c");
    expect(press("```\n«a\n\nb»\n```", "indent")).toBe("```\n«  a\n\n  b»\n```");
    expect(press("```\n«a\n»b\n```", "indent")).toBe("```\n«  a\n»b\n```");
    expect(press("```\n   a|", "outdent")).toBe("```\n a|");
    expect(press("```\n«  a\n\tb»\n```", "outdent")).toBe("```\n«a\nb»\n```");
    expect(press("```\na|", "outdent")).toBe("```\na|");
  });

  it("leaves Tab alone outside, on the fences and in a selection that reaches out", () => {
    for (const text of ["a|", "```|\na", "```\na\n```|", "«x\n```\na»"]) {
      expect(press(text, "indent")).toBeNull();
      expect(press(text, "outdent")).toBeNull();
    }
  });
});

describe("in a table", () => {
  const rows = "|a|b|\n|-|-|\n";

  it("marks cell by cell, without the pipes and the line of hyphens", () => {
    expect(press(rows + "|«one»|two|", "bold", "^")).toBe(rows + "|**«one»**|two|");
    expect(press(rows + "|«one | two»|", "bold", "^")).toBe(rows + "|«**one** | **two**»|");
    expect(press(rows + "«| **one** | **two** |»", "bold", "^")).toBe(rows + "«| one | two |»");
    expect(press("«|a|b|\n|-|-|\n|c||»", "italic", "^")).toBe("«|*a*|*b*|\n|-|-|\n|*c*||»");
    expect(press("|a|b|\n«|-|-|»\n", "bold", "^")).toBeNull();
    expect(press("|a|b|\n|-|-^|\n", "bold", "^")).toBeNull();
  });

  it("starts a plain line on Enter and keeps Tab as it is", () => {
    expect(press(rows + "|1|2|^", "enter", "^")).toBeNull();
    expect(press(rows + "|^x", "indent", "^")).toBeNull();
  });
});
