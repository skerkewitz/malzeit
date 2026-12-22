# Tasks

## 1. Connection points

- [x] 1.1 Compute the four connection points of an object; verified by unit tests for every shape kind, the cloud in several proportions, a note, a text and an image
- [x] 1.2 Snap ends to them in the connector tool and at the end handle, with Ctrl and Shift, and draw the points; verified by unit tests and browser tests of the scenarios in `connectors`
- [x] 1.3 Adjust the four elbow tests in `web/e2e/control-points.spec.ts` that drop ends 5 pixels from a point; verified by the file passing without weaker assertions
- [x] 1.4 Decision record for connection points and snapping; `python3 dev/check_adr.py` passes

## 2. Dots

- [x] 2.1 Show the dots and the preview, and place the copy; verified by unit tests for the free place and browser tests of "Dots around the selected object", "Preview at a dot" and "The copy finds a free place"
- [x] 2.2 Add the copy with a click, open it and select it afterwards; verified by browser tests of "Click a dot for a connected copy" and "One change for a connected object"
- [x] 2.3 Draw a connector from a dot to an object; verified by browser tests of "Drag an arrow from a dot", the one in a room included
- [x] 2.4 Keep the dots while writing and go on from them; verified by browser tests of "Dots while writing", for a shape and a note
- [x] 2.5 Remember the connector drawn last, leaving out pasted and others' ones; verified by unit tests and browser tests of "Looks like the last connector"

## 3. The menu and the quick bar

- [x] 3.1 The menu at the arrow's end, with Enter, Escape, a press and a change of tool; verified by browser tests of "Choose what comes at the end", "Leave the end loose" and "The menu at an arrow's end"
- [x] 3.2 Take away a text left empty; verified by the browser test "A text left empty"
- [x] 3.3 Keep the quick bar clear of the dots and adjust its three distance tests; verified by `web/e2e/quick-bar.spec.ts` and `web/tests/placement.test.ts`
- [x] 3.4 Test the first object deleted by a colleague while the menu is open; verified by a browser test with two people
- [x] 3.5 Bring `README.md`, `docs/vision.md`, `docs/missing-features.md` and `docs/ui-philosophy.md` in step; verified by a read-through against the specs

## 4. Integration

- [x] 4.1 `python3 dev/verify.py` passes in full

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
- Remove the prototype's branch and worktree after the merge.
