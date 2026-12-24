# Cases of frames in frames

`cases.json` says for small boards which frame each object is in, what a frame holds through all
levels, and in which order everything is drawn (ADR-6J0YKWCT, `openspec/specs/frames/spec.md`). The app and
the coding agent's tool share no code, so both run every case:

- `web/tests/frame-cases.test.ts` against `web/src/engine/frameTree.ts` and `order.ts`,
- `agent/tests/test_frames.py` against `agent/malzeit-room/board.py`.

Each case has `objects` in the order of the room's list, with only the properties that matter here;
`held`, the frame of each object that is in one; `contents`, what some of the frames hold, in any
order; and `drawn`, the ids from the lowest up. The result may not depend on the order of the list where
the objects have keys. A change of the rule changes these cases, and both sides with them.
