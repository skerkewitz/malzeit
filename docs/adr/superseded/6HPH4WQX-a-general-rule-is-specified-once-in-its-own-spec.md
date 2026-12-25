# ADR-6HPH4WQX: A general rule is specified once, in its own spec, for every object type

**Context.** Some rules hold for every kind of object on the board: what one undo step is,
what a colour changes, what copy and paste carry, what a file and an export hold. The specs
record how an object type meets such a rule in two different places. The Mermaid change put
the diagram's undo rule into `undo-history`. The images change, a day later, kept the image's
undo, style and clipboard rules in `images`.

The two already disagree. `drawing-style` says a line colour changes every selected object but
notes and Mermaid diagrams, which includes images, and `images` says style leaves images
alone. The images change never touched `drawing-style`, so nothing pointed at the clash. Most
other statements of this kind already sit in the rule's spec.

**Decision.**

- How an object type meets a general rule is specified in the rule's spec: `drawing-style`
  says which types a colour changes, `undo-history` what one change is for each type.
- A type's own spec keeps what is particular to that type.
- The proposal of a new object type says, for each of these specs, what it changes there or
  "no change": `selection`, `eraser`, `connectors`, `move-and-resize`, `drawing-style`,
  `quick-bar`, `inspector`, `clipboard`, `undo-history`, `shared-board`, `board-files` and
  `board-export`.
- Both rules are in `openspec/config.yaml`, which OpenSpec gives to every change.

**Alternatives.** The type's spec holds all its answers, as `images` did. A new type is then
mostly one new spec, and everything about a type is in one place. But a general sentence such
as "every selected object" is then true only for a reader who has read every type's spec,
which is how the clash above came about; and more text would have to move, because most
statements already sit in the rule's specs. No convention, with only the clash fixed: each
proposal keeps choosing for itself, and the first two chose differently.

**Consequences.** A new object type touches up to twelve specs; the list makes that a step of
its proposal. What an image does is spread over several specs. A follow-up change moves three
requirements from `images` to `undo-history`, `drawing-style` and `clipboard` and names images
in the `drawing-style` requirement. It waits for the shapes change, which edits the same
requirement. This amends ADR-6HK9Y0TY.
