# Tasks

## 1. Specs

- [x] 1.1 Check each removed requirement against the one that takes it over, and that every scenario of before is in the specs after the sync
- [x] 1.2 Add `formatted-text` to the list for new object types in `openspec/config.yaml`

## 2. Citations

- [x] 2.1 Comments in `web/` that cite a moved requirement name `formatted-text`; `dev/check_citations.py` passes

## 3. Integration

- [x] 3.1 Every scenario still has its browser test: `dev/check_scenarios.py --check`
- [x] 3.2 `python3 dev/verify.py` passes
