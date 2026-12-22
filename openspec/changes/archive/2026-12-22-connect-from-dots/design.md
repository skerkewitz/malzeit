# Design

## Context

The prototype on the branch `poc-connect-dots` settled the gestures and the distances. Its code is a
draft to take from. Ends already stick by fractions of the target's box, and every browser derives the
rest from the board (ADR-6HRMMRE9), so nothing new has to be stored.

## Goals / Non-Goals

**Goals:**
- One rule for connection points, used by all three ways to place an end.
- No change of the file format, the messages or the server.

**Non-Goals:**
- Selecting a shape right after it is drawn. The shape tool stays active, as `tool-selection` says.
- A key for adding a connected shape, and dots on texts, images and diagrams.
- Words for arrows drawn from a dot; the connector tool and the quick bar have them.

## Decisions

**Connection points are computed from the outline.** The point is where the line from the middle of a
side to the middle of the box first meets the object's outline polygon. On most shapes that is the middle
of the side; on the cloud it is on a bulge. A list of points per kind was the alternative: it would let a
kind choose better points, as Miro's triangle does, but no kind of ours needs that. Such a kind can
override the rule later. An end at a point is stored as any other binding, so older boards and pages
read it.

**Snapping sits in one function.** It takes a point and gives the target, the place and the point it
snapped to. The connector tool, the handle of an end and the dots all call it. Limiting it to the dots
was the alternative; the same gesture would then end differently depending on the tool.

**The Select tool owns the dots.** They depend on its selection and its drags. Geometry, placing and
drawing are functions in a module of their own, because `select.ts` is long already. The dots have a blue
unlike the selection's, so that they do not look like handles.

**A press on a dot ends writing.** While a field is open, the object it belongs to shows the dots, and
not the selection, because a double-click opens a text with nothing selected. The press closes the field
first and then reads the object again, as its size and text may have changed. Making Enter end writing
was the alternative; notes and shapes hold several lines, so it stays a line break.

**The arrow waits outside the board.** While the menu is open the arrow is a preview of the tool, which
others in a room see as work in progress. The pick then adds object and arrow as one operation. Adding
the arrow at once would make two steps of it in the history. The tool's `finish` puts it on the board, so
a change of tool, undo and closing the page cannot lose it.

**The engine remembers the last connector drawn.** It keeps the id and a copy, and reads the object from
the board while it is there. The style of new connectors was the alternative; it shares colour and width
with shapes and the pen, so an arrow would change colour with the last thing drawn.

**A picked text starts empty on the board.** The connector needs something to stick to. The text tool
removes a text that was empty when opened and still is when closed.

A decision record covers the connection points and snapping, which change what "an end stays where it is
put" meant.

## Risks / Trade-offs

- [An end jumps when the user aims beside a point] → 12 pixels only, the point shows filled before the
  release, and Ctrl places freely.
- [A dot covers something the user wants to press] → Corner handles win over dots, and Shift+click passes
  through to the object.
- [A colleague deletes the first object while the menu is open] → The arrow keeps its place and its start
  binding, as any connector does. The prototype was not tried in a room, so a browser test covers it.
- [A double-click on a dot would open what appears under it] → A double-click after a press on a dot is
  ignored.
