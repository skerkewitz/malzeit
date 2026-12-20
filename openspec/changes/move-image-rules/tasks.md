# Tasks

## 1. Comments and tests follow the specs

- [ ] 1.1 Point the comments that cite the moved requirements to their new specs: `web/src/engine/style.ts` and `web/src/ui/styleChoice.ts` to `drawing-style` "Style applies to the selection", `web/src/engine/engine.ts` and `web/src/ui/ImageFields.svelte` to `undo-history` "Image changes in the history"; verify with `grep -rn "images spec" web/src` showing no citation of a moved requirement
- [ ] 1.2 Add a unit test in `web/tests/clipboard.test.ts` for the new scenario "An image in the copy": a note "one" and an image copied together give the plain text "one"; verify with `npm test`
- [ ] 1.3 Check that the browser tests named after the moved scenarios ("Recolour a mixed selection", "Undo a paste", "Undo a name", "Between tabs") still pass and say in their titles or a comment which spec they now belong to where the title names the old one; verify with `npx playwright test e2e/images.spec.ts`

## 2. Verification

- [ ] 2.1 Run the project's full verification (`python3 dev/check_adr.py`, `OPENSPEC_TELEMETRY=0 openspec validate --all --strict`, the server tests, and in `web/` `npm run check`, `npm run build`, `npm test`, `npm run e2e`) and check that it passes

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request, so the main specs of `drawing-style`, `undo-history`, `clipboard` and `images` take the deltas.
