# Cases for the rules of a room

The server and the browsers apply each change of a room by the same rules, written twice: in
Python in `server/malzeit_server/rooms.py` and in TypeScript in `web/src/engine/patch.ts`. The
files here hold those rules as data, so that both are tested against the same cases and a
difference shows up as a failing test (issue #41). A second server, in another language, can be
tested against them too; that is why the server knows only how to add, remove and set objects
(ADR-6HPH4VR6).

Two runners read every file here:

- `server/tests/test_shared_cases.py` (`unittest`) applies each case with `apply_patches`, and
  again through a room: one person joins and sends each change as a message, and the room
  takes it or refuses it with the status the case gives. It sends every example message to a
  room of its own.
- `web/tests/shared-cases.test.ts` (Vitest) applies each case with `applyPatches`, and again as a
  browser in the room does: the board passes the file format's check (`checkedObject`), and each
  change passes `drawablePatches` first. It also runs the check a browser makes on its own change
  before sending it (`exceedsLimits`), which must refuse exactly the changes refused with 413.

The folder is at the top of the repository because it belongs to neither side.

## `changes/*.json`

Each file is a list of cases. Each case is an object:

| Key | What it holds |
|---|---|
| `name` | What the case shows; unique across all files |
| `note` | Optional: why, for a case that needs it |
| `limits` | Optional: `{"objects": n, "patches": m}`, the limits of a server started with `--max-objects` and `--max-patches`; a key left out keeps the default, 20,000 objects and 40,000 patches |
| `board` | The objects of the room's board at the start, in drawing order |
| `changes` | The changes in the order the server takes them, each `{"patches": [...]}`; a change the server refuses has `"refused"` with the HTTP status |
| `board_after` | The server's board after all changes |
| `drawn_after` | Optional: the board a browser shows, when it differs from `board_after` |

A patch is what a change message carries, as `web/src/engine/patch.ts` types it:
`{"add": object}` or `{"add": object, "index": n}`, `{"remove": id}`, `{"set": id, "props": {...}}`.

| File | What it covers |
|---|---|
| `rules.json` | Several changes in a row: the last value of a property wins, deletion wins, the server's order decides (ADR-6HM0645P) |
| `patches.json` | The patches within one change: adds at an index, removes, sets, `null`, `id` and `type`, objects that are not there, and hundreds of inserts and removals |
| `limits.json` | At most 20,000 objects on a board and 40,000 patches in a change (status 413), and other limits a server was started with; a refused change applies nothing |
| `drawable.json` | Objects the server takes but malzeit cannot draw, which the browsers leave out |
| `bindings.json` | Connector ends bound to another object: the server keeps what was set, and a browser draws a bound end on its target (ADR-6HRMMRE9) |
| `connectors.json` | Connectors: each part of their look a property of its own, the last bend wins, an arrow an older malzeit left in the room, a bent connector that follows its target (ADR-6J5CE00R) |
| `arranging.json` | Groups, locks and order keys: each one property, the list stays as it is while a browser draws by the keys (ADR-6HTF8BQ9) |

The rules never look into the value of a property: a `set` replaces it whole, whatever it
holds. So the cases use no stroke and depend on no shape of a stroke's points, which #33 turns
into a compact string; a value that is a list or an object is set on a note or a connector.

A refused change never reaches a browser, so a browser runner leaves it out of the board; it
checks only that the browser's own check of the limits refuses it too. A runner for a server
checks the refusal and the board after it.

## `messages.json`

Messages a browser sends to a room, each with whether the server takes it. `board` is the
room's board before each example; every example goes to a new room with that board, from a
person who joined it. An example is an object:

| Key | What it holds |
|---|---|
| `name` | What the example shows |
| `note` | Optional: why |
| `message` | The message, as JSON |
| `text` | Instead of `message`: the message as text, for what parsed JSON cannot carry (whole numbers beyond 2^53 − 1, `NaN`, nesting, text that is not JSON) |
| `refused` | The HTTP status of the refusal; left out for a message the server takes |

A runner sends one example as the one message of a batch, the body of
`POST /api/rooms/<id>/messages`: `{"client": "<id>", "version": 3, "messages": [<message>]}`.
For a `text` example it writes the text into that body as it is, so the server reads the
batch as a whole; nesting counts from the batch, which is level 1. A refused message leaves
the board as it was.

The browser runner checks that every patch of a valid change and every object of valid work in
progress is one a browser draws, since the server passes them on as they came. The refusals
are the server's alone.

## Generators

A board of 20,000 objects would make files of megabytes, so any list may hold a generator in
place of items: an object with exactly the keys `repeat`, `each` and, optionally, `from`. It
stands for `repeat` copies of `each`, in which every `{i}` in a string becomes `from`,
`from + 1`, and so on (`from` is 0 when left out). So
`{"repeat": 3, "each": {"remove": "o{i}"}, "from": 2}` is
`{"remove": "o2"}, {"remove": "o3"}, {"remove": "o4"}`. No object of a board has those keys.

## A finding: a set that makes an object undrawable

`drawable.json` holds one case where the browsers in a room end with different boards, which
no runner can show by itself. The server applies a `set` that gives a note a colour malzeit
does not have; the browsers in the room leave that `set` out and keep the note as it was. A
browser that joins later gets the server's board, finds the note undrawable and leaves it out
altogether. Only a client that is not malzeit, or a malzeit of the same file format version
with another set of colours, sends such a `set`.

## Adding a case

Add it to the file whose topic it fits, run both runners, and when they disagree, find out
which side is wrong before changing either: a difference between the two is what these cases
are for.
