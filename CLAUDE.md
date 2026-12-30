# malzeit

malzeit is an endless-canvas whiteboard in the browser for sketching during calls at work:
drawing first, with sticky notes, Mermaid diagrams and live collaboration on top.
`docs/vision.md` describes the product, its users and the first and second version. Read it before
proposing a change.

Everything in the repository is English, in code and in the docs.

## Hard constraints

Each has a record that says why. Do not work around one; if it is in the way, say so.

- Running malzeit needs nothing but Python 3. The server uses the standard library only, and
  the release is a zip with the built app and a start script (ADR-6HK9Y1XX).
- No requests to external services at run time: no CDN, no analytics, every library bundled. The
  one exception is the server's request to is.gd for a room's short link, off unless it is
  started with `--allow-short-links --unsafe` (ADR-6J5CE00M); tests never contact is.gd.
- Rooms are joined by a UUID link and a screen name, never accounts (ADR-6HK9Y3J5).
- Everyone in a room draws at the same time; the server orders the changes, the last value of
  a property wins, deletion wins, and each person undoes only their own changes (ADR-6HM0645P).
- Board content is objects that stay editable, vector ones except for images, saved as versioned
  JSON in `.malzeit` files (ADR-6J5CE0DS). The pictures of images are stored once by hash
  (ADR-6J5CE0H3).
- Browser app: Vite build, Svelte for the controls, plain TypeScript for the canvas engine,
  with no Svelte inside the engine (ADR-6HK9Y68F).
- Live updates use Server-Sent Events and POST on the Python server, and stay there until they
  are measured to be a problem; no WebSocket is written for it. Messages are JSON and do not
  depend on the transport, which sits behind one interface on each side (ADR-6HPH4VR6).

## Code layout

- `server/`: the Python server. `server/run.py` is the entry point the start scripts
  `malzeit.sh` and `malzeit.cmd` call; the package is `server/malzeit_server/`, its tests
  (`unittest`, no pytest) are in `server/tests/`. Code must run on Python 3.9: no `match`, no
  `X | Y` outside annotations, `from __future__ import annotations` where annotations use
  newer syntax. `server/tests/test_python_version.py` checks the grammar on any Python, and
  `ruff.toml` holds the lint rules.
- `agent/malzeit-room/`: the tool and skill through which a coding agent joins a room (ADR-6HYG7N48), one
  folder that works on its own: standard library, Python 3.9, nothing imported from `server/`. Its
  tests are in `agent/tests/` (`unittest`). What an object can hold is also written there, in
  `objects.json`: change it with every change of an object's properties, words, limits or the file format, and add
  cases to `testdata/objects/`, which the app's tests run too (ADR-6HYG7NTD). Which frame holds what and the drawing order are written twice as well,
  with shared cases in `testdata/frames/` (ADR-6J0YKWCT), and so are the layout of text, the text areas and outlines of shapes and the ways of
  connectors, with shared cases in `testdata/texts/` (ADR-6J145SFH); a new kind of shape goes into `drawn.py` too. `SKILL.md` names what
  malzeit cannot draw yet; take a line out when it can.
- `web/`: the browser app. `web/src/engine/` is the canvas engine (no Svelte, no imports from
  `ui/`; `web/tests/engine-boundary.test.ts` checks it), with one file per
  type of object in `web/src/engine/objects/` (ADR-6HV0BV6Y). `web/src/room/` is the room's
  side in the browser, in plain TypeScript: the controller for sharing, joining and leaving, the
  session between the engine and the server, and the transport (ADR-6HPH4VR6). `web/src/ui/` holds the Svelte components,
  `web/tests/` the Vitest tests, `web/e2e/` the browser tests (Playwright, against the Python
  server and the build; `npx playwright install chromium` once per machine). The build goes to
  `web/dist/`, which the server serves. `web/CLAUDE.md` says how the browser tests read the
  board, what `npm run dev` cannot do and how the load test runs.
