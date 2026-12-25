# ADR-6HKVVH0Q: Selection attributes are edited in an inspector beside the board, long text in a window-modal editor

**Context.** A Mermaid diagram is edited through its source, which can run to dozens of lines.
Until now everything that changes an object sits in the toolbar (colour, width) or happens on
the board itself (writing a note). More attributes will follow: the owner wants diagrams to
become styleable later, and other objects will gain settings too. A place for them has to
exist before the first one that does not fit into a toolbar button.

**Decision.** The page has an inspector, a panel along the right edge of the window that shows
the attributes of the selection; for now, the source of a single selected Mermaid diagram. It
is open on the first visit and can be collapsed to a narrow strip; the browser keeps that
choice. The board takes the rest of the window, so nothing on it hides under the panel. Text
too long for the panel opens in a separate editor: a dialog that floats above the page,
dims it and blocks it until it is closed, so there is only ever one, and it can be moved and
resized.

**Alternatives.** Editing the source on the board, like a note: a long source would cover the
diagram it describes, and the board's text field has no room for an error message. A panel
that appears only while a diagram is selected: the board would change width with every click.
A floating editor that leaves the page usable: several could be open on one diagram, and the
board would change underneath while the user types.

**Consequences.** With the inspector open the board is 280 pixels narrower; on a small window
the toolbar may wrap. Later attributes (diagram styles, colours of notes) get their place in the
inspector rather than in the toolbar. While the editor is open nothing else on the page
reacts, which keeps an edit to one step in the history but means closing it to look around
the board.
