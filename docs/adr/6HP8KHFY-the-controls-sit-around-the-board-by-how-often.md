# ADR-6HP8KHFY: The controls sit around the board by how often they are used, with a quick bar at the selection

**Context.** Until 0.2.0 one bar along the top held the tools, colours, widths, files, the room
and undo, and the inspector on the right showed little but a diagram's source, an image's
fields and the board's name. In use the top bar felt crowded, the inspector looked empty for
most objects, and the zoom display at the bottom right was hard to find. Changing the colour
of a shape meant a trip from the object to the top of the page. Four prototypes were built and
tried in the browser: A with a slim top bar and a style panel on the left (branch
`ui-a-sketch`), B with floating panels next to the selection (`ui-b-floating`), C with a docked
inspector that holds all styles (`ui-c-docked`), and D, C with a quick bar at the selection
(`ui-d-hybrid`). The owner liked the keys on A's tools, its menu with the board's name and the
zoom and undo at the bottom left; B's controls at the object; and C's inspector, its quiet
Share and "Only you". A's large blue Share button and its panel on the left were disliked.

**Decision.** The page follows prototype D. The toolbar at the top centre holds only the tools,
each with its key, Mermaid and the recognition switch. A menu at the top left holds open, save,
export and a new board or room, next to the board's name. Zoom out, the zoom percentage, zoom
in, undo and redo sit at the bottom left. The inspector stays docked on the right, 240 pixels
wide, and shows everything about the selection, or the style of the active tool when nothing is
selected, and the room's link; its header has the people or "Only you", a plain Share button
and the collapse button, and collapsed it becomes a small floating bar at the top right. A
quick bar appears at the selection with its colours and widths or note colours, Details or Edit
source, and Delete. It can be moved by a grip and pinned; a pinned bar or popover stays with its
own objects until it is unpinned, a tool other than Select or Lasso is picked, or its objects
are deleted. Popovers and the source editor open beside their object, never over it.
`docs/ui-philosophy.md` gives the principles behind this and how to place a new control.

**Alternatives.** A: the left panel moved the style away from both the object and the
inspector, and the top bar still had to hold the files. B alone: with every setting at the
object, long ones such as a diagram's source or an image's description cover the board, and
there is no place to see everything about a selection at once. C alone: every change goes
through the inspector at the edge of the page, the same trip as before for the most frequent
change.

**Consequences.** Colour and width are set in two places, the quick bar and the inspector, from
the same engine methods. The engine gets methods that act on given objects rather than on the
selection, so that a pinned bar keeps working after the selection moves on. The look of every
panel comes from shared CSS custom properties in `web/src/ui/global.css`. New settings go into
the inspector first and into the quick bar only if they are changed often. This amends
ADR-6HKVVH0Q: the inspector is 240 pixels wide and collapses to a floating bar rather than a
strip, the board's name moves out of it, and the source editor, still a modal dialog, opens
beside its diagram.
