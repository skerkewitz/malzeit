# ADR-6HWPPGJK: Links open only http, https and mailto addresses, on Ctrl+click or Cmd+click

**Context.** Markdown notes get links (issue #150): `[text](address)` and web addresses written
out. Boards come from `.malzeit` files and from other people in a room, so a note's text is not
trusted: an address such as `javascript:` must never run, and `data:` or `file:` should not open
either. A note is also picked by a click, moved by a drag and opened for writing by a
double-click, and a link takes up part of the note those gestures act on.

**Decision.** Only `http:`, `https:` and `mailto:` addresses become links. The Markdown reader
parses the address with the browser's `URL` and keeps the parsed address, with a host for the
web schemes, and only that address is drawn as a link, opened and written into an SVG. Any other
address leaves `[text](address)` as typed, so nothing is hidden behind link text. A written-out
address counts when it starts with `http://`, `https://` or `www.`, the last opened with
`https://`.

Ctrl+click or Cmd+click on a link opens it, with both keys on every system, with Select or
Lasso active. It opens in a new tab with `noopener` and `noreferrer`, so the page cannot reach
malzeit's. The link opens on the release of the click and changes neither the selection nor the
board. A plain click, a drag and a double-click on a link do what they do on the rest of the
note. Resting the pointer on a link shows a hand and the page's tooltip with the address and the
click. In an SVG export a link is an `a` element with the same address.

**Alternatives.** A plain click opens the link: quicker to find, but a double-click on a link
would open a tab on its first click and take the focus, and a note could not be picked by its
link. A chip with the address next to a hovered link that opens on a click: no gesture changes,
but it is a new piece of UI on the board. Allowing `tel:` and `ftp:` as well: little use in
notes from a call, and every scheme let through is one more to think about. Links drawn but not
clickable in the SVG: the address is already checked, so the `a` element costs nothing more.

**Consequences.** Opening a link is a navigation the user asks for, in a new tab, not a request
of malzeit's page, so the rule of no requests to outside services at run time (ADR-6HK9Y204)
stands. A link whose text names another address is shown for what it is by the tooltip before
the click. A Ctrl-drag that starts on a link opens nothing and does not move the note. Links in
plain notes, shapes and texts come with formatted text there (#152) and follow this record.
