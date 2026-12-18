# ADR-6HK9Y0TY: What malzeit does is specified in OpenSpec, and changes go through OpenSpec change proposals

**Context.** malzeit has many behaviours that are easy to state and easy to break: joining a
room, handing over control, a driver who drops out of the call, saving and opening a board.
Agents build it across many sessions and need a description of what malzeit does now that is
shorter than the code. The owner already has a "brainstorm, then implement" workflow
(`sker-brainstorm`, `sker-implement-idea`), which overlaps with OpenSpec's "propose, then
apply".

**Decision.**

- `openspec/specs/` describes what malzeit does: requirements with scenarios, one spec per
  capability. It is the source of truth for behaviour.
- A change of behaviour starts as an OpenSpec change (proposal, spec deltas, design, tasks),
  is built with the apply workflow and archived in the same pull request as the code, so the
  specs on `main` always match the code on `main`.
- Records answer why, OpenSpec answers what. A change's `design.md` cites records instead of
  repeating them. A lasting decision taken during a change gets a record in the same pull
  request.
- `sker-brainstorm` stays the tool for problems that are still unclear; its result becomes an
  OpenSpec change. `sker-implement-idea` is not used in this project, so there is one way to
  build a change.
- How drawing feels (smoothing, lag, shape recognition) is found by trying prototypes. The
  spec is written once it feels right.
- A fix that changes no specified behaviour needs no change proposal.
- OpenSpec 2.4.1 with the `spec-driven` schema. Its skills are installed into the project
  (`.agents/skills/`, linked into `.claude/skills/`) and committed.

**Alternatives.** No OpenSpec: a vision document, records and the brainstorm workflow. Less
ceremony per change, but no current description of behaviour.

**Consequences.** Developers need the `openspec` CLI and Node 22.20 or later; people who run
malzeit do not. Every change of behaviour costs a proposal. After an OpenSpec upgrade,
`openspec update` regenerates the skills, and the diff is reviewed like any other.
