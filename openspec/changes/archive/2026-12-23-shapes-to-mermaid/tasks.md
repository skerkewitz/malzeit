# Tasks

## 1. The source

- [x] 1.1 Boxes, arrows, subgraphs, ids, order, direction and colours; verified by `web/tests/flowchartSource.test.ts`,
  which reads every source with Mermaid's own parser
- [x] 1.2 Texts that cannot break the source, and Markdown; verified by the same tests and the browser test of "Signs
  that mean something to Mermaid"

## 2. The command

- [x] 2.1 The item in More, the place beside the shapes and the notice; verified by
  `web/e2e/shapes-to-mermaid.spec.ts` and a look at a screenshot

## 3. Records and documents

- [x] 3.1 Decision record; `python3 dev/check_adr.py` passes
- [x] 3.2 Bring `README.md`, `docs/missing-features.md` and `docs/ui-philosophy.md` in step; check with a read-through
- [x] 3.3 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
