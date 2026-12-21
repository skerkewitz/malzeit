# Design

## Context

Enter in the Select tool called `SelectTool.writeShape`, and the More menu called the engine's
`writeShape`, both for shapes only. A double-click on a note or text already opened it through
`openForWriting` at the middle of its box, with the selection cleared.

## Decisions

- One method, `SelectTool.writeText(id)`, opens a shape, note or text: a shape through its shape
  text as before, a note or text the way a double-click does. Double-click, Enter and the menu
  all use it, so the three cannot drift apart.
- The engine API `writeShape` becomes `writeText` and accepts a shape, note or text. The only
  caller is the quick bar.
- The tool stays Select while writing, as after a double-click: Escape returns to selecting.

## Risks / Trade-offs

- Enter on a mermaid diagram still does nothing; its source editor stays on the double-click and
  the menu's Edit source. That is a separate decision if it is wanted.