- `guide/`: the user guide, a VitePress project with packages of its own (ADR-6J5DG0ZB). A release publishes it on GitHub
  Pages; nothing of it is in the app or the release zip.
- The page is not a secure context when a colleague opens it over plain HTTP at a network
  address. Use only browser APIs that work without one: `crypto.getRandomValues`, not
  `crypto.randomUUID` (`web/tests/secure-context.test.ts` checks that one).

## How work is done

- What malzeit does is specified in `openspec/specs/`. A change of behaviour starts as an
  OpenSpec change (`openspec-propose`), is built with `openspec-apply-change` and archived
  with `openspec-archive-change` in the same pull request as the code (ADR-6HK9Y0TY). A fix
  that changes no specified behaviour needs no proposal. How drawing feels is found with a
  prototype first and specified afterwards.
- A problem that is still unclear goes to `sker-brainstorm` first; its result becomes an
  OpenSpec change. `sker-implement-idea` is not used here.
- OpenSpec runs with `OPENSPEC_TELEMETRY=0`. `.claude/settings.json` sets it for every Claude
  Code session and `dev/verify.py` for its own run; anywhere else, set it yourself.
  `openspec/config.yaml` holds the context and rules OpenSpec gives to every change.
- `.claude/settings.json` is the project's part of Claude Code's settings: that variable, the
  commands that run without a question (the verify script and what it runs, the record
  scripts, `./apmw install`, `npm ci`), and a hook that warns at the start of a session when
  the checkout lacks the skills or `web/node_modules`, or when the packages in that folder are
  not those of `web/package-lock.json`. Claude Code reads the file in the
  folder a session starts in, so start a session at the root of the checkout or worktree it
  works in: in `web/` the hook does not run, and a session started in one checkout that then
  works in another worktree has checked only the first. Personal settings go into
  `.claude/settings.local.json`, which git ignores.
- `sker-pr`, `sker-pr-sweep` and `sker-adr` come from the `sker-project` package (ADR-6HK9XYQS), pinned in
  `apm.yml` by commit, with the version tag in a comment. `./apmw install` puts them into
  `.claude/skills/` (git-ignored); run it once per checkout or worktree, and again when the
  pin in `apm.yml` changes.
- When several solutions are equally good and the choice shapes the product or the
  architecture, do not pick one silently: present the options and ask.

## Decision records

Why a decision was taken is in `docs/adr/<ID>-<start-of-title>.md`, one file per record (`# ADR-<ID>: Title`, then
**Context.**, **Decision.**, **Alternatives.** where there were any, **Consequences.**). The folder is the status
(ADR-6J5ARQE2): `docs/adr/` holds the active records, `docs/adr/superseded/` the replaced ones.
`python3 dev/new_adr.py "Title"` makes the ID and the file. A record is never edited or amended. A decision that makes an
older one wrong, even in part, replaces it as a whole: `python3 dev/new_adr.py --supersedes ADR-<ID> "Title"`, and the new
record states everything that holds now. One that only adds something is an ordinary new record. An open question
becomes a record only when it is decided. `python3 dev/check_adr.py` checks files, links and citations, and
`--list` prints all records with their titles. In text for people
(chat, pull requests, docs) the first mention of a record says what it decides, then the ID
in brackets: as "Rooms are joined through an unguessable link and a screen name, without
accounts" (ADR-6HK9Y3J5) says, or a few words of your own for a long title. Code comments,
commit subjects, tables and rule lists use the ID alone (`ADR-6HK9Y3J5`).

## Keep the documentation in step with the code

When a change touches what a document describes, update that document in the same change.

