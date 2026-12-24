# ADR-6J37YK5G: Boxes in the three texts of a connector are ticked, and a tick names its text

**Context.** Ctrl+click ticks a box of a checklist in notes, shapes and texts (ADR-6HXAY505). On connectors the same box was
drawn but could not be ticked (ADR-6HXBF8E1), because undo and the room keep a tick as a line of the one property `text`
(ADR-6HX080GS) and a connector has three texts. Issue #394 reports that as a fault: what looks the same should work the same.

**Decision.** A box in any of a connector's three texts is ticked as in a note: the click, the hand, the tooltip, the lock and
the group are the same. A tick names the property its text is in, and leaves that out for `text`. Undo, redo and a change of a
colleague that crosses a tick go text by text, so a tick at one end is never touched by a new text at the other.

The name stays in the browser, as the rest of a tick does. A room gets the whole text of the one property that changed, so
neither the messages nor the file format change, and an older malzeit in the room shows the tick.

**Alternatives.** Showing `- [ ]` as typed on connectors: honest, but the texts would read Markdown differently from all others.
Ticking only the text on the line, which is `text` already: no change to ticks, but two of three equal boxes would still be dead.

**Consequences.** Every object that shows a box lets it be ticked, but for Mermaid diagrams. A further kind of object with
several texts only has to say which one a formatted text is. This amends ADR-6HXBF8E1.
