# Design

## Context

A note's text is one property, and in a room its last value wins (ADR-6HM0645P). A text that is
being written is guarded by the dialog of ADR-6HVTBDXA, which works on an open field; a tick has
none. The server knows only how to add, remove and set objects (ADR-6HPH4VR6). Formatted text is
laid out in lines with markers (ADR-6HVXRQRS), and Ctrl+click on a link opens it (ADR-6HWPPGJK).

## Goals / Non-Goals

**Goals:**
- One gesture for what a note offers besides being picked: links and boxes.
- No tick and no colleague's text lost when two changes cross, and an undo that touches one box.

**Non-Goals:**
- Boxes in shapes and texts.
- Merging texts in general; a written text keeps the dialog.
- A change to the format, the messages or the server.

## Decisions

**A tick names its line by what it says.** `ticks.ts` describes a tick by the line without the
state of its box, which of the lines saying the same it is, and the state wanted. It finds the line
again after others were added or removed above it, where a line number would not.

**A `set` patch may carry its tick.** The patch holds the whole text, as before, and beside it the
tick that made it. `storedPatch` leaves the tick out, so it never travels. Patches with a tick can be
derived anew for another text (`reticked`), and the patch that takes one back carries the opposite
tick. The board derives an undo or redo step for the text of the moment before applying it. A new
kind of patch was the alternative; every reader of patches would have to know it.

**The later browser puts it right.** Someone else's text that arrives while an own tick is not
confirmed was ordered before the tick, so the tick's whole text will replace it. The session then
derives its pending ticks for the new text: a tick not sent yet is rewritten, and after one that is
already sent it sends the note's right text as one more change. Only the browser whose tick comes
later in the server's order sees this, so two browsers never correct each other. After a drop the
welcome is treated the same way for notes whose text someone else changed meanwhile.

**The Select tool treats boxes as it does links.** Its press, release and hover ask for the link or
box under the pointer. The engine's listener for links tells of boxes as well, and the tooltip says
"Tick" or "Untick". A second quick Ctrl+click makes the browser report a double-click, which is
ignored after a tick, so the note does not open.

ADR-6HX080GS records the gesture and the rule.

## Risks / Trade-offs

- [For a moment the others see the earlier tick go and come back] → About one round trip.
- [The later page closes, or loses its connection, before its correction is sent] → The earlier
  tick is lost, as with any two changes of one property.
- [Three changes of one note within a round trip] → One tick can still be lost.
- [Lines that say the same are told apart by their order] → Adding or removing one of them at the
  same moment can move a tick to its twin.
