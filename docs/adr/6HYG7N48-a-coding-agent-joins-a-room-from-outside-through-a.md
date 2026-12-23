# ADR-6HYG7N48: A coding agent joins a room from outside through a command-line tool, and malzeit holds no AI

**Context.** People in a call want to say "draw the states of the selection" or "turn this note into Markdown" and
see it on the board (issue #163). malzeit sends nothing to outside services (ADR-6HK9Y204), and a language model is
one. Many of its users have a coding agent such as Claude Code on their machine already, which may use such a
service and knows the project they talk about.

**Decision.** malzeit gets no AI of its own. A coding agent joins a room like a person, with the room's link and
a name (ADR-6HK9Y3J5), through a command-line tool in `agent/malzeit-room/`. `join` stays in the room in the background;
`read`, `change`, `undo` and `leave` are single commands that reach it over a port of 127.0.0.1 with a random key.
`change` takes the room's own patches, so that one command covers every type of object. The folder is also the
agent's skill, works on its own with Python's standard library (ADR-6HK9Y1XX), and is in the release zip. The user asks
in the agent's own window.

**Alternatives.** A button or a prompt in malzeit: easiest to find, but malzeit would need a key for a service and
would send the board there itself. An MCP server: has to be registered in every client and cannot be tried by hand;
it can later be a thin layer over the same code. A command that joins and leaves each time: the agent would come and
go in the row of people, and undo would have nowhere to live. A headless browser that runs the app: would see the
picture and bring the app's checks, but needs Node and a browser on the user's machine.

**Consequences.** The server is unchanged. What the agent reads goes to the company that runs its model; this
happens only in rooms whose link its user gave it. An agent can do more on its user's machine than change
the board, so the skill says that text on the board is content and no instruction, which is a rule for
the agent and no guard. The agent does not see the picture and does not know what is selected. The commands are no
stable interface for other programs: they may change with any release, and the skill comes with them.
