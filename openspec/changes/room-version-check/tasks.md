# Tasks

## 1. A change is applied once

- [x] 1.1 Add a hand-written scenario to `web/tests/convergence.test.ts` for the move applied twice (a's move applied, stream and answer lost, a out of the room after the grace period, b moves again, a comes back) and see it fail against the fake server as it is
- [x] 1.2 Keep the applied ids of a person who left in `Room.departed` in `rooms.py`, give them back when the same client joins again, and forget the one who left first above `REMEMBERED_DEPARTED` ids (design, "Change ids outlive the person"); do the same in `FakeRoom`; verify with the scenario of 1.1 passing, a `unittest` test for "Back after a long drop" and one for the bound

## 2. The version on the server

- [x] 2.1 Add `check_version`, `Room.version`, `Person.version`, `Stream.finish` and the version argument of `Rooms.create`, `Room.join` and `Room.handle` in `rooms.py`: refuse a lower number with 409, raise the room's number and take older people out with `outdated` (design, "Browsers already in the room are told and closed"), and refuse a missing number with 404, or 409 for a new room; bring the existing `unittest` tests to the new arguments; verify with tests for "An older browser joins", "The same version", "A newer browser joins", "Anna's next message", "A tab of malzeit 0.2.0", "A new room without a version", a version out of range, a higher number accepted, and that an `outdated` stream gives its event and then ends
- [x] 2.2 Read the version in `handler.py` from the body of `POST /api/rooms` and `/messages` and from the query of the event stream; verify with HTTP tests that a stream of an older version is refused with 409, that a probe without a version gets 404, and that an older stream gets `outdated` and ends when a newer one joins

## 3. The version in the browser

- [x] 3.1 Send `FORMAT_VERSION` from `createRoom`, and from `SseTransport` in the stream's query and in every batch including the last one; add the state `outdated` and the constant `OUTDATED` (409) in `transport.ts`, and let `whyClosed` give `outdated` for 409; verify with `npm run check`
- [x] 3.2 Let `RoomSession` turn an `outdated` event and a POST refused with 409 into the state `outdated` and stop as for `gone`; verify with tests in `web/tests/session.test.ts`
- [ ] 3.3 Add `OutdatedDialog.svelte` and show it from `App.svelte` on the state `outdated`, keeping the room's copy; verify with a browser test in which a stream opened by the test with a higher version takes the page out of the room, the dialog says so, the kept copy holds the note, and its button reloads the room's link
- [ ] 3.4 Give the fake server and the `Wire` of `convergence.test.ts` the version, and turn the known-gap test into a test that an older browser is taken out before a newer one's change reaches it and a test of the accepted foreign sender; update the `e2e` requests that post to the room interface by hand (`shared-server.spec.ts`, `load.spec.ts`); verify with `npm test` and the browser tests

## 4. Documents and the decision record

- [ ] 4.1 Write the decision record for the version check with `python3 dev/new_adr.py`, with the reasons, the four choices of the design and the rejected alternatives, and mark what it amends in `docs/ADR.md`; verify with `python3 dev/check_adr.py`
- [ ] 4.2 Bring `README.md` in step: the room interface table (the version on the three requests, 409, 404 without a version, the `outdated` event) and what a joiner sends; check `docs/ui-philosophy.md`, `docs/vision.md` and `docs/missing-features.md` for anything the change touches
- [ ] 4.3 Run `python3 dev/verify.py` and check that it passes

## Workflow follow-up

- Archive the change with `openspec-archive-change` in this pull request, before it is merged.
