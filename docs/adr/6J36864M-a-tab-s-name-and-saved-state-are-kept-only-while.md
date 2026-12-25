# ADR-6J36864M: A tab's name and saved state are kept only while its board is the one the browser keeps

**Context.** The browser keeps one board for all tabs (ADR-6HKP79KV), the one that changed last. A write always held the
whole board, so saving or renaming in a tab that was behind put its old board in place of the newer one of another tab,
and objects drawn there were lost (issue #365). Moving the view asks which tab wrote last, but two tabs can show the
same board, and a name given in either should stay.

**Decision.** Each change of the kept board's objects gets an id, stored beside the board. A tab remembers the id of the
board it opened or wrote. Its name and saved state are written only while the kept id is still that one, asked at
the moment of writing. In a tab that is behind they stay in that tab, and go into the kept board when the board changes
there. The kept board keeps its own name until then.

**Alternatives.** Asking which tab wrote last, as for the view: opening a second tab makes that one the last, so a name
given in the first would be lost though both show the same board. Writing only the new name into the kept board: it would
give the newer board the name of another one, and its next save would go to a file of that name. Bringing a tab that is
behind up to date: it would replace what the user sees there.

**Consequences.** A name given in a tab that is behind is gone after a reload if nothing was drawn there since, as is that
tab's board. A change of the board in such a tab still replaces the newer board, as "Several tabs" in
`board-storage` says. The view goes by the last tab as before.
