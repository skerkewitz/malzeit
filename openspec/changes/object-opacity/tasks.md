# Tasks

## 1. Engine

- [ ] 1.1 Opacity of objects and groups, reading, setting, ungrouping and copying; verified by `web/tests/fades.test.ts`
- [ ] 1.2 Drawing as one picture on the board, in PNG, SVG and on the overview map; verified by `web/tests/fades.test.ts` and `web/e2e/opacity.spec.ts`
- [ ] 1.3 The opacity in a copied style; verified by `web/tests/copiedStyle.test.ts` and `web/e2e/opacity.spec.ts`

## 2. Page

- [ ] 2.1 The Opacity row in the inspector; verified by `web/e2e/opacity.spec.ts`

## 3. Files and the agent's tool

- [ ] 3.1 Format version 20, boards of older versions unchanged; verified by `web/tests/old-versions.test.ts` with a new fixture
- [ ] 3.2 The tool knows both properties; verified by `agent/tests/` and the shared cases

## 4. Documents

- [ ] 4.1 Decision record with the measurements, README, missing features, glossary, UI philosophy and SKILL.md in step
- [ ] 4.2 Every check of `dev/verify.py` passes
