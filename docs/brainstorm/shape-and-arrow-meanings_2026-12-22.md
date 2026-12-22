# Brainstorm: a fixed set of meanings for shapes and arrows

Date: 2026-12-22. Starting point: flowcharts are to be drawn with malzeit's own shapes, converted
from Mermaid and back (#96, #211), and the question which shapes that needs. The user's idea: let
people pick what a shape means, such as "decision", in place of its form, the diamond.

## Problem

People in a team draw boxes and arrows without noticing that they could mean different things. An
arrow is "somehow related". One picture mixes what happens with what exists, and the reader has to
guess. Ten diagrams use the same shape for ten things.

What is wanted is a small fixed set of meanings, borrowed from notations that already exist, that
is offered while drawing, easy to ignore, and quick to learn for one team.

Constraints:

- One fixed set for everyone, decided before the session. Sets a team defines itself can be looked
  at again later.
- A meaning is optional, is saved with the object, and sets the form and not the colour.
- No reinvented wheel, and nothing complicated.
- The readers are mostly the own team.

## Who is affected

- **The person drawing in a call.** Has ten seconds. With a long list they take a plain rectangle.
- **The colleague who opens the exported picture three weeks later.** Never sees malzeit, so a
  tooltip or a help page does not reach them.
- **Someone trained in UML, BPMN or C4.** Has fixed meanings in mind already, and is misled when
  a known sign means something else here.

## Before the ideas: what exists

- **Flowchart symbols (ISO 5807)**: start and end, step, decision, input and output, document. Widely
  known; they cover what happens, not what exists.
- **C4**: person, system, container, component. Covers structure. It prescribes no shapes; it
  advises to label every arrow with a verb and to add a legend.
- **UML**: fixed lines and heads for depending, calling and sending. Precise, and few people
  remember all of it.
- **BPMN and ArchiMate**: complete, and far too large for a sketch.
- **Mermaid** knows flowchart shapes by meaning, among them `decision`, `terminal`, `process`,
  `subprocess`, `database` and `document`. It has no meanings for arrows.

None of them covers a picture that mixes what happens and what exists.

## Ideas

### Which meanings

1. **The tiny set.** One list: start/end, step, decision, person, system, data store, document, and
   three arrows, "then", "uses" and "sends to", each with a line and head of its own. A line without a
   head stays "somehow related". *Its strength:* small enough to keep in one's head.
2. **Two small sets.** The same meanings under two headings, "What happens" and "What exists".
   Both can be mixed on one board. *Its strength:* the headings teach the difference that goes
   unnoticed today.
3. **One standard as it is.** ISO 5807 or C4, with its names and rules, nothing added. *Its
   strength:* nothing invented, and some people know it already.
4. **Verbs on the arrows.** After an arrow is drawn, words appear beside it: "calls", "reads",
   "writes" and so on. One click puts one on the arrow; people can type their own or ignore them.
   *Its strength:* a word explains itself, also in an exported picture.

### How people come across them

5. **The meaning is the tool.** The chooser lists "Decision" with a diamond as its icon; plain
   shapes stand below. *Its strength:* people learn the names from the button they click anyway.
6. **The ends decide the arrow.** malzeit suggests a meaning from what is connected: "yes" and "no"
   out of a decision, "reads" or "writes" to a data store. *Its strength:* the right arrow without
   thinking about it.
7. **"What is still unclear?"** A button highlights everything without a meaning, to go through it
   together; Claude could suggest answers later (#163). *Its strength:* the question comes at a
   moment when everyone is still there.
8. **A legend in place of fixed meanings** (changes the requirement). One click adds a legend of the
   shapes and lines on the board, and the author fills in the words. *Its strength:* very little to
   build.
9. **Two views of one picture** (the wild one). Since each object knows its meaning, malzeit can
   fade out either what happens or what exists. *Its strength:* a mixed picture stops being a problem.

## Ratings

The costs are estimates relative to each other, made without looking into the code for each idea.

| Idea | Realistic? | Cost | Fragility | Fully solves it? | Works for others? | New problems | Reversible? | Fits the plans? |
|---|---|---|---|---|---|---|---|---|
| 1. Tiny set | Yes; a few shapes are missing | Medium | Low, as long as it stays small | Partly: nobody has to use the words | Quick sketchers; UML experts miss things | System and step are both boxes | Hard: meanings are in saved boards | Yes, makes #213 smaller |
| 2. Two sets | Yes | Medium | Medium: "document" fits both | Better: teaches the main difference | Learners; one more thing to read in a hurry | Which group is mine? | As 1; the grouping is easy to change | Yes |
| 3. One standard | Partly: ISO has no structure, C4 no shapes | Small | Low | No: none covers a mixed picture | People trained in it | A standard promised and then bent | As 1 | ISO's names fit Mermaid |
| 4. Verbs on arrows | Yes, after #210 | Small | Low: it is text | Nearly, for arrows | Everyone, exported pictures included | Busy diagrams get wordy | Easy | Yes, survives Mermaid |
| 5. Meaning is the tool | Yes | Small to medium | Low | Partly: shapes well, arrows hardly | Newcomers; plain boxes must stay quick | A longer chooser | Easy: a menu | Yes |
| 6. Ends decide | Only when boxes have a meaning | Medium | High: guesses can be wrong | Partly | Annoys those who draw differently | A wrong suggestion accepted is worse than none | Easy | Yes |
| 7. What is unclear? | Yes | Small without Claude | Low | Only when somebody clicks it | Reviewers; quick sketchers never | Can feel like being marked | Easy | Yes, #163 later |
| 8. Legend only | Yes | Small | Medium: gets out of date | No: every board differs again | Readers of exported pictures | Makes ten meanings official | Easy | Against the fixed set |
| 9. Two views | Yes | Medium | High: useless when half has no meaning | For reading only | Readers | One more mode | Easy | Not planned |

## Recommendation

Ideas 5 and 4 together, with the headings of idea 2: pick a shape by its meaning, and put a word on
the arrow.

| What happens | What exists |
|---|---|
| Start / end: pill | Person: small figure (new) |
| Step: rounded box | System: square-cornered box |
| Decision: diamond | Data store: cylinder |
| | Document: page with a wavy edge (new) |

Arrows have one look and a choice of seven words: yes, no, calls, reads, writes, sends, depends on.
An arrow starts at whoever acts, so "Service reads Database" points to the database. Without a word
it means "then" between two steps; a line without a head means "somehow related".

Line styles with a meaning were dropped: people who do not notice today that arrows can differ
would not notice another arrowhead either. A legend filled from the fixed set is a good addition.
Ideas 6 and 9 come too early, since they only work once people use the meanings.

The trade-off: the set is incomplete, without a queue or an external system, and people who know
UML or BPMN will miss things. It fits quick sketches in a team, not formal architecture documents.

## Decision

- Arrows get words and no styles with a meaning.
- One fixed set of meanings for shapes, as recommended, tried with a prototype before it is built.

The work, in this order:

1. #210: text on connectors. #216: the suggested words.
2. #217: the prototype of the chooser, tried by redrawing two or three real diagrams.
3. #218: meanings for shapes. #219: the help page and the legend.

## Open questions

- Whether people pick a meaning at all, or take the plain box. The prototype shows it.
- Step rounded and system square-cornered, or the other way round. UML draws actions with rounded
  corners; classic flowcharts draw a step with square ones. The prototype shows whether the two are
  told apart.
- Whether something is missing. The first candidate is a queue.
