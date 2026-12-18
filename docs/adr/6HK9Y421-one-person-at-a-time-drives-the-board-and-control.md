# ADR-6HK9Y421: One person at a time drives the board, and control is handed over

**Context.** After the owner has drawn something, colleagues usually have questions. Then the
roles should switch: the other person controls the board and the owner watches. Teams offers
"give control" for a shared screen, but it lags too much to draw with.

**Decision.** At any moment exactly one participant, the driver, changes the board. Everyone
else watches it live. Control can be handed to another participant. How control is asked for
and given is left to the spec.

**Alternatives.** Everyone draws at the same time, as in Miro: that needs conflict handling
between edits and is much more work. It can come later, with a record that supersedes this
one.

**Consequences.** Edits cannot conflict, because the server receives them from one source. A
watcher cannot add anything without getting control first.
