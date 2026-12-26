# ADR-6J688RHJ: Links open http, https and mailto addresses and lead to objects of the same board, on Ctrl+click

**Supersedes.** ADR-6HWPPGJK

**Context.** Formatted text has links (issue #150): `[text](address)` and web addresses written out. Boards come from
`.malzeit` files and from other people in a room, so a text is not trusted: an address such as `javascript:` must never run, and
`data:` or `file:` should not open either. An object with text is also picked by a click, moved by a drag and opened for writing by a
double-click, and a link takes up part of what those gestures act on. A board grows into areas, and an agenda or an overview should lead
to them (issue #186).

**Decision.** Two kinds of address become links, wherever Markdown is read; any other leaves `[text](address)` as typed, so nothing is
hidden behind link text.

- Web and mail addresses: `http:`, `https:` and `mailto:`. The Markdown reader parses the address with the browser's `URL` and keeps
  the parsed address, with a host for the web schemes, and only that is drawn, opened and written into an SVG. A written-out address
  counts when it starts with `http://`, `https://` or `www.`, the last opened with `https://`.
- Objects of the same board: `#` and the object's ID, or its first eight characters, as in `[Retro](#3f2a91bc)`. The ID is compared
  with those of the board and never goes into an address that is opened. The name of a frame is no address.

Ctrl+click or Cmd+click on a link follows it, with both keys on every system, with Select or Lasso active, and in Zen Mode with any
tool. It happens on the release of the click and changes neither the selection nor the board. A web or mail address opens in a new tab
with `noopener` and `noreferrer`, so the page cannot reach malzeit's. An object of the board comes into view as a hit of the search does,
for this person only. A plain click, a drag and a double-click on a link do what they do on the rest of the object. Resting the pointer on
a link shows a hand while the key is held, and a tooltip with the address or the target's name and the click.

A link whose object is not on the board is faint with a dashed line, its tooltip says why, and the click does nothing. Whether it leads
somewhere is found when it is drawn, so it works again when the object comes back.

"Copy link" makes such a link for one object. In copies of several objects, the links between them lead to the copies, as connectors do.

In an SVG export a link is an `a` element: with the same address, or with the `id` of the group that holds the target. A target that is not in
the exported picture leaves the text without a link.

**Alternatives.** A plain click opens the link: quicker to find, but a double-click would open it on its first click, and an object could
not be picked by its link. A chip with the address next to a hovered link: no gesture changes, but it is a new piece of UI on the board.
`tel:` and `ftp:` as well: little use in a call, and every scheme let through is one more to think about. The name of a frame as an address:
it reads well while writing, but breaks when the frame is renamed, two frames can share it, and other objects have none. A dead link shown
as typed: it looks like a mistake in the Markdown, and the text would change its size when somebody deletes the target.

**Consequences.** Opening a web address is a navigation the user asks for, in a new tab, not a request of malzeit's page, so the rule of no
requests to outside services at run time (ADR-6J5CE00M) stands. The tooltip shows where a link leads before the click. A Ctrl-drag that
starts on a link opens nothing and does not move the object. The file format stays: the text is only text, and an older malzeit shows such a
link as typed. Objects get new IDs when they are cut and pasted, so links from elsewhere to them are dead after that. How a dead link looks
depends on the whole board, so the code that draws a text asks the painter for it and no layout keeps it. The coding agent's tool reads
the same two kinds (`testdata/texts/`).
