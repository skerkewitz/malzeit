# Proposal

## Why

A board grows into areas: an agenda, a frame per topic, a list of decisions. Links in a text open web and mail addresses only, so an
agenda cannot lead to its topics (issue #186).

## What Changes

- `[Retro](#3f2a91bc)` in a text with Markdown on is a link to the object with that ID on the same board.
- Ctrl+click or Cmd+click on it moves one's own view there, as going to a hit of the search does, in Zen Mode too.
- The tooltip names the target. A link whose target is gone is drawn faint and dashed, and its tooltip says why.
- Copy link, in the menu with the ID in the inspector and in More, copies such a link for one object. There is no key for it.
- Copies of a text and its target keep the link between them.
- An SVG keeps links to objects that are in it.

No new kind of object, no change of the file format: an older malzeit shows such a link as typed.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `formatted-text`: the address, following the link, the tooltip and dead links.
- `clipboard`: links between objects that are copied together.
- `inspector`: Copy link beside Copy the ID.
- `quick-bar`: Copy link in More, for locked objects too.
- `board-export`: such links in an SVG.

## Impact

- `web/src/engine/`: `markdown.ts`, `boardLinks.ts` (new), `richText.ts` and the painters, `boardSearch.ts`, `clipboard.ts`, `export.ts`.
- `web/src/ui/`: `ObjectId.svelte`, `Bar.svelte`, `App.svelte`, `copy.ts`.
- `agent/malzeit-room/`: `marks.py` and `SKILL.md`, with a shared case in `testdata/texts/`.
- ADR-6J688RHJ replaces ADR-6HWPPGJK. Glossary, UI philosophy and the list of missing features.
