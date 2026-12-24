# ADR-6J34Q7W0: A change may be as large as a board, and a stream's bound leaves out its largest event

**Context.** Opening a file in a room puts its board in place of the room's as one change, so that one
undo takes it back and nobody sees half a board. A room holds a board of 20 MB, but a request was
limited to 4 MB, so a file of 5 MB could not be opened, not even in an empty room (issue #377). The
request limit alone was not the whole obstacle. The server closed an event stream when more than 8 MB
would wait for it (ADR-6HPJB6KJ), twice the largest request, so a change of 10 MB would have cut off
everyone in the room at once, the sender included. And a change took 20,000 patches, while putting one
board of 20,000 objects in place of another takes 40,000.

What a large change costs the server, measured on 2026-12-24 with 19.5 MB and eight people in the room:
0.06 to 0.09 s to read the JSON, 0.09 to 0.24 s to apply it and hand it to the streams. All streams
share one text of the event. A request made to cost memory is worse: 24 MB of empty lists take 540 MB
once read, 4 MB take 90 MB.

**Decision.**

- A request with a new room or messages may have 24 MB: a board of 20 MB, and 4 MB for the removals of the old board
  and what stands around the objects. A picture keeps its 4 MB.
- A change may have 40,000 patches, twice the objects of a full board.
- For an event stream may wait 8 MB of events besides the largest of them. One change of any size fits,
  and a browser that stopped reading is still cut off after 8 MB of ordinary events.
- The server reads the JSON of requests above 4 MB and applies them one at a time, over all rooms. Their bytes arrive
  before that, so a slow line holds up nobody.
- An event goes out in pieces of 64 KB, and the timeout of 30 seconds counts from the last byte the
  connection took, as a slow line may need longer for a whole board. While it takes nothing, the
  server looks once a second whether the stream has ended.
- The body of a refused request is read and dropped, up to 100 MB, so that the answer arrives and the
  page does not take the refusal for a lost connection and send the change again.

**Alternatives.** Sending a large change in parts: the server would have to collect the parts of each
person, forget them when the person goes, and apply them together, a second protocol for what one
request does. Several changes one after the other: several undos, and the others see half a board.
Raising the stream's bound to twice the new request, 48 MB: a sleeping laptop would then hold six
times the memory. Only saying that the file is too large: the room holds it.

**Consequences.** What the server holds for one stream is at most a change of 24 MB more than before;
people in one room share it. Two changes of more than 8 MB that both still wait for the same browser
cut it off; it connects again and gets the board as it is. A reverse proxy has to let 24 MB through.
Pages of older versions go on working: they read the patch limit from the welcome. This amends
ADR-6HPJB6KJ.
