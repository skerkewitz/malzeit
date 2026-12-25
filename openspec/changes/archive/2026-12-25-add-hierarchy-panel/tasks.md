# Tasks

## 1. The tree in the engine

- [x] 1.1 Port `boardTree.ts` from `hierarchy-prototype`: `treeOf` and `moveInTree`, without the marks of a prototype; the test with random moves and one unit test for each reason to refuse pass
- [x] 1.2 `tree`, `moveInTree` and `reveal` in `engine.ts`; browser tests that connectors follow and that one undo takes a drop back
- [x] 1.3 The decision record that a drop in the hierarchy moves the object; `python3 dev/check_adr.py` passes

## 2. The panel

- [x] 2.1 Port `HierarchyPanel.svelte` with both versions, the folded loose objects, the rows that stay and the selection; a browser test for each scenario of `hierarchy` up to "The selection shows in the hierarchy"
- [x] 2.2 Dragging, with its marks, words and Escape; a browser test for each other scenario of `hierarchy`, and those of `undo-history` and `giving-up`
- [x] 2.3 Two people in a room; a browser test for "A change by somebody else"
- [x] 2.4 Names for the panel and its parts in `docs/glossary.md`, with its pictures made again; `python3 dev/check_names.py` passes

## 3. Its place on the page

- [x] 3.1 The button, the docked and floating place, Zen Mode, the viewing page and the mind map editor; a browser test for each scenario of "Where the hierarchy panel is" and "When the hierarchy panel does not show"
- [x] 3.2 Quick bar, popovers, notices, hint bar and the lost message clear of the docked panel; unit tests for `placement.ts` and a browser test for the scenario
- [x] 3.3 `docs/ui-philosophy.md`, `docs/missing-features.md` and the user guide say what the panel is for; the guide builds

## 4. Together

- [x] 4.1 Drawing and panning on a board of about 4,000 objects with the panel open and closed, back to back in `e2e/benchmark.spec.ts`; the numbers are in the pull request
- [x] 4.2 `python3 dev/verify.py` passes

## Workflow follow-up

- Archive the change in the same pull request.
- Remove the `hierarchy-prototype` branch and its worktree once Stefan no longer needs them.
