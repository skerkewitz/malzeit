# ADR-6J6642C7: Software architecture can be drawn in malzeit, and stays out of the way of a sketch

**Context.** A comparison with Lucidchart asked how far malzeit goes for explaining and structuring software. The vision
speaks of sketches and quick ideas and says nothing about architecture that is drawn with care and kept. Lucidchart has
large shape libraries, layers that open the next level of detail, imports of database schemas and cloud accounts, and a
store for documents. Stefan decided the scope on 2026-12-26.

**Decision.** Documenting and maintaining software architecture is not the main purpose of malzeit, but it should be
possible, and as quick and pleasant as everything else. Who does not need it never has to deal with it: the rules of
ADR-6J3TZBBB for mockups hold for it too, so nothing of it changes the defaults or has to be set up before a sketch.

- Diagrams of real systems come from a coding agent in the room, which reads the source and draws it. malzeit gets no
  importers for databases or cloud accounts.
- Boards are kept outside malzeit, for example in a Git repository. malzeit gets no store for documents. Its files should
  be easy to keep and to search there (issues #527 and #528).

**Alternatives.** Leaving architecture to other tools keeps malzeit smaller, but the people who sketch a system in a call
are those who want to keep the drawing. Importers of malzeit's own could be run again with the same result, which an agent
does not promise. They would need a connection to each kind of system, and where a tool may not connect, somebody can still
export the schema and give it to the agent.

**Consequences.** `docs/vision.md` names the goal and `docs/missing-features.md` what is missing for it: links between places
on a board (issue #186), shapes for software (issue #81) and tables (issue #280). A drawing by an agent can miss something or
go out of date without anybody noticing; issue #335 has the idea of objects that point to their source.
