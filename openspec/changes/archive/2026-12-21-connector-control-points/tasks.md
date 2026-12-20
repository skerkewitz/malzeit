# Tasks

## 1. Data and format

- [x] 1.1 `via` on `ConnectorObject` in `types.ts`; format version 6 in `format.ts`, which checks `via` (a list of `{t, dx, dy}` with finite numbers, 0 < t < 1, ordered) and refuses anything else; tests in `tests/format.test.ts`
- [x] 1.2 Old fixtures still open: `tests/old-versions.test.ts` passes with the format 5 curve unchanged

## 2. Geometry

- [x] 2.1 `viaOf`, node positions and the path through the points in `connectorPath.ts`: sharp corners for straight, a centripetal Catmull–Rom curve for curves, an old `bend` read as one point; tests in `tests/connectorPath.test.ts` for corners, a smooth line through every point, elastic following and the old bend
- [x] 2.2 Handle positions: control points and the halfway point of each drawn segment with its length; insert, move and remove helpers; tests
- [x] 2.3 `transform` scales the offsets; `reconnected` keeps, converts, drops or adds points per route; `arrowFrom` reverses them; tests in `tests/transform.test.ts`, `tests/style.test.ts`, `tests/tidy.test.ts`

## 3. Select tool

- [x] 3.1 Point and segment handles drawn in `tools/handles.ts` (segment handles hidden below 32 screen pixels), elbow handle unchanged
- [x] 3.2 Point drag, segment-handle insert on first move, double-click removal, one undo step each; tests in `tests/select.test.ts`
- [x] 3.3 Body drag of a single selected connector with a stuck end reshapes (point or elbow segment); free connectors and multi-selections move as before; tests in `tests/select.test.ts`

## 4. Rooms

- [x] 4.1 A shared case in `testdata/rooms/changes/connectors.json`: the last `via` wins and a route change clears an old `bend`; `npm test` and the server tests pass

## 5. Browser tests, record and docs

- [x] 5.1 Browser tests named after the changed and added scenarios in `e2e/connector-looks.spec.ts`, `e2e/connectors.spec.ts`, `e2e/selection.spec.ts`, `e2e/old-versions.spec.ts`; `python3 dev/check_scenarios.py --check` passes
- [x] 5.2 Decision record superseding ADR-6HRP3AY2 (`python3 dev/new_adr.py`), status of ADR-6HRP3AY2 in `docs/ADR.md`; `python3 dev/check_adr.py` passes
- [x] 5.3 Docs: `docs/missing-features.md`, `docs/vision.md`, `docs/ui-philosophy.md` where handles are described, the brainstorm summary committed
- [x] 5.4 `python3 dev/verify.py` passes

## Workflow follow-up

- Archive the change in the same pull request (`openspec-archive-change`).
