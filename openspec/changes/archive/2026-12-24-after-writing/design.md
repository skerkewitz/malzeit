# Design

## Context

See proposal.md, "Why". Each kind of text has its own writer (`note.ts`, `text.ts`, `shapeText.ts`, `connectorText.ts`,
`frameName.ts`). Only the first two told anyone that Escape ended writing, and with Select active nobody listened.

## Goals / Non-Goals

**Goals:** one rule for what is selected after writing, and one for Enter, both without exceptions by kind.

**Non-Goals:** what Escape does in the fields of the inspector; drags; new entries in the menus.

## Decisions

**Every writer says that Escape ended writing.** `ToolContext.written` is told the object, and the engine selects it if it is still on
the board. With another tool than Select it goes on as `used` does, so Keep the tool keeps its meaning: the tool stays, and nothing
is selected. Moving the focus to a control tells nobody, as before.

**A press is asked again after writing ended.** `SelectTool.down` ends writing and then finds out what the press does, since ending
can change the object: a Markdown shape shrinks to its formatted text. A press on a dot keeps its own way. The record made with this
change says why the press does more than end writing.

**Enter goes the way of the double-click.** It opens the editors through `openDiagramEditor` and cropping through `SelectTool.crop`. An
inner frame still opens nothing, as its name is not on the board.

**A held Enter belongs to who took its first press.** The browser repeats the key, and the repeats go to whatever has the focus by then: a
line break in the note just opened, or the end of the cropping just begun. Once the board took an Enter, a listener that comes before
all others drops the repeats until the key is pressed anew. This is one place for all editors, those of the UI included.

**Enter on a focused button presses the button**, as it did for the words offered for an arrow. Otherwise Enter would open the
diagram's editor instead of the button that was reached with Tab.

## Risks / Trade-offs

- [A press that was only meant to end writing can now drag what it hits] → As at any other time; Ctrl+Z takes it back, and the pointer shows it before.
