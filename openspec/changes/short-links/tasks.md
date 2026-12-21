# Tasks

## 1. Server

- [x] 1.1 The request to is.gd: no redirect, only `https://is.gd/<code>`, a timeout; verified in `server/tests/test_short_links.py` against a server of the test
- [x] 1.2 One short link per room, also for requests at the same time, and the field in the welcome; verified there
- [x] 1.3 `POST /api/rooms/<uuid>/short-link` with the check of the link; verified there
- [x] 1.4 `--allow-short-links` and `--unsafe`, with the refusal to start; verified there
- [x] 1.5 README, the decision record, `CLAUDE.md`, `openspec/config.yaml`, `docs/vision.md`; `dev/check_adr.py` passes

## 2. App

- [ ] 2.1 The session reads the field and the page asks once in the room; verified by unit tests
- [ ] 2.2 The short link in the link dialog and the inspector; verified by `web/e2e/short-links.spec.ts` with a stand-in for is.gd
- [ ] 2.3 `docs/ui-philosophy.md` says where it sits

## 3. Integration

- [ ] 3.1 `python3 dev/verify.py` passes
