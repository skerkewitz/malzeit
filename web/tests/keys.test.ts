// The table of keys and which command a press is (keyboard-shortcuts spec). What the listeners do with
// every press is in keyboard.test.ts.
import { describe, expect, it } from "vitest";
import { KEY_SECTIONS, KEY_TABLE, keyOf, type KeyPlace, type KeyPress } from "../src/engine/keys";

const press = (key: string, held: Partial<KeyPress> = {}): KeyPress => ({ key, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...held });

describe("the keys", () => {
  it("No key twice: at one place each key has one command", () => {
    const seen = new Set<string>();
    for (const { section, keys } of Object.values(KEY_TABLE)) {
      for (const key of keys) {
        const at = `${KEY_SECTIONS[section].place} ${key.split("+").sort().join("+")}`;
        expect(seen.has(at), at).toBe(false);
        seen.add(at);
      }
    }
  });

  it("every key of the table is found as its command", () => {
    const typed: Record<string, string> = { Esc: "Escape", PgUp: "PageUp", PgDn: "PageDown", "←": "ArrowLeft", "→": "ArrowRight", "↑": "ArrowUp", "↓": "ArrowDown", Space: " " };
    for (const [id, { section, keys }] of Object.entries(KEY_TABLE)) {
      for (const written of keys) {
        const parts = written.split("+");
        const key = parts.pop()!;
        const e = press(typed[key] ?? key.toLowerCase().replace(/^(enter|delete|backspace|tab|f2)$/, key), {
          ctrlKey: parts.includes("Ctrl") || parts.includes("Control"),
          altKey: parts.includes("Alt"),
          shiftKey: parts.includes("Shift"),
        });
        expect(keyOf(e, KEY_SECTIONS[section].place), written).toBe(id);
      }
    }
  });

  it("macOS: Command is Ctrl, but suggestions take Control", () => {
    expect(keyOf(press("g", { metaKey: true }), "board")).toBe("group");
    expect(keyOf(press("G", { metaKey: true, shiftKey: true }), "board")).toBe("ungroup");
    expect(keyOf(press(" ", { ctrlKey: true }), "source")).toBe("suggest");
    expect(keyOf(press(" ", { metaKey: true }), "source")).toBeNull();
  });

  it("Alt: the key's place counts when Option types a sign, else the letter", () => {
    expect(keyOf(press("å", { altKey: true, code: "KeyA" }), "board")).toBe("alignLeft");
    expect(keyOf(press("a", { altKey: true, code: "KeyQ" }), "board")).toBe("alignLeft");
  });

  it("a German keyboard: what is typed counts, not the place", () => {
    expect(keyOf(press("z", { ctrlKey: true, code: "KeyY" }), "board")).toBe("undo");
    expect(keyOf(press("y", { ctrlKey: true, code: "KeyZ" }), "board")).toBe("redo");
  });

  it.each([
    ["English", { shiftKey: true, code: "Slash" }],
    ["German", { shiftKey: true, code: "Minus" }],
    ["with a key of its own", { code: "KeyM" }],
  ])("? on a keyboard: %s", (_, held) => {
    expect(keyOf(press("?", held), "board")).toBe("shortcuts");
  });

  it("a key of another place is none here", () => {
    const at = (place: KeyPlace) => keyOf(press("Tab"), place);
    expect([at("board"), at("writing"), at("mindmap")]).toEqual([null, "indent", "subNode"]);
  });
});
