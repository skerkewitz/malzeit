# ADR-6HX080GS: A tick on a checklist box is a Ctrl+click and changes one line, not the whole text

**Context.** Markdown notes show `- [ ]` and `- [x]` as boxes, and issue #153 asks for ticking them
without opening the note. A click on a note picks it, a drag moves it, a double-click opens it, and
Ctrl+click opens a link in it (ADR-6HWPPGJK). Ticking changes the note's text, which is one
property whose last value wins (ADR-6HM0645P). The dialog for two writers (ADR-6HVTBDXA) guards an
open field, and a tick has none. So two ticks that cross on the network would leave one, and
undoing a tick would put the whole old text back, also over a tick or a text a colleague has made
since.

**Decision.** Ctrl+click or Cmd+click on a box in a Markdown note ticks or unticks it, with Select
or Lasso active, as it opens a link. A hand and a tooltip, "Tick" or "Untick" with the click, show
it. Every other gesture does what it does on the rest of the note. A locked note is not ticked.

A tick means one line set to ticked or not. The browser that made it keeps that beside the text it
sends. The line is named by what it says, and by its order among lines that say the same. When a
colleague's text for the note arrives while the tick is not confirmed, the server has put that text
first. The browser then makes the tick on the colleague's text and sends the result. Undo and redo
change that box in the text the note has by then. When the line is gone or says something else, the
tick, the undo or the redo does nothing.

**Alternatives.** A plain click ticks: quicker and easier to find, but links and boxes would then
follow two rules, and a note could not be picked by its boxes. Accepting the losses: the least
work, but the undo loses a colleague's change without any bad timing. A patch that ticks a line,
applied by the server: no gap at all, but the server knows only how to add, remove and set objects
(ADR-6HPH4VR6) and would have to read texts. Ticks as a property beside the text: the two would
drift apart when lines are edited, and the file format would change.

**Consequences.** Nothing new travels or is saved. The server's order makes one browser the later
one, so only that one sends a correction and two browsers never correct each other. For about one
round trip the others can see the earlier tick go and come back. If the later person's page closes
or loses its connection in that moment, the earlier tick is lost, and so can one be when three
people change the same note within one round trip. A written text still replaces or asks as before.
This amends ADR-6HM0645P and ADR-6HVTBDXA for ticks. Boxes in shapes and texts are not ticked yet.
