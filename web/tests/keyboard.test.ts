// What each key does on the board, while writing Markdown and with a style: every key with every
// combination of modifiers, on an English, a German and a macOS keyboard. The snapshot was made before the keys came
// into one table (ADR-6J3JVQRP), so a difference is a key that changed.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createKeyboard, type KeyboardContext } from "../src/engine/keyboard";
import { writingKey } from "../src/engine/markdownKeys";
import { styleKey } from "../src/ui/copiedStyle";

type Listener = (e: KeyboardEvent) => void;
let listeners: Listener[] = [];

beforeEach(() => {
  listeners = [];
  vi.stubGlobal("window", { addEventListener: (type: string, l: Listener) => type === "keydown" && listeners.push(l), removeEventListener: () => {} });
  vi.stubGlobal("document", { querySelector: () => null });
  for (const name of ["Element", "HTMLElement", "HTMLInputElement", "HTMLTextAreaElement", "HTMLButtonElement"]) vi.stubGlobal(name, class {});
});
afterEach(() => vi.unstubAllGlobals());

const LETTERS = [..."abcdefghijklmnopqrstuvwxyz"];
const NAMED = ["Enter", "Escape", "Delete", "Backspace", "Tab", "PageUp", "PageDown", "Home", "End", "F2", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
const codeOf = (letter: string) => `Key${letter.toUpperCase()}`;

/** The keys of a layout as [what it types, its place on the keyboard]; macOS types signs with Option. */
const LAYOUTS: Record<string, (alt: boolean) => [string, string][]> = {
  english: () => [...LETTERS.map((l): [string, string] => [l, codeOf(l)]), ...NAMED.map((n): [string, string] => [n, n]), ["1", "Digit1"], ["/", "Slash"]],
  german: () => [["z", "KeyY"], ["y", "KeyZ"]],
  macOS: (alt) => (alt ? LETTERS.map((l): [string, string] => ["å", codeOf(l)]) : []),
};

function* presses(): Generator<[string, KeyboardEvent]> {
  for (const [layout, keys] of Object.entries(LAYOUTS)) {
    for (let held = 0; held < 16; held++) {
      const [ctrlKey, metaKey, altKey, shiftKey] = [8, 4, 2, 1].map((bit) => (held & bit) > 0);
      for (const [typed, code] of keys(altKey)) {
        const key = shiftKey && typed.length === 1 ? typed.toUpperCase() : typed;
        const name = [ctrlKey && "Ctrl", metaKey && "Meta", altKey && "Alt", shiftKey && "Shift", code].filter(Boolean).join("+");
        const e = { key, code, ctrlKey, metaKey, altKey, shiftKey, repeat: false, isComposing: false, target: null, preventDefault: () => {}, stopPropagation: () => {}, stopImmediatePropagation: () => {} };
        yield [`${layout} ${name}`, e as unknown as KeyboardEvent];
      }
    }
  }
}

/** Every press by what it did. */
function outcomes(press: (e: KeyboardEvent) => string | null): Record<string, string[]> {
  const found: Record<string, string[]> = {};
  for (const [name, e] of presses()) {
    const what = press(e);
    if (what) (found[what] ??= []).push(name);
  }
  return found;
}

it.each([true, false])("the keys of the board, with something selected: %s", (selected) => {
  let done: string[] = [];
  const answers: Record<string, unknown> = { selected, locked: false, offering: false, endCrop: false, endSearch: false, giveUpDrag: false, endNudge: undefined };
  const board = new Proxy({} as KeyboardContext["board"], {
    get: (_, name: string) => (...args: unknown[]) => {
      if (name in answers) return answers[name];
      done.push([name, ...args.filter((a) => typeof a !== "object")].join(" "));
      return undefined;
    },
  });
  const nothing = () => {};
  createKeyboard({ tool: () => ({}) as ReturnType<KeyboardContext["tool"]>, dragging: () => false, viewOnly: () => false, heldChanged: nothing, cursorChanged: nothing, board });
  expect(
    outcomes((e) => {
      done = [];
      let taken = false;
      e.preventDefault = () => void (taken = true);
      for (const l of listeners) l(e);
      return done.length || taken ? `${done.join(", ") || "nothing"}${taken ? "" : ", and the browser gets it"}` : null;
    }),
  ).toMatchSnapshot();
});

it("the keys of writing", () => {
  expect(outcomes(writingKey)).toMatchSnapshot();
});

it("the keys of styles", () => {
  expect(outcomes(styleKey)).toMatchSnapshot();
});

it("K alone reaches a board that is only looked at, where the laser pointer changes nothing", () => {
  const done: string[] = [];
  const board = new Proxy({} as KeyboardContext["board"], { get: (_, name: string) => () => (name === "giveUpDrag" ? false : done.push(name) > 0) });
  let dragging = false;
  const nothing = () => {};
  createKeyboard({ tool: () => ({}) as ReturnType<KeyboardContext["tool"]>, dragging: () => dragging, viewOnly: () => true, heldChanged: nothing, cursorChanged: nothing, board });
  for (const [, e] of presses()) for (const l of listeners) l(e);
  expect(new Set(done)).toEqual(new Set(["toggleLaser"]));
  done.length = 0;
  dragging = true;
  for (const [, e] of presses()) for (const l of listeners) l(e);
  expect(done).toEqual([]);
});
