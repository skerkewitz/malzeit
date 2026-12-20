# Tasks

## 1. Tests named after the new scenarios

- [x] 1.1 Title the refused-copy test in `web/e2e/export.spec.ts` "Copy refused: ..."; check: `python3 dev/check_scenarios.py` does not list it.
- [x] 1.2 Title the Ctrl+O tests in `web/e2e/files.spec.ts` "Open with Ctrl+O: ..." and the refused-object case of the loop "An object malzeit cannot draw: ..."; check: `python3 dev/check_scenarios.py --check` passes.

## 2. Verification

- [x] 2.1 `OPENSPEC_TELEMETRY=0 openspec validate --all --strict` passes, and `python3 dev/verify.py` passes.

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
