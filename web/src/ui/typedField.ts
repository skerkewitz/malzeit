// How typing in a field of the inspector ends (inspector spec, "Typing in the inspector's fields"), the
// same way for every field: `{@attach numberField(…)}` for a number, `{@attach textField(…)}` for text.
// What was typed is taken when the field is left, and before a press elsewhere does anything, as that
// press can select other objects. Enter leaves a field of one line, and Escape every field: a text is
// kept then, and a number dropped. The keys then go to the board again. In a field for a number the arrow keys up and down
// go a step, and with Shift ten (keyboard-shortcuts spec, "Shift and Ctrl change a step"); the browser knows only the one.
//
// The functions are asked when they are needed, so a control passes closures and not the values
// of its props: `shown: () => shown`. A field for a number gets its value from there and has no `value` of its own: it
// follows what `shown` reads, and keeps what somebody is typing. A field for one object of its own, such as a frame, stands in a
// `{#key}` with the object's id, and gives what was typed to that id.
import type { Attachment } from "svelte/attachments";
import { on } from "svelte/events";
import { keepShown } from "./fieldValue.svelte";

type Field = HTMLInputElement | HTMLTextAreaElement;

interface Typing {
  /** What the field shows while nobody types in it, which it shows again afterwards. */
  shown: () => string;
  /** Takes what was typed. */
  take: (text: string) => void;
}

/** Gives the keys to the board, or to an editor on it such as the mind map's. */
export function leave(field: Field): void {
  field.blur();
  document.querySelector<HTMLElement>('[role="application"]')?.focus();
}

/** Goes `steps` steps on from the number in the field, up to its limits, as the browser does for one step: with the
 * same events, and without any where there is nowhere to go. */
export function goSteps(field: HTMLInputElement, steps: number): void {
  const from = Number(field.value);
  const [step, min, max] = [Number(field.step) || 1, field.min === "" ? -Infinity : Number(field.min), field.max === "" ? Infinity : Number(field.max)];
  // Without the last digits that adding tenths leaves.
  const to = Number(Math.min(max, Math.max(min, from + steps * step)).toFixed(6));
  // A number from elsewhere can lie outside the limits, and does not come back by a step away from them.
  if ((to - from) * steps <= 0) return;
  field.value = String(to);
  field.dispatchEvent(new Event("input", { bubbles: true }));
  field.dispatchEvent(new Event("change", { bubbles: true }));
}

function typedField(typing: Typing | null, escape: "keeps" | "drops"): Attachment<Field> {
  return (field) => {
    /** Whether something was typed that is not taken yet. */
    let open = false;

    function settle(): void {
      if (!open) return;
      open = false;
      typing?.take(field.value);
      show();
    }

    function show(): void {
      if (typing) field.value = typing.shown();
    }

    function onInput(): void {
      open = true;
    }

    function onKey(e: KeyboardEvent): void {
      const { key } = e;
      // Keys are the field's.
      e.stopPropagation();
      if (e.shiftKey && (key === "ArrowUp" || key === "ArrowDown") && field instanceof HTMLInputElement && field.type === "number") {
        e.preventDefault();
        if (!field.readOnly) goSteps(field, key === "ArrowUp" ? 10 : -10);
        return;
      }
      if (e.isComposing || !(key === "Escape" || (key === "Enter" && field instanceof HTMLInputElement))) return;
      e.preventDefault();
      if (key === "Escape" && escape === "drops") {
        open = false;
        show();
      }
      leave(field);
    }

    function pressed(e: PointerEvent): void {
      if (document.activeElement === field && e.target !== field) field.blur();
    }

    // `on` and not addEventListener: a popup that closes takes the field away in the middle of Svelte's update,
    // and the browser says then that it changed.
    const stops = [
      on(field, "input", onInput),
      // The arrow keys of a number field change it a step at a time, each taken at once.
      on(field, "change", settle),
      on(field, "blur", settle),
      on(field, "keydown", onKey),
    ];
    // A text that is taken while it is typed has nothing to lose, and stays open beside a button such as Undo.
    if (typing) stops.push(on(window, "pointerdown", pressed, { capture: true }));
    if (typing && escape === "drops") keepShown(field, typing.shown, () => open);
    return () => {
      for (const stop of stops) stop();
      // Not every browser says that a field which goes away was left.
      settle();
    };
  };
}

/** For a field with text; without `typing` for one whose text is taken while it is typed. */
export const textField = (typing: Typing | null = null): Attachment<Field> => typedField(typing, "keeps");

/** For a field with a number: one left empty or with no number in it shows what it had. */
export function numberField({ shown, take }: { shown: () => string; take: (value: number) => void }): Attachment<Field> {
  return typedField(
    {
      shown,
      take(text) {
        const value = Number(text);
        if (text.trim() !== "" && Number.isFinite(value)) take(value);
      },
    },
    "drops",
  );
}
