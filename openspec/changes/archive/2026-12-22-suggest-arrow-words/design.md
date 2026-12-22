# Design

## Context

A connector has a text on its line, written in a field that the Select tool opens (ADR-6HXBF8E1). The
connector tool has a row of choices below the toolbar (ADR-6HP8KHFY). Where the words show was settled with
three rough versions; ADR-6HXDHHVG has the choice and the reasons.

## Goals / Non-Goals

**Goals:**
- One click for a word, and nothing over the drawing.
- No key and no press taken from the next arrow.

**Non-Goals:**
- A set of words a team defines itself, or words chosen by what the arrow connects.
- The help page (issue #219).

## Decisions

**The engine knows the offer.** `EngineState.offeredArrow` is the id of the arrow drawn last while
words are offered for it. The tool reports the arrow, and the engine ends the offer with a press of the
tool, Escape, another tool, a word, or when the arrow is gone or locked. The interface only shows it.
Finding the new arrow in the interface from changes of the board was the alternative; it would have to
guess which change was a drawing. The offer is not in the board or in the messages to the room.

**The connector tool owns the field.** For Enter the tool opens the field the Select tool uses and
finishes it before the next press, so that this press already draws. `writeText` of the engine
switches to Select and stays for the quick bar.

**Grey words keep their tooltips.** They are `aria-disabled` and not `disabled`, so that they can say what
to do first, and a click on one does nothing.

**The row wraps.** In a window too narrow for one line the words go onto the next.

## Risks / Trade-offs

- [The words are overlooked, far from the arrow] → They turn from grey to black when an arrow is drawn,
  and the quick bar has them again.
- [Enter on a focused button must press it] → The engine leaves Enter to a button.
