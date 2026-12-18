# ADR-6HK9Y204: malzeit makes no requests to external services at run time

**Context.** Online services are not allowed at work for security reasons, and company
networks may block traffic to the outside. A board can hold internal information.

**Decision.** Every script, style sheet, font and library, Mermaid included, is bundled into
the build. The browser app talks only to the malzeit server it was loaded from, and the server
talks only to its clients. No CDN, no analytics, no update check.

**Consequences.** The build is larger; Mermaid alone is several megabytes, which is fine for a
local server. A library update reaches users only with a new release. The rule covers malzeit
when it runs; development tools such as npm and OpenSpec may use the internet at build time.
