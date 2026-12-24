# Tasks

## 1. Measuring

- [x] 1.1 Write `dev/measure_fonts.py` and `widths.json`; verified by `web/e2e/agent-measures.spec.ts`
- [x] 1.2 Lay out texts, shapes, notes and connectors in the tool; verified by the shared cases in `agent/tests/test_measure.py` and `web/tests/text-cases.test.ts`
- [x] 1.3 `read` gives the estimates; verified by `agent/tests/test_room.py`

## 2. Warnings

- [x] 2.1 Find what looks wrong, leave out what may be right, and stay quick on 2000 objects; verified by `agent/tests/test_advice.py`
- [x] 2.2 Put them into the answer of `change`, with `--no-warnings` and `--try`; verified by `agent/tests/test_room.py` and `web/e2e/agent-measures.spec.ts`

## 3. Documents

- [x] 3.1 Bring `SKILL.md`, `README.md`, both `CLAUDE.md` and `docs/missing-features.md` in step and write ADR-6J145SFH; check with `python3 dev/check_adr.py` and a read-through

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request, after `python3 dev/verify.py` passes in full.
