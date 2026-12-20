# Tasks

## 1. Server

- [x] 1.1 Find objects by id in a room's board and plan a change before applying it, by the rules of `web/src/engine/patch.ts`; checked against a plain search with random changes in `server/tests/test_rooms.py`, and 8,000 removes on 8,000 objects in under 0.5 s
- [x] 1.2 Refuse whole numbers beyond ±(2^53-1) in a request with status 400; checked in `server/tests/test_rooms.py`
- [x] 1.3 Limit objects per board and patches per change (20,000 each) with status 413, for changes and new rooms; checked in `server/tests/test_rooms.py`

## 2. Browser

- [x] 2.1 Find objects by id in `applyPatches`, `patchesOf` and `drawablePatches`; checked by the existing patch tests and a random comparison in `web/tests/`
- [x] 2.2 Show "The board in this room is full, so your last change was taken back." for a change refused with 413, and "The board is too large to share." for a new room refused with 413; checked by a browser test against a server with low limits

## 3. Documentation and verification

- [x] 3.1 Name the limits in `README.md` next to the other limits of a room
- [x] 3.2 `python3 dev/verify.py` passes

## Workflow follow-up

- Archive the change in the same pull request.