| Document | Describes | Update when |
|---|---|---|
| `README.md` | What the repository is, its state, how to run and build it, the layout | A command, a top folder or the state changes |
| `guide/pages/` | How to draw in a room, for colleagues who have never seen malzeit: the way to work, no details and no list of keys. The front matter of each page names the specs it describes | One of those specs changes in a way the page tells about, or a control in its pictures changes (`npm run guide-pictures` in `web/` makes them all again) |
| `docs/vision.md` | The product: the problem, the users, the first and second version, open questions | The scope changes or an open question is answered |
| `docs/missing-features.md` | What malzeit lacks compared with similar tools, and what it should get when | A missing feature is built, or its priority changes |
| `agent/malzeit-room/SKILL.md` | How a coding agent works in a room: the commands, the objects, what malzeit cannot draw yet | One of those changes |
| `docs/glossary.md` | The official name of everything people see or talk about, and the words not to use for it | Something gets a name, a new name or a new meaning, or a control its pictures show changes (`web/e2e/glossary-pictures.spec.ts` makes them again). Use its names in specs, issues, docs and the texts on the page. An old name goes into its last table, which `dev/check_names.py` reads |
| `docs/ui-philosophy.md` | How the controls are arranged, and where a new one goes | A control is added or moved, or the look changes |
| `web/CLAUDE.md` | What work in `web/` needs to know: how the browser tests read the board, their port, the dev server, the load test, the checks | One of those changes |
| `openspec/specs/` | What malzeit does, per capability | Archiving an OpenSpec change, in the same pull request |
| `openspec/config.yaml` | Context and rules for every OpenSpec change | A hard constraint is added or changed |
| `docs/adr/*.md` | Why a decision was taken | A decision is made or changed: a new record, and a replaced one moves to `docs/adr/superseded/` |

## Pull requests

The steps are the `sker-pr` skill. For this project:

- Branches: changes go into `develop`, and a release goes from `develop` into `main`
  (ADR-6HKAXG55). A release is an annotated tag `v<version>` on `main`, whose message is the
  release text; pushing it starts `.github/workflows/release.yml`, which builds the zip and
  makes the GitHub release. The version is the one in `web/package.json`, and the workflow
  refuses a tag that does not match it, so a release first raises it there in a pull request
  into `develop`. There is no rule for the version yet, so ask for it. Reviewer:
  `skerkewitz`. Every GitHub write (`gh`, `git commit`, `git push`, `git tag`) goes through
  `~/bin/gh-as-bot`.
- Worktrees: `malzeit-wt/<branch>`, next to the main checkout. After creating one, run
  `./apmw install` and `cd web && npm ci` in it.
- Verify: `python3 dev/verify.py`. It runs what CI runs (`.github/workflows/check.yml`), in
  CI's order, and stops at the first failure: the decision records, OpenSpec in CI's version, the build of the user guide with its links,
  the names that the glossary has replaced (`dev/check_names.py`), the requirements that comments cite (`dev/check_citations.py`), ruff, the server tests, the tests of the agent's tool, and in `web/` the types, dead code (knip), duplicate code (jscpd),
  the scenarios without a browser test (`dev/check_scenarios.py`),
  the build, the licences of the packages in it (`dev/check_licences.py`), the unit tests, the
  release zip and the browser tests. It takes about a minute and a half, a minute of it the
  browser tests; `--skip e2e` leaves those out, a step's name
  runs that step alone, `--list` shows them. Read its warnings: it tells when
  `openspec/changes/` holds a change that is not archived, and when it left ruff out because
  neither ruff nor pipx is installed. CI runs the same on every pull request, the server
  tests on Python 3.9 and 3.14 and on Windows, the browser tests in Chromium, in four parts at the
  same time that the required check `e2e` sums up. A check added
  to CI belongs in the script too.
- Issues and pull requests share one row of numbers, so `#363` alone does not say which it is. In
  text for people (chat, pull requests, comments, docs) write "issue #357" or "PR #363", in tables
  too, unless the words around it or a column heading already say it. Keywords and commit subjects
  keep the form GitHub expects.
- What follows, in a description: the OpenSpec change it implements and archives, the
  documents of the table above that it brought in step, and any new record with what it
  decides.
