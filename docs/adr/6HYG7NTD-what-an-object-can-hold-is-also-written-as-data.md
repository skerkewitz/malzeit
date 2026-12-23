# ADR-6HYG7NTD: What an object can hold is also written as data for the agent's tool, and tests keep it the same as the app

**Context.** A browser leaves out an object it cannot draw without telling anyone, and the server does not look into
objects on purpose (ADR-6HR66APX). A coding agent in a room (ADR-6HYG7N48) therefore has to know itself what an object
can hold. The app's rules are TypeScript code, in one file per type (ADR-6HV0BV6Y). The prototype of the agent's
tool had a copy written by hand, and it was out of date after two pull requests.

**Decision.** `agent/malzeit-room/objects.json` holds the types, their properties, the words, colours and limits, and the
version of the file format. The tool's Python code interprets it. Tests keep it the same as the app: a Vitest test
compares its words, colours, limits and version with the app's own constants, and both sides run the cases in
`testdata/objects/`, objects that malzeit draws or does not draw. The tool joins with the version in the file. It also
refuses properties malzeit does not know, which the app drops, so that a misspelt one is noticed.

**Alternatives.** Generating the file from the TypeScript code: the checks there are code and not data, so
they would have to be rewritten first. Letting the server check: against ADR-6HR66APX, and the server would have to
follow every change of an object. Asking a browser in the room: works only while somebody has the board open.

**Consequences.** A change of what an object can hold changes `objects.json` too and adds cases; a test fails
until the words, colours, limits and version are there. A new property that comes with neither a new version nor a case is not noticed.
A tool that is older than the board in a room is refused, as an older browser is, and says that it needs the
newer folder.
