# Design

## Context

malzeit makes no requests to other hosts at run time (ADR-6J5CE00M). A link that a person clicks is not such a request: the
browser opens another page, as with a link in a note. The guide's address is known when the app is built.

## Decisions

- **A link, as About malzeit is one**, with `target="_blank"`, so that the board stays open and the browser's own ways to open or
  copy a link work.
- **`rel="noopener noreferrer"`.** The address of a room is its key (ADR-6HK9Y3J5). Browsers send another site only the
  origin by default, but a name of a server at work is nothing for another site either, so the link sends nothing.
- **First of the items that explain**, before What shapes mean: whoever is new needs it before the others. About malzeit stays last.

## Risks

- On a network without the internet the new tab shows the browser's error. The board is not affected, and Keyboard shortcuts
  works without it.
- The guide describes the newest release, and the server may run an older one. The guide says which version it is for.
