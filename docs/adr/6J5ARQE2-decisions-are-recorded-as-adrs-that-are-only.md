# ADR-6J5ARQE2: Decisions are recorded as ADRs that are only replaced as a whole, and their folder is their status

**Supersedes.** ADR-6HK9XVY0

**Context.** malzeit is built over many agent sessions, often on branches that run in parallel, and a later reader
needs to find out why things are the way they are. IDs made from the time and the title keep records from colliding,
which numbers do not. Two things of the first scheme went wrong in the first week (issue #445). Every new record added a row at the
end of one table in `docs/ADR.md`, so parallel pull requests conflicted there, at least five of them in milestone 0.13.2.
And a record could be amended by later ones: 32 of 132 were, the one on vector objects and the JSON file six times, so that
what holds had to be put together from several records.

**Decision.** Decisions are recorded as the `sker-adr` skill describes, from version 2.0.0 of `sker-project` on.

- One file per record, `<ID>-<start-of-title>.md`, the ID made from the time and a hash of the title.
- The folder is the status. `docs/adr/` holds the active records, `docs/adr/superseded/` the replaced ones. There is no table.
- A record is never edited or amended. A decision that makes an older one wrong, even in part, replaces it as a whole: the
  new record names it in its line **Supersedes.** and states everything that holds, and the old file moves. A decision that only
  adds something is an ordinary new record.
- `python3 dev/new_adr.py` makes a record and moves what it replaces, `python3 dev/check_adr.py` checks files, folders, links and
  citations and runs in CI, and with `--list` it prints all records.

**Alternatives.** Two lists, one of the active and one of the replaced records: easy to read on GitHub, but each new record would
still add a line where every other branch does. A table made by a workflow after each merge: it would have to push to a protected
branch. Keeping amendments: less to write for a small change, and more to read ever after. Numbered records, or the
reasons only in the `design.md` of OpenSpec changes: numbers collide on parallel branches, and that file moves to the archive with its change.

**Consequences.** Branches that each add a record merge without a conflict. Two that replace the same record are found by the check
only after the second merge. GitHub shows the starts of the titles and no full ones. A small change to a large
decision means writing the whole decision again, which is a reason to keep records small. The records that were amended before this are
gone through once; until then some active ones hold only in part. An ID says nothing to a reader, so the first mention of a record in
prose says what it decides. The scripts in `dev/` are copies of those in the skill and are updated on purpose.
