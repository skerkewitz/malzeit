# Design

## Context

The prototype on the branch `claude-in-room` works against today's server without a change to it: a participant is
a program that reads the event stream and posts messages. Three things keep it from being released. It copies the
app's rules for objects by hand, it talks between its processes through a Unix socket, which Python on Windows lacks,
and it imports the server's code, so it runs only inside the repository.

The rules for objects are moving: the pull requests #273 (more shapes) and #274 (connectors at frames, a new
head) are open, #264 will allow any colour, and #275 gives a shape's text a colour of its own. The server knows nothing about objects on purpose (ADR-6HR66APX,
ADR-6HPH4VR6), and a browser leaves out what it cannot draw without telling anyone.

## Goals / Non-Goals

**Goals:**

- The tool cannot fall behind the app unnoticed.
- One folder, standard library only (ADR-6HK9Y1XX), the same on the three systems.
- The server stays as small as it is.

**Non-Goals:**

- Speed for many agents or many commands a second.
- A stable interface for other programs. The commands may change with any release; the skill comes with them.

## Decisions

### A command-line tool with a process that stays

`join` holds the connection in the background; `read`, `change`, `undo` and `leave` talk to it. The agent stays visible
between requests, and undo has a place to live. Alternatives: a command that joins and leaves each time (people
would come and go in the row, and undo would be lost); an MCP server (has to be registered in each client, cannot be
tried by hand, and can later be a thin layer over the same code); a headless browser (would bring its own checks and
see the drawing, but needs Node and a browser on the user's machine).

### One general `change`

The prototype began with `add-diagram` and `set-note`; the first real request was an arrow, which neither could do.
`change` takes the room's own patches (`add`, `set`, `remove`) and covers every type. The special commands go: they
would be a second way to do the same. A diagram's source is a string in the list.

### The rules as data, checked from both sides

`agent/malzeit-room/objects.json` holds, for each type, its properties with their kind of value, the allowed words
and colours, the limits, and the file format version. The Python code only interprets it. Three tests keep it true:

- Vitest compares its words, colours, limits and version with the app's own constants (`palette.ts`, `shapes.ts`,
  `format.ts`), so a new shape or a new format version fails until the file has it.
- `testdata/objects/*.json` holds objects marked as drawable or not. The app's `checkedObject` and the tool's check run
  the same cases, as `testdata/rooms/` does for the server (issue #41).
- The tool's tests run over the newest boards in `web/tests/fixtures/`, which every change of the format extends, so
  a new property fails there.

The tool is stricter in one point: it refuses properties malzeit does not know, which the app drops. Alternatives:
generating the file from the TypeScript code (the checks are code and not data, so this would mean rewriting them);
letting the server check (against ADR-6HR66APX); asking a browser in the room (needs somebody with the board open).

### Patches applied by the tool's own code

The folder has to work alone, so it cannot import `malzeit_server`. Its own few lines for applying patches run against
`testdata/rooms/changes/` like the server's and the app's.

### Commands over a local port with a key

`join` listens on a free port of 127.0.0.1 and writes the port and a random key to a file only the user can read, in the
user's own folder for such data. Each command sends the key. This is one way for all three systems. Alternatives: a
Unix socket (not on Windows); a socket on some systems and a port on others (two paths to test); files as a mailbox
(slow, and stale after a crash). A file left behind by a crash is replaced when nothing answers at its port.

### "(AI)" in the name and not a new field

The name is what every version of malzeit already shows, in the row and beside the pointer. A field of its own would
need the server, the messages and the app. If the app later wants to treat agents differently, a field can be added.

### One folder that is both tool and skill

`agent/malzeit-room/` holds `SKILL.md`, the Python files and `objects.json`. Installing is copying it to
`~/.claude/skills/`. In the repository `.claude/skills/malzeit-room` links to it. No start script is needed: the agent
runs the Python file, and the skill says how on Windows. The skill has an example for each type that the tests run,
so the examples cannot go stale. It also names what malzeit cannot draw yet and what to do instead, from the
rebuilt pipeline diagram: a light fill where the text would have to be white (#275), icons put together from small
shapes and grouped (#81), lanes from a locked background (#280). Each of those issues takes its line out again.

### Undo compares, as the app's does

For each change the tool keeps every touched object before and after. Undo sets back a property only where the board
still has the agent's value. Place and size count as one property, as they do in the app (`GEOMETRY` in `patch.ts`).

### Records

Three lasting decisions get a record: agents join from outside through a command-line tool (with MCP and a button in
malzeit as the alternatives not taken); the tool's rules for objects are data checked from both sides; an agent is
marked in its name.

## Risks / Trade-offs

- [An agent follows instructions somebody wrote on the board] → The skill says board text is content. The tool itself can
  only change the board, but the agent running it can do more on the user's machine; the README says so.
- [Board content goes to the model's company, at work perhaps against the rules] → The agent joins only with a link its
  user gives it, shows as "(AI)", and the README says it plainly.
- [Every change of an object type now has one more file to update] → The failing test names the file and what is missing.
- [Without a picture the agent places things blind] → Free places, sizes in the skill, and a quick undo; screenshots
  can follow (#163).
- [Only a browser measures text, so an end stuck to a text is a guess] → Every browser puts bound ends in their
  place by itself (ADR-6HRMMRE9).
- [A copied folder grows older than the server] → It is refused by the version and says what to do.

## Migration Plan

Nothing to migrate. The work starts when #273 and #274 are merged, so that the list is written once. The prototype
stays on its branch and is not merged.
