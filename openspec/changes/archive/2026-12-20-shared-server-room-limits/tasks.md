# Tasks

## 1. Which room gives way

- [x] 1.1 `Room` remembers when it was made and whether anyone ever joined; `Rooms._evict` removes rooms nobody joined (made at least 60 s ago) first, oldest first, then rooms people left, longest empty first, and never a room nobody joined in its first minute. Verified by tests in `server/tests/test_rooms.py` for each scenario of "A limit on the number of rooms".
- [x] 1.2 At most 10 rooms nobody has joined yet (`MAX_UNJOINED`): a new room beyond them replaces the oldest of them past its minute or gets 503. Verified by tests for "A loop of new rooms" and "Ten rooms nobody joined".
- [x] 1.3 The 503 answers say why: every room is in use or was just made, or 10 rooms were made in the last minute and nobody joined them. Covered by the HTTP test "every room in use" and the loop test.

## 2. A slow joiner

- [x] 2.1 `Stream` gives the welcome's length as an allowance: the bound is the larger of the limit and the welcome until the welcome was taken and no more than the limit waits. Verified by tests for "A slow line and a large board" and "Behind after the welcome", and the existing stream tests still pass.
- [x] 2.2 A test through the real server: a joiner that reads its welcome slowly while more than 8 MB of changes arrive keeps its stream and gets every change.

## 3. Documents

- [x] 3.1 README: the order in which rooms give way, the minute for a new room, the bound while a board is taken, and the sentence that a script can still empty a server and only access control at a proxy stops it. Checked by reading.
- [x] 3.2 A decision record amending ADR-6HPJB6KJ for the order and the minute, made with `python3 dev/new_adr.py`; `python3 dev/check_adr.py` passes.
- [x] 3.3 `python3 dev/verify.py` passes.

## Workflow follow-up

- Archive the change with `openspec-archive-change` in the same pull request.
