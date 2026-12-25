# ADR-6J5PDGMN: A number that is being typed is a preview on the typing person's board alone

**Context.** A number typed into the inspector reached the board only when the field was left, so finding the right value took
several tries (issue #496). Typing 120 passes through 1 and 12, and one typed number is one change to undo.

**Decision.** While a number is typed, the board shows what leaving the field would make of it, and nothing is changed until then.
Every field for a number does this through `numberField` in `web/src/ui/typedField.ts`, which asks for the preview as well as for the
change. The engine keeps how to make a preview and not the objects it made, and makes it again whenever the board changes, so that
nothing comes back that somebody else changed or deleted. A preview stays on the page of the person who types, as those of colours,
widths and opacity do.

**Alternatives.** A change with each digit, joined to one step afterwards: the others would see 1 and 12 as real values, and Escape
would have to undo on a board that others change meanwhile. Sending previews to the room, as a drag is: the others would see values nobody
means, and a drag shows them each place on purpose.

**Consequences.** A new field for a number has to say how it shows on the board. What a preview shows and what the change makes come from the
same function. Values on the way show too, such as a width of 1.
