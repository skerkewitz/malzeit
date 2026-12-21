# ADR-6HS5H89Y: The build is stamped into the app at build time, and the open info page shows only the build and the limits

**Context.** Nothing told which malzeit a server or a tab runs (issue #110). The server runs from
an unpacked zip with nothing but Python (ADR-6HK9Y1XX), so it cannot ask git, and a tab opened
before an upgrade keeps its old app, so the server cannot answer for the tab. A page that says
what a server runs is open to anyone who reaches the server, since there are no accounts
(ADR-6HK9Y3J5).

**Decision.** The Vite build stamps the version of `web/package.json`, the short hash of the
commit and the time of the build into the app, and writes the same three into
`web/dist/build.json`. The server reads that file once, at its start. A build outside a git
checkout says `dev` instead of a hash, and one with changed files adds `-dirty`. The server
renders the page `/info` itself: its build, the settings of its rooms and the fixed limits. The
menu's link to it carries the tab's build, and the page shows that build too when it differs.
The page leaves out the names given with `--allow-host`, the address the server listens on, how
many rooms are in use and the version of Python.

**Alternatives.** A build file made by `dev/package.py`: a server run from a checkout would have
none. A page drawn by the app: opened from an old tab it would load the new app and could not say
what the tab runs, and it would show nothing when the app itself is broken. Showing the page only
on the server's own machine: the person testing a shared server is a colleague at another one.

**Consequences.** Two builds of the same commit differ in their build time. Anyone who reaches
the server learns its version and its limits. A new setting of the server goes onto the page only
if it says nothing about who uses the server or where it runs.
