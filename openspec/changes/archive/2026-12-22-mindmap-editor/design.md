# Design

## Context

A Mermaid diagram on the board is its source and its box; Mermaid draws it to an SVG that the
engine keeps as a cached image (ADR-6HKVVHXA). `EditSession` and `editSource`/`setSource`/`endEdit`
already turn a series of source changes into one step of the history. The engine has no Svelte
(ADR-6HK9Y68F), and the page's Content Security Policy forbids inline styles in markup
(ADR-6HR8ZMTT). See proposal.md for the motivation.

A prototype and tests against Mermaid 13.0.0 showed:

- Every node in the SVG carries `data-ast`, the id the parser in
  `@mermaid-js/diagram-mindmap/language` gives the same node, with its range in the source.
- `mindmap.colorBy: depth | branch` is a setting of Mermaid. Colours are the theme variables
  `git0` (root) and `cScale1` to `cScale11`, their text `gitBranchLabel0` and `cScaleLabel<n>`.
  Those in the source's settings win over the configuration malzeit passes.
- The corner of a rounded box is the theme variable `radius`; malzeit's `base` theme has 5.
- Mermaid puts the first half of the main branches on the right and the rest on the left. No
  setting changes that. A layout registered through `registerLayoutLoaders` could.

## Goals / Non-Goals

**Goals:**

- An editor whose groundwork the flowchart editor (#194) and click to find (#192) can use.
- No second renderer and no second model of a mind map beside the source.

**Non-Goals:**

- A layout of our own, free positions, or keeping a main branch on its side.
- Dropping a dragged node between two siblings; Alt+Up and Alt+Down order them.
- Merging edits two people make to the same source at the same moment. The source is one value
  and the last one wins (ADR-6HM0645P).
- Icons and classes in the editor. They stay in the source as written.

## Decisions

### A layer over Mermaid's drawing

The editor lays transparent areas over the nodes of the drawing and keeps no positions of its own.
It reads the nodes' boxes from the SVG: parsed with `DOMParser` after its style element and style
attributes are cut out, so nothing breaches the policy, put into a hidden element, and measured with
`getBBox`. The geometry is in attributes, so it does not depend on the styles. The result is kept
per SVG.

Alternatives: drawing mind maps ourselves would mean a renderer to keep in step with Mermaid's, for
the board and both exports. Putting the SVG on the page in place of the image is what ADR-6HKVVHXA
rejected. This choice outlasts the change, so it gets a decision record.

### Edits are pure functions on the source

`web/src/engine/mindmap.ts` takes a source and gives the new one with the index of the node to
select. It parses with Mermaid's own parser and changes only the lines of the nodes concerned. A
node is known by its place in the source's order: its id changes with its name. Characters with a
meaning in Mermaid are written as entities (`#40;` for a bracket), the one form that works in every
shape.

The parser is loaded with the editor and the colour section, not with the page. Whether a source is
a mind map is told from its first keyword without the parser.

### Settings are edited line by line

The colours go into the front matter. A small function reads and writes one value in nested plain
YAML and leaves every other line alone. A YAML library would write the block anew and lose comments
and order. Settings in flow style (`mindmap: {colorBy: depth}`) are not understood; there the
colours are shown as Mermaid draws them, and the choice is disabled with a hint to use the source.

### Showing a source once it is drawn

The engine gets `drawSource(source, shift)`: it waits until Mermaid has drawn the source and then
changes source, size and position together, so that nothing jumps in between. `shift` gives the
offset that keeps the root in place. A `revertEdit` puts back what an open edit changed, so taking
back a new node leaves no step. The editor queues these calls and leaves out a source that a later
one has replaced.

`setSource` followed at once by `endEdit` leaves a diagram at its old size when Mermaid has not
drawn it yet. That is an existing bug of the source box and is fixed on its own; the editor does not
use that path.

### Keys

The editor's element has the focus, so its keys never reach the engine's key handler; keys with Ctrl
or Command, and Space, go on to it for undo, zoom and panning. One text field exists all the time and
gets the focus in the same moment as Tab or a typed character, so no key is lost while Mermaid draws.

### The row of diagram types

The Mermaid button is not a tool, so the row is state of the UI: open, it stands in the place of the
active tool's row. `M` still inserts a flowchart, because it is learned and quick. The six types are
those of the shortlist in #95 plus class diagrams; every other type can still be typed or pasted.
Each has a short example as its source.

## Risks / Trade-offs

- [A new Mermaid version may change the ids, the parser or the theme variables] → the version is
  pinned, and browser tests cover each action, each shape and the colours.
- [Main branches change sides while the user adds some] → accepted for now; the root stays in
  place. A layout of our own is a possible later change.
- [Two people edit one map at the same moment and one change is lost] → an edit is open only while
  one action or one name is under way, and in between the editor takes over what others did.
- [A large map is drawn again on every key while naming] → sources that are out of date are left
  out. A map of 200 nodes is measured while building; if a key takes more than 100 ms, naming
  draws after a pause as the source editor does.
- [Escaped characters are hard to read in the source] → only names that need them have them.
