# ADR-6HZZE9HR: The Mermaid source editor is a panel beside a usable page, and the engine asks it for typed text before it ends the edit

**Context.** ADR-6HKVVH0Q made the source editor modal, for two reasons: several editors could
otherwise be open on one diagram, and the board would change underneath while someone types. The
app opens one editor at a time anyway, and in a room the board changes while someone types,
whatever the editor is. The modal editor has a price: one cannot look around a large board while
writing, and a click on a part of the diagram cannot lead to its source (issue #192). It also hid a
risk. Undo, export, inserting and others end the edit of a source in the engine. Typed text reaches
the board 300 ms after the last key, so an action in between could lose it, or leave an editor open
whose text goes nowhere.

**Decision.** The source editor is a panel over the page that does not dim or block it. Whoever
types a source hands the engine two functions with the edit. One gives the text the board does not have
yet. The engine calls it before it ends the edit, copies the diagram or records another change to it.
The other says that the edit is over, whatever ended it, and the editor closes on it. An editor
therefore never decides by itself that an edit has ended, and new actions in the engine need no
knowledge of the editor. A change to the diagram itself, such as moving it, does not close the
editor: the typing so far is recorded as a step before that change, and the edit goes on after it.

**Alternatives.** Closing the editor in the page before each action that could end the edit: every
new action would have to remember it, and one forgotten loses text without a sign. Sending every
key to the board at once: Mermaid would draw each half-typed word, and the editor could still stay
open after the edit. Keeping the edit open through undo and export: undo would have to decide
between the typing and the board's history, and the history would no longer have one step for one
session. Keeping the board's keys working while the panel is open: letters are tools there, so a
click on the diagram and the next word would switch tools; the panel takes the focus back instead.

**Consequences.** The board can be panned with the middle button and zoomed with the wheel while a
source is written; Space types a space. Saving and exporting close the editor, as they end a note being
written. The inspector's source box uses the same two functions, and starts a new edit when keys follow an
edit that undo ended. In a room the last value of the source still wins (ADR-6HM0645P): typing after a
colleague changed the source replaces their change, but an editor in which nothing was typed shows it
and leaves it.
