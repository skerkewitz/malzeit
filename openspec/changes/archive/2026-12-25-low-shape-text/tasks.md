# Tasks

## 1. The space

- [x] 1.1 The space in the app and in the agent's tool; verified by `web/tests/shapes.test.ts`, `web/tests/scale.test.ts` and the shared cases in `testdata/texts/`
- [x] 1.2 The agent's warning for text that runs out of a low shape; verified by `agent/tests/test_advice.py`
- [x] 1.3 Scaling to 50% and resizing to the same size in the browser; verified by `web/e2e/scale.spec.ts`

## 2. Documents

- [x] 2.1 The decision record; verified by `dev/check_adr.py`
- [x] 2.2 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
