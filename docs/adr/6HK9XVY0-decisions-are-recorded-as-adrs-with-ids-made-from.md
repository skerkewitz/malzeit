# ADR-6HK9XVY0: Decisions are recorded as ADRs with IDs made from the time and the title

**Context.** malzeit is built over many agent sessions, often on branches that run in
parallel. The kickoff talk on 2026-12-18 settled the platform, the delivery and the shape of
the collaboration, and a later reader needs to find out why things are the way they are.
Numbered records break as soon as two branches each take the next number.

**Decision.** Decisions are recorded as the `sker-adr` skill describes: the table in
`docs/ADR.md`, one file per record in `docs/adr/<ID>-<start-of-title>.md`, the ID made from
the time and a hash of the title. `python3 dev/new_adr.py "Title"` makes the ID, the file and
the row, and `python3 dev/check_adr.py` checks table, files and citations. It runs in CI. A
changed decision is a new record; an existing record is never edited.

**Alternatives.** Numbered ADRs: they collide on parallel branches. Keeping the reasons only
in the `design.md` of OpenSpec changes: that file belongs to one change and moves to the
archive with it, so the reason for a lasting decision would end up in an archive folder.

**Consequences.** IDs say nothing to a reader who has no table open, so the first mention of a
record in prose says what it decides. `dev/new_adr.py` and `dev/check_adr.py` are copies of
the scripts in `sker-adr`; when the skill's scripts change, the copies are updated on purpose.
