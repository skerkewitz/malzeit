# Design

## Context

Escape is read in several places: the engine (`keyboard.ts`) gives up a drag before anybody else sees the key and has the last word on the
board; menus, popovers and editors take it on the way; `App.svelte` ends Zen Mode; the browser closes modal dialogs.

## Goals / Non-Goals

**Goals:** one order that holds everywhere, and a test that a new tool, panel or mode joins with one line.

**Non-Goals:** one listener for all of it. Each place keeps its own rules on focus (ADR-6J3JVQRP).

## Decisions

**The rule and its order are one record, written with this change,** "Escape is always safe, and pressed often enough leads back to the
plain board".

**The order on the board is one chain in `keyboard.ts`:** cropping, the words offered for an arrow, the selection, the tool. When all of
them had nothing to end, the engine tells its listeners (`onNothingToEnd`), as it does when the user moves the view, and the room's
session stops following. Alternative: the page asks whether the engine had something to do. Its listener runs before the engine's, so it
would have to guess.

**What lies over something goes first.** `coversPage` in `Popup.svelte` says whether a menu or a modal dialog is open, and what is open below
leaves the key alone then. Two listeners on the window both get a key that one of them stopped, so each also looks at `defaultPrevented`.

**A held key counts once.** The engine drops the repeats of Escape before anybody sees them. With one more step at the end, a key held a little too
long would otherwise go from a text to the empty selection and on to Select.

**The test presses until nothing changes.** `escape.spec.ts` holds a list of states, one line each: the name, how to get into it and what
shows that one is in it. Every line runs with the tool selection lock on and off.

## Risks / Trade-offs

- [Somebody who sketches with the pen presses Escape once too often and has to press `P` again] → Accepted in issue #457.
- [A new panel forgets Escape] → `docs/ui-philosophy.md` asks for its line in the test.
