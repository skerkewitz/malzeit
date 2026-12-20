# Tasks

## 1. The connector object and the file format

- [x] 1.1 Replace `line` and `arrow` with the `connector` type in `types.ts` and everything that names them (render, hit, transform, clipboard, recognition, Tidy up, connectors, selection); `npm run check` passes
- [x] 1.2 Format version 5 in `format.ts`: `checkedObject` takes connectors with their optional properties, reads `line` and `arrow` of any version as connectors and drops a `"none"` head; unit tests in `tests/format.test.ts` cover each property, each refusal and the migration
- [x] 1.3 Carry the format 4 fixtures to connectors in `expectedObjects` (`tests/fixtures/old-versions.ts`); `tests/old-versions.test.ts` passes

## 2. Routes, heads and the outline

- [x] 2.1 Connector geometry in `connectorPath.ts`: straight, elbow and curve paths from ends, bindings and `bend`; the eight heads; unit tests for elbow sides, the curve's middle and head directions
- [x] 2.2 Cut the path at a bound target's outline and end the line at the back of closed heads; derive the cut paths after every board change next to `placeBoundEnds`; drawing, hit tests and bounds use them; unit tests for the cut on rectangles, ellipses and notes, and for an end outside its target
- [x] 2.3 SVG export draws routes, heads (hollow ones unfilled) and dashes; a test in `tests/export.test.ts`

## 3. Tool, handles and style

- [x] 3.1 Connector style (heads, dash, route, kind last chosen) in `style.ts` and the engine; `setConnector` and `restyleObjects` change selected connectors in one step; Line and Arrow set the kind's heads; a head changed to none on a connector with one becomes `"none"`; unit tests
- [ ] 3.2 The bend handle in the Select tool and its drawing; resizing scales a bend; one undo step per drag; unit tests of `bentTo`
- [ ] 3.3 Toolbar: one connector button with a Line/Arrow chooser, `L` and `A`; inspector rows and quick bar menus; `styleChoice.ts` with tests; icons

## 4. Rooms

- [x] 4.1 Shared cases in `testdata/rooms/changes/connectors.json`: two people setting a head and the route of one connector keep both, a bend's last value wins, a room board with an old `arrow` whose end head is set to `"none"`, and a connector whose bound end follows a moved shape; both runners pass (`python3 -m unittest discover -s server/tests -t server`, `npm test`)

## 5. Browser tests, fixtures and docs

- [ ] 5.1 Browser tests named after the scenarios this change adds or changes (connector chooser and keys, heads, line style, routes, bend, ends at the outline, quick bar and inspector, undo of a bend, SVG export, old lines and arrows); `npm run e2e` passes
- [ ] 5.2 Make the format 5 fixtures with `make-fixtures.spec.ts` (a connector step for curves, heads and dashes), add the version to `VERSIONS` and a check to `drawn()` in `e2e/old-versions.spec.ts`; README of the fixtures updated
- [ ] 5.3 Docs: `docs/missing-features.md` (connectors built), `docs/ui-philosophy.md` (the connector button family and the connector controls), `README.md` if its state names line and arrow tools, `web/CLAUDE.md` if the hook gains anything; the connectors spec's purpose
- [ ] 5.4 Full verification with `python3 dev/verify.py`, and the scenario check of #93 once it is in `develop`

## Workflow follow-up

- Archive the change in the same pull request (`openspec-archive-change`) and validate with `openspec validate --all --strict`.
