# ADR-6HXKRWZZ: The list of specs for a new object type is kept in openspec/config.yaml

**Context.** The proposal of a new object type goes through a list of specs and says for each
what it changes there. ADR-6HPH4WQX names the twelve of them in its own text. `arranging`,
`layout` and `frames` came later and never got into the list, although every type is grouped,
locked, aligned and put into frames. A record is not edited, so each addition to the list
would need a record of its own.

**Decision.** `arranging`, `layout` and `frames` join the list. From now on the list is the one
in `openspec/config.yaml`, which OpenSpec gives to every change, and nowhere else. A change
that adds a spec with a rule for every object type adds the spec to that list in the same pull
request and needs no record for it. The rest of ADR-6HPH4WQX stays.

**Alternatives.** A record for each addition, as before: three specs went by without one, and
the records would only repeat the list.

**Consequences.** A new object type goes through fifteen specs. The list in ADR-6HPH4WQX is
the one of its day. This amends ADR-6HPH4WQX.
