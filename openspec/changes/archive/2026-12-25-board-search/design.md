# Design

## Context

The board is drawn on a canvas, so the browser cannot search it. The layout of every text is there already: the engine keeps the lines, runs and places of
Markdown and plain text in order to draw them, and tells links by them.

## Goals / Non-Goals

**Goals:** typing that stays smooth on a board of 4,000 objects; hits that are right while others change the board.

**Non-Goals:** replacing, regular expressions, whole words, searching other boards.

## Decisions

**Every letter searches the whole board, without an index** (ADR-6J43QH7Q). Each type of object names its texts (`reads` in its definition), and the text as it
reads, folded to one case and without accents, is kept with the object, which never changes: a changed object is a new one. So a letter costs one search
in a short string for each object, and a change of the board costs only the objects that changed.

**One hit for each object and text,** not one for each time the words occur. Somebody looks for the note, and a word that occurs six times in it would take six presses to pass.

**Reading order** is what the eye does: in lines from the top, each from the left, where objects belong to one line whose tops differ by less than half
the lower one's height. A frame is one object in that order, with what it holds right after its name.

**The hits are marks on the live layer, not a selection.** A selection would bring up the quick bar and the inspector at every step, and be shown to the others in a room. Closing the
search selects the present hit, as Escape after writing selects what was written in, so that the next key can act on it.

**Typing goes to a hit in sight first.** Otherwise the view would jump away with the first letter, before the word is complete. A present hit stays the present one as
long as it is one. When it is deleted, the hit that comes to its place in the list follows it, and the view stays, because somebody else may have deleted it.

**The words themselves are marked in the present hit,** since the layout says where each letter is. Not in a diagram, which Mermaid draws, and not for an image, whose name
is not on the board. A connector's hit is marked around its text and not around the whole line.

**The view never zooms out.** An object larger than the window shows its text, and where that does not fit either, the first of the words. Letters below 8 pixels
cannot be read, so the view zooms until they have 13, or to 100% where that comes first.

**The page has the key, the engine the search.** Opening ends what is written or edited as Zen Mode does (ADR-6J3F3EKB), with the same question first where two people changed one text. In a dialog
the browser's own search opens, as what is written there is page text. The close button does what Escape does.

## Risks / Trade-offs

- [The browser's own search cannot be reached with its key] → It finds nothing on the board, and the browser's menu still has it.
- [A search for "a" marks hundreds of objects] → The marks are thin lines, drawn only where they are in sight.
