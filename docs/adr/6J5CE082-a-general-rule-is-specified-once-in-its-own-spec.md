# ADR-6J5CE082: A general rule is specified once, in its own spec, and openspec/config.yaml lists the specs a new object type goes through

**Supersedes.** ADR-6HPH4WQX, ADR-6HXKRWZZ

**Context.** Some rules hold for every kind of object on the board: what one undo step is, what a colour changes, what
copy and paste carry, what a file and an export hold. The first specs recorded how an object type meets such a rule in
two places. The Mermaid change put the diagram's undo rule into `undo-history`; the images change, a day later, kept
the image's undo, style and clipboard rules in `images`. The two soon disagreed: `drawing-style` said a line colour
changes every selected object but notes and diagrams, which includes images, and `images` said style leaves images
alone.

The proposal of a new object type therefore goes through a list of specs. That list first stood in a decision record.
`arranging`, `layout` and `frames` came later and never got into it, although every type is grouped, locked, aligned
and put into frames, because a record is not edited and each addition would have needed a record of its own.

**Decision.**

- How an object type meets a general rule is specified in the rule's spec: `drawing-style` says which types a colour
  changes, `undo-history` what one change is for each type.
- A type's own spec keeps what is particular to that type.
- The proposal of a new object type says, for each spec on a list, what it changes there or "no change".
- The list is the one in `openspec/config.yaml`, which OpenSpec gives to every change, and nowhere else. A change that
  adds a spec with a rule for every object type adds the spec to the list in the same pull request and needs no record
  for it.

**Alternatives.** The type's spec holds all its answers, as `images` did: everything about a type is in one place, but
a sentence such as "every selected object" is then true only for a reader who has read every type's spec, which is how
the clash came about. No convention, with only the clash fixed: each proposal keeps choosing for itself, and the first
two chose differently. A record for each addition to the list: three specs went by without one, and the records would
only repeat the list.

**Consequences.** A new object type touches many specs; the list makes that a step of its proposal. What an image does
is spread over several specs.
