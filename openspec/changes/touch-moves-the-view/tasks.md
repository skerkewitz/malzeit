# Tasks

## 1. Fingers

- [ ] 1.1 The next view from two fingers in `camera.ts`, within the zoom's limits; verified by unit tests in `web/tests/`
- [ ] 1.2 Presses of a finger pan and zoom and reach no tool, also taps and double taps; verified by a new `web/e2e/touch.spec.ts` with one test for each scenario of the two new requirements in `canvas-navigation`
- [ ] 1.3 `setViewOnly` in the engine: every press pans, changing keys and pasting do nothing; verified by the scenario "A keyboard at the tablet"

## 2. The viewing page

- [ ] 2.1 `App.svelte` shows the viewing page on `(pointer: coarse)` and changes over when it changes; verified by the scenarios of the two new requirements in `page-layout` in `web/e2e/touch.spec.ts`, two of them in a room
- [ ] 2.2 The dialog for the screen name and the notices fit on a screen 360 pixels wide; verified by a test that measures them
- [ ] 2.3 Pictures of phone and tablet, upright and on the side, looked at; the open room of a real phone, checked by Stefan

## 3. Documents

- [ ] 3.1 A new decision record; verified by `python3 dev/check_adr.py`
- [ ] 3.2 `README.md`, `docs/ui-philosophy.md`, `docs/missing-features.md`, `docs/vision.md` and the purpose of `canvas-navigation` in step; verified by a read-through
- [ ] 3.3 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
