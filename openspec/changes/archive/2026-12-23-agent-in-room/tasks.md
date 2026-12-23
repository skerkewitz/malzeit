# Tasks

## 1. The rules for objects

- [x] 1.1 `agent/malzeit-room/objects.json` and the check that interprets it; verified by `agent/tests/test_objects.py` over the newest boards in `web/tests/fixtures/`
- [x] 1.2 `testdata/objects/` with drawable and undrawable objects of every type and a README; verified by running the cases in `agent/tests/` and in `web/tests/`
- [x] 1.3 A Vitest test that compares the file's words, colours, limits and version with the app's; verified by changing one entry and seeing it fail
- [x] 1.4 Lint, Python 3.9 grammar and tests of `agent/` in `dev/verify.py`, `check.yml` (3.9, 3.14 and Windows) and `CLAUDE.md`; verified by `python3 dev/verify.py ruff agent` and a green CI run

## 2. In the room

- [x] 2.1 Join, stay, connect again, leave, the version and "(AI)" in the name; verified by `agent/tests/test_room.py` against a real server, one test for each scenario
- [x] 2.2 Commands over a local port with a key; verified by tests for a wrong key, a file left by a crash and a second join, also on Windows in CI
- [x] 2.3 `read`; verified by tests with a change by somebody else and with handwriting

## 3. Changing the board

- [x] 3.1 The tool's own way to apply patches; verified by the cases in `testdata/rooms/changes/`
- [x] 3.2 `change`: short names, starts of ids, ends that stick, locked objects, and all mistakes at once; verified by `agent/tests/test_board.py` and `test_room.py`, one test for each scenario
- [x] 3.3 A free place for new objects; verified by tests with and without a known view
- [x] 3.4 `undo`; verified by tests in which somebody else changes or deletes objects in between
- [x] 3.5 A browser test with the tool in a room: join and leave, two boxes and an arrow, a note to Markdown, one object of every type; verified by `web/e2e/room-agent.spec.ts`
- [x] 3.6 The scenarios of `room-agent` count as proven by `agent/tests/`; verified by `python3 dev/check_scenarios.py --check`

## 4. Skill, release and documents

- [x] 4.1 `SKILL.md` with the commands, the types, the rules and what to do about what malzeit cannot draw yet, linked into `.claude/skills/`; verified by a test that runs every example in it through the check
- [x] 4.2 The folder in the release zip; verified by `server/tests/test_package.py` and by a test that runs a copy of the folder on its own
- [x] 4.3 `README.md`: how to use it with Claude Code and other agents, and what leaves the machine; verified by following it from an unpacked zip
- [x] 4.4 Three decision records; verified by `python3 dev/check_adr.py`
- [x] 4.5 `docs/vision.md` (the open question is answered) and `docs/missing-features.md`; verified by a read-through

## 5. The whole

- [ ] 5.1 `python3 dev/verify.py` passes in full
- [ ] 5.2 Stefan tries it in a real room from an unpacked zip, in WSL and on Windows; verified by his word

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
- Close #163 with the pull request, and move what it leaves for later (screenshots, `@claude` on the board, sharing the selection) into issues of their own.
