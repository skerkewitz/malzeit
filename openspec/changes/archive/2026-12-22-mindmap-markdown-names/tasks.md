# Tasks

## 1. Names

- [x] 1.1 `web/src/engine/mindmapNames.ts`: read and write names, used by `mindmap.ts`; verified by `web/tests/mindmap.test.ts`
- [x] 1.2 Compare what Mermaid draws with what the editor means, over many random names; verified by a run with the bundled Mermaid
- [x] 1.3 Browser tests of the scenarios of "Any text as a name", "Markdown in a name", "Marks that stay plain signs" and "Open a name with its marks" in `web/e2e/mindmap.spec.ts`

## 2. Records and documents

- [x] 2.1 Decision record for the marks and the backslash; `python3 dev/check_adr.py` passes
- [x] 2.2 Bring `README.md` in step; check with a read-through
- [x] 2.3 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
