# ADR-6J41JTXY: The laser pointer's trail is presence, and never on the board

**Context.** The laser pointer draws a trail that fades by itself, to circle something while explaining it (issue #408). Everyone in
the room has to see it, but it must not be saved, exported, undone or left behind. A room has three ways to send something: a change, which
the server orders and keeps; work in progress, whole objects that others see until they are done; and presence, the pointer and the view,
which the server passes on and forgets.

**Decision.** The trail travels in the presence, beside the pointer. A message carries only the points added since the last one, each with
its age in milliseconds. Every page works out from that when a point was drawn and fades the trail by itself, without a further message. The engine
keeps trails apart from the board and draws them on the live layer. One message holds at most 500 points in 8 pieces; the
server refuses more, passes the rest on and keeps nothing. In Zen Mode the laser pointer is the one tool that works, since it changes nothing on the board.

**Alternatives.** A stroke that deletes itself: it would be a change, with a place in the history, in the browser's copy of
the board and in files saved at that moment, and a page that closes too early would leave it behind. Work in progress: it is sent whole every time, so a long trail
costs more with every message, and it holds objects, which an agent or an export could take for a part of the board. A message
type of its own: one more message for each step, and an older server refuses a whole batch with a type it does not know. The time of day with each
point: the clocks of two machines differ, often by more than the second a trail stays.

**Consequences.** Whoever joins or comes back sees nothing of an older trail, without a rule for it. Points in a request that failed are not
sent again, so a trail can have a straight piece after a short break. An older server leaves the trail out, and an older browser takes no notice of
it, so the room's version stays. The limits stand in both `server/malzeit_server/rooms.py` and `web/src/engine/laser.ts`, and `testdata/rooms/messages.json`
has cases for them. Whatever shows the board elsewhere, such as an export, has to add nothing to leave trails out.
