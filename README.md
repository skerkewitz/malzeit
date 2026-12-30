# malzeit

An endless-canvas whiteboard that runs in the browser, for sketching during calls at work.
Draw lines, shapes, arrows and text, add sticky notes and Mermaid diagrams, and share the
board with colleagues so that everyone draws on it at the same time. It runs on your own machine, or on a
server your team shares, with nothing but Python 3 and contacts no service outside, unless you turn on
[short links](#short-links-for-a-demo).

**State:** prototype. It draws freehand, shapes, arrows, text, sticky notes, frames and Mermaid diagrams, takes
pasted screenshots, saves boards to files, exports PNG and SVG, and shares a board in a room where everyone draws at once. `docs/vision.md`
describes what malzeit is for, what the first version contains and what the second will add, `docs/missing-features.md` what it lacks.

**How to use it** is in the [user guide](https://skerkewitz.github.io/malzeit/): joining a call, drawing, keeping the board. User guide in malzeit's
main menu leads there too. It describes the newest release. `?` in malzeit lists all keys, and every button says what it does when
the mouse pointer rests on it. What malzeit does in every detail is specified in `openspec/specs/`.

## Run it

You need Python 3.9 or later to run malzeit, and nothing else. Download
`malzeit-<version>.zip` from the
[releases](https://github.com/skerkewitz/malzeit/releases), unzip it, and start the server:

```bash
./malzeit.sh            # Windows: malzeit.cmd
```

From a checkout of the repository, build first; that also needs Node.js 22.12 or later:

```bash
./build.sh              # Windows: build.cmd
./malzeit.sh
```

`build.sh` installs the browser app's packages, builds it into `web/dist`, and packs the
release zip into `release/`.

The server prints the address to open on your machine and the addresses colleagues on the
same network can open. Anyone on that network can open them, a hotel's or a café's Wi-Fi
included; they can make rooms of their own, but join yours only with its link. The server says
so at start, unless it listens only on this machine. Options: `--port 9000` for another port, `--host 127.0.0.1` to allow
only your own machine, `--allow-host <name>` for a name the server should answer to;
`--allow-short-links --unsafe` for [short links in a demo](#short-links-for-a-demo);
`./malzeit.sh --help` lists them all. "Run it as a shared server"
below is for a server that stays up and that a team shares.

Of several addresses for colleagues the first is that of the default route, and mostly the one to send. On Linux
and macOS the server lists one for each network the machine is connected to, a VPN included, and also those of
containers and virtual machines, which no colleague reaches. On Windows it lists what the system gives for the
machine's name, and an address can be missing. `--host` with that address, such as `--host 10.8.0.5`, makes the
server listen there alone and print it
([ADR-6J3BVZ3D](docs/adr/6J3BVZ3D-the-server-prints-one-address-per-network.md)).

Open the address, click Share at the top right and send your colleagues the link. Each browser tab in a room keeps one connection to the
server open, and a browser opens at most six to one server, so use rooms in at most five tabs of the same browser.

Everyone in a room runs the same version of malzeit. After an upgrade of the server, a tab that was open before has to be reloaded, and says so
([ADR-6HR66APX](docs/adr/6HR66APX-a-room-takes-no-browser-that-draws-an-older-file.md)). A newer malzeit opens the boards of every
older one; an older one may refuse a file that a newer one saved, and says that it is too new.

## Let a coding agent draw with you

A coding agent such as Claude Code can join a room as one more person. You ask it in its own window, for
example "draw the states of the selection on the board" or "turn the note about the release into
Markdown", and everyone in the room sees what it draws. malzeit itself holds no AI
([ADR-6HYG7N48](docs/adr/6HYG7N48-a-coding-agent-joins-a-room-from-outside-through-a.md)).

Select something and say "this note" or "what I have selected", and tell the agent your screen name: it then asks your malzeit
what is selected. To name one exact object, copy the first eight characters of its ID, which the inspector shows
beside what is selected, and say "make 3f2a91bc green". You can also say "look at what I just changed": the agent's tool tells it what others did
since it last read the board, and who.

Ask for a picture from your project, such as "put the screenshot of the login page on the board and mark what is wrong": the agent adds a PNG or JPEG of up
to 4 MB from your machine, without what a photo's metadata tells
([ADR-6JE60WXC](docs/adr/6JE60WXC-the-agent-s-tool-uploads-a-picture-file-as-it-is.md)).

Ask "which box do you mean?", and the agent points: its pointer goes to the object and draws a trail round it that fades, as with
your laser pointer. It moves nobody's view
([ADR-6JDZVTSS](docs/adr/6JDZVTSS-an-agent-points-with-its-pointer-and-a-laser-trail.md)).

The folder `agent/malzeit-room` in the unpacked zip is all it needs, with Python 3.9 or later. For Claude Code, copy
it to your skills:

```bash
mkdir -p ~/.claude/skills
cp -r agent/malzeit-room ~/.claude/skills/
```

On Windows, copy it to `%USERPROFILE%\.claude\skills\malzeit-room`. Then start Claude Code anywhere, give it the
room's link and say what you want. For another agent that can run commands, tell it to read `SKILL.md` in that folder.
After an upgrade of malzeit copy the folder again: a room refuses a tool that is older than its board.

The agent shows as "Claude (AI)" in the row of people. It can take back its own changes, but keeps an object
of its own that you have changed or connected something to since. Until it leaves it knows
its own objects by the names it gave them, so that it can correct a drawing. A frame it moves takes along what it
holds, as yours do. After each change its tool tells it what probably looks wrong, such as text that does not fit or an
arrow through a word ([ADR-6J145SFH](docs/adr/6J145SFH-the-agent-s-tool-estimates-how-large-texts-are.md)). It leaves when you tell it to. Before you
use it, know this:

- **The board leaves your machine.** What the agent reads and sees, handwriting and names included, goes to the company that
  runs its model. It joins only rooms whose link you give it. Ask the others in the room, and
  at work check that you may.
- **It can do more than draw.** The tool changes only the board, but the agent runs on your machine with the rights
  you gave it. Anyone in the room can write on the board, also a text meant to mislead an agent. The skill tells it to
  take instructions only from you; that is a rule and no guard, so read what it asks permission for.
- **It sees the board only while somebody has the room open.** To read handwriting or check its own drawing it asks for a
  picture, which an open malzeit tab in the room draws, also one in the background. A small eye at its avatar shows when it
  looked, and the avatar's tooltip keeps the time. Nobody is asked first
  ([ADR-6HZYZN9P](docs/adr/6HZYZN9P-an-agent-sees-a-picture-of-the-board-that-an-open.md)).
- **It can ask what you have selected.** Your open tab tells it only when it asks, and only you see that it did, by the same
  eye. It goes by the screen name, so whoever is in the room could ask for anyone's selection
  ([ADR-6J3ZCCPQ](docs/adr/6J3ZCCPQ-an-agent-asks-one-person-s-open-tab-what-is.md)).

## Run it as a shared server

The same zip also runs as a server that stays up for weeks and that a team shares, for example
when colleagues cannot reach each other's laptops. Unzip it on the server, here to
`/opt/malzeit`, and start it as on a laptop:

```bash
/opt/malzeit/malzeit.sh --port 8080
```

Colleagues open `http://<server>:8080/` and draw. A board that is not shared never reaches the
server: it stays in the browser and in the files saved from it. The server holds only rooms,
in memory, and writes nothing to disk. Anyone who can reach the port can open malzeit and make
rooms, and anyone who has a room's link can join it, so put the server where only colleagues
reach it.

The server answers only to the names it knows: IP addresses, `localhost`, and the machine's
name as the system gives it, its first part and that part with `.local`. A page of another
site cannot change anything on it, and cannot read its answers by making its own name point at
the server. Colleagues who open it under another name, such as its full DNS name, get status
403 until it is started with that name: `--allow-host malzeit.example.com`, once for each
name ([ADR-6HR7N7Y5](docs/adr/6HR7N7Y5-the-server-answers-only-to-known-host-names-and.md)).
A connection that sends or takes nothing for 30 seconds is closed, so a client that sends
half a request holds no thread; event streams carry a comment every 15 seconds and stay open.

To start it with the machine, a systemd unit such as this one, saved as
`/etc/systemd/system/malzeit.service` and started with `systemctl enable --now malzeit`:

```ini
[Unit]
Description=malzeit whiteboard
After=network-online.target
Wants=network-online.target

[Service]
ExecStart=/usr/bin/python3 /opt/malzeit/server/run.py --port 8080
DynamicUser=yes
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

The server needs no account or folder of its own, which is what `DynamicUser=yes` gives it.
`journalctl -u malzeit` shows its log: the addresses it printed at start, and one line per
request other than the messages a room took. Stopping or restarting the service ends every
room; the browsers keep their copies and offer to share them again. A tab opened before an
upgrade has to be reloaded before it can share a room on the new server.

`/info` on the server, such as `http://<server>:8080/info`, shows which build it runs (version,
commit and build time), the settings of its rooms and the fixed limits. "About malzeit" in the
menu opens it, and when the tab still runs another build than the server, the page shows both.
Anyone who reaches the server can open the page, so it names neither the hosts given with
`--allow-host`, nor the address the server listens on, nor how many rooms are in use.

What keeps the server's memory within bounds:

- A room with nobody in it expires. The server removes it, with its board and pictures, 24
  hours after the last person left, or after it was made if nobody joined. A room with
  someone in it never expires. `--empty-room-hours 72` sets another time; fractions such as
  `0.5` work. Whoever opens the link of an expired room is told that the room is gone, and is
  offered the copy their browser kept, as after a restart.
- The server holds at most 100 rooms at a time; `--max-rooms 500` sets another number. At the
  limit a new room takes the place of a room nobody is in: first a room nobody ever joined,
  the oldest, then the room that has been empty longest. A room nobody has joined yet is kept
  for its first minute, so that whoever shared it gets in. Share fails for two reasons, and its
  message says which: every room the server can hold has someone in it, or too many new rooms are
  waiting for someone to join them. The second passes within a minute. It comes at the limit, when
  one of the rooms was made in the last minute and nobody has joined it, and on a server with free
  places too, at the 10 rooms of the next point
  ([ADR-6J5CE07S](docs/adr/6J5CE07S-a-room-s-board-lives-in-the-server-s-memory-on-a.md)).
  A room holds at most 20 MB of board and 100 MB of pictures, so 100 rooms at their limits are
  12 GB.
- At most 10 rooms nobody has joined yet are held at a time; a new room beyond them takes the
  place of the oldest of them once it is a minute old, and is refused before. A script that
  makes rooms in a loop therefore pushes out at most 10 rooms people used, then only its own.
  A script that also joins and leaves each room can still empty the server: malzeit has no
  accounts, and only access control in front of it, such as a reverse proxy with a login,
  stops that.
- A room's board holds at most 20,000 objects, and one change at most 40,000 patches. The
  objects are five times the large board of nine 4K screens of handwriting, and the patches are
  enough to put one full board in place of another, as opening a file in a room does. The server
  refuses a change or a new room above either, so that no one in a room holds it up with a huge
  change, and the person sees that the board is full, or that the change is too large to send or
  the board too large to share. `--max-objects 50000` and
  `--max-patches 100000` set other numbers, for a team with very large boards or a small
  machine that wants tighter limits; each takes a whole number from 1. The browsers in a room
  learn the numbers when they join and take back a change above them without sending it.
  Whoever raises `--max-objects` gives `--max-patches` twice that number, or a full board cannot be
  opened over another. Raising them leaves the 20 MB board and the 24 MB request in force: past about
  500,000 patches a change no longer fits into one request.
- A browser that stops reading, such as a laptop gone to sleep, is cut off once 8 MB of events
  wait for it, not counting the largest of them, since one change can be as large as a board. It
  connects again by itself when it is back and gets the board as it is then.
  While a browser on a slow line takes a large board, as many events as the board's size may
  wait behind it, so that it is not cut off over and over.

A reverse proxy in front of malzeit, for HTTPS or a name without a port, has to pass the
event stream `/api/rooms/<uuid>/events` on as it comes, without buffering, and leave it open.
The server sends `X-Accel-Buffering: no` with it, which nginx obeys; other proxies need
buffering switched off for that path. A quiet stream carries a comment line every 15 seconds,
so a read timeout of a minute is enough. Requests are up to 24 MB, a board of 20 MB and
some room, which is more than nginx takes by default (`client_max_body_size 24m;`). With a lower
number, opening or sharing a large board fails. The proxy has to pass on the browser's `Host`
with its port (nginx: `proxy_set_header Host $http_host;`, since `$host` drops a port such as
`:8443`), and malzeit needs the proxy's name with
`--allow-host`; without both, the server refuses the page's requests with 403. Start malzeit
with `--host 127.0.0.1` then, so that only the proxy reaches it.

Every tab in a room holds one connection for its event stream, and a browser opens at most six
to one server. With all rooms on one server that is about five room tabs per browser, whatever
the rooms; tabs that are not in a room do not count.

## Short links for a demo

On a public demo server, a room's link is too long to type or read out. Started with

```bash
./malzeit.sh --allow-short-links --unsafe
```

the server fetches a short link from [is.gd](https://is.gd) for each room, once, such as
`https://is.gd/x0wJWF`, and the page shows it under the room's link. Both options are off by
default. Do not use them on a server at work:

- is.gd, an outside service, learns the link of every room, and whoever has a room's link can
  join it.
- The code of a short link has about six characters. It can be found by trying, unlike the UUID in
  the room's link.

`--unsafe` says that you accept this: without it, the server does not start with
`--allow-short-links` and says why. Alone it changes nothing. Without the two options malzeit never
contacts is.gd, and no page can switch short links on
([ADR-6J5CE00M](docs/adr/6J5CE00M-malzeit-makes-no-requests-to-outside-services.md)).

The short link leads to the address the page was opened at, so open malzeit at the address your
visitors use; a page at `localhost` gets none. When is.gd does not answer, only the room's link
shows.

## Develop

```bash
./build.sh              # everything, as above: packages, build, release zip
python3 dev/verify.py   # every check CI runs, in CI's order, stopping at the first failure;
                        # about a minute and a half. --skip e2e leaves the browser tests
                        # out, --list shows the steps
```

`dev/verify.py` is the one command to run before a pull request. Its steps, one by one:

```bash
cd web
npm run dev             # Vite dev server with hot reload, at http://localhost:5173/; it
                        # has no room API, so sharing a board needs the Python server
npm run check           # types (svelte-check)
npm run knip            # dead code: files, dependencies and exports nothing uses
npm run jscpd           # duplicate code in web/src and server/; fails above 2%
npm run build           # build into web/dist, which the Python server serves
npm test                # unit tests (Vitest); after a build also checks the built files
npm run e2e             # browser tests (Playwright) on the build, through the Python server;
                        # once per machine first: npx playwright install chromium.
                        # MALZEIT_E2E_PORT=8770 moves their server from port 8765
MALZEIT_LOAD=1 npx playwright test e2e/load.spec.ts
                        # eight pages on a board of 2000 objects for a minute; prints the
                        # lag of each change and the server's processor time
MALZEIT_BENCHMARK=1 npx playwright test e2e/benchmark.spec.ts
                        # boards of 1 to 100 4K screens: size, time to open, whether the
                        # browser keeps them, panning speed
cd ..
python3 -m unittest discover -s server/tests -t server   # server tests
python3 -m unittest discover -s agent/tests -t agent     # tests of the coding agent's tool
python3 dev/check_adr.py                                 # decision records; --list prints them all, and
                                                         # --skip openspec/changes/archive leaves out history
python3 dev/check_scenarios.py                           # scenarios without a browser test,
                                                         # tests without a scenario
python3 dev/check_citations.py                           # comments that cite no requirement
python3 dev/check_names.py                               # names that the glossary has replaced
python3 dev/check_licences.py                            # licences of the packages in web/dist
python3 dev/package.py                                   # the release zip from web/dist
ruff check server dev agent                              # Python lint (ruff.toml), if ruff
                                                         # is installed; CI always runs it
```

Add `?tune` to malzeit's address for a panel that changes how strongly the pen smooths, how closely a stroke has to match a shape to be
recognised, and how pictures are scaled and encoded, with the format and size the last picture got.

The user guide is a project of its own in `guide/`, made with [VitePress](https://vitepress.dev)
([ADR-6J5DG0ZB](docs/adr/6J5DG0ZB-the-user-guide-is-a-vitepress-site-on-github-pages.md)); nothing of it gets into the app or the release zip:

```bash
cd guide
npm ci
npm run dev             # the guide while it is written, with hot reload
npm run build           # the site, into guide/dist; fails on a dead link
cd ../web
npm run guide-pictures  # builds the app and makes all pictures of the guide again; look at them before committing
```

A release is an annotated tag `v<version>` on `main`, with the version of
`web/package.json`. Pushing the tag starts the `release` workflow
(`.github/workflows/release.yml`): it builds the zip, runs the tests and makes the GitHub
release with the zip attached and the tag's message as its text. Only its last job, which
makes the release from the zip the build job left, may write to the repository.

After it the `guide` workflow (`.github/workflows/guide.yml`) publishes the user guide of the newest release on GitHub Pages. To publish it
again, start that workflow by hand on `main`.

The server's room interface takes and gives JSON; live updates come as Server-Sent Events,
behind one transport interface in `web/src/room/`. They stay that way until they are measured
to be a problem ([ADR-6HPH4VR6](docs/adr/6HPH4VR6-live-updates-stay-on-server-sent-events-and-post.md)).

| Request | What it does |
|---|---|
| `POST /api/rooms` with `{"objects": [...], "version": 5}` | Creates a room with that board; answers `{"id": "<uuid>"}`, or 503 when it has no free room; the header `Malzeit-Refusal` says why: `rooms-in-use`, or `rooms-waiting` when it helps to try again in a minute |
| `GET /r/<uuid>` | The app's page, which then joins the room |
| `GET /api/rooms/<uuid>/events?client=<id>&name=<name>&version=5` | One person's event stream: `welcome` with the board and the people, then `change`, `progress`, `presence`, `joined` and `left`, and `outdated` when a newer malzeit joins, after which the stream ends. For [pictures of the board](docs/adr/6HZYZN9P-an-agent-sees-a-picture-of-the-board-that-an-open.md): `draw` asks a page that joined with `&draws=1` for one, `picture` brings it to whoever asked, or says why there is none, and `looked` tells the others. For [what somebody has selected](docs/adr/6J3ZCCPQ-an-agent-asks-one-person-s-open-tab-what-is.md): `tell` asks the page of that person, which joined with `&selects=1`, `selected` brings the ids or says why there are none, and `looked` tells that person alone |
| `POST /api/rooms/<uuid>/messages` with `{"client": "<id>", "version": 5, "messages": [...]}` | One browser's `change`, `progress`, `presence` and `leave` messages, in order, and those for a picture of the board: `look` asks for one, `drawn` is a page's answer to `draw`; and for a selection: `selection` asks for that of one person, `told` is the page's answer to `tell`; 403 from someone not in the room, 413 for a change or a board above the limits, 429 when too many pictures and selections are asked for |
| `PUT /api/rooms/<uuid>/pictures/<hex>` with a PNG or JPEG | Adds a picture to the room under the hex SHA-256 of its bytes, before the change that shows it; refused with 400 for a wrong name, type or hash, and with 413 above 4 MB, for more than 16 million pixels, or when the room's pictures would pass 100 MB |
| `GET /api/rooms/<uuid>/pictures/<hex>` | The picture's bytes, which never change |
| `POST /api/rooms/<uuid>/short-link` with `{"link": "<the room's link>"}` | The room's short link, as `{"link": "https://is.gd/…"}`, with `null` when is.gd gives none; 404 on a server without [short links](#short-links-for-a-demo) |
| `GET /api/addresses` | The addresses for colleagues as `{"links": [...]}`, in the order of the start output, but looked up again for each request |

Objects travel as a `.malzeit` file holds them: a stroke's `points` is compact text
([ADR-6HRH9JCS](docs/adr/6HRH9JCS-pen-strokes-are-stored-as-rounded-steps-in-a.md)), which
the server keeps as it is. `version` is the highest board format version the browser can draw (`FORMAT_VERSION` in
`web/src/engine/format.ts`). A room keeps the highest one it was sent. The three requests
that carry it are refused with 409 for a lower one, and a browser that joins with a higher one
takes everyone below it out of the room with `outdated`. A request without a version comes
from a malzeit older than this check: the event stream and the messages get 404, as for a room
that is gone, and a new room gets 409.

Every request gets 403 when its `Host` names a host the server does not answer to, and a POST
or PUT also when its `Origin` names another scheme, host or port than its `Host`.

## Layout

| Path | Holds |
|---|---|
| `malzeit.sh`, `malzeit.cmd` | Start scripts; they pass their arguments to the server |
| `build.sh`, `build.cmd` | Build scripts: the browser app and the release zip |
| `release/` | The release zip `build.sh` packs (not in the repository) |
| `server/` | The Python server (standard library only) and its tests |
| `web/` | The browser app: `src/engine/` is the canvas engine in plain TypeScript, `src/ui/` the Svelte components around it, `tests/` the unit tests, `e2e/` the browser tests |
| `agent/` | `malzeit-room/`, the tool and skill through which a coding agent joins a room, one folder that works on its own; `tests/`, its tests |
| `guide/` | The user guide: its pages and pictures in `pages/`, built with VitePress into a site on GitHub Pages. Not part of the app |
| `testdata/frames/` | Boards with frames in frames as JSON: which frame each object is in, and the drawing order. The browser's tests and those of the agent's tool both run them |
| `testdata/objects/` | Objects malzeit draws and does not draw, as JSON. The browser's tests and those of the agent's tool both run them |
| `testdata/texts/` | How large texts are and where those of connectors lie, as JSON. The browser's tests and those of the agent's tool both run them |
| `testdata/rooms/` | Cases for the rules of a room as JSON: changes with the board they end with, and messages the server takes or refuses. The server's tests and the browser's run them, and those of the agent's tool run the changes |
| `docs/vision.md` | The product: the problem, the users, the first and second version, open questions |
| `docs/missing-features.md` | What malzeit lacks compared with Miro, Figma, Excalidraw and other tools, and what it should get |
| `docs/glossary.md` | The official names of the things in malzeit |
| `docs/ui-philosophy.md` | How the controls are arranged, and where a new one goes |
| `docs/ADR.md`, `docs/adr/` | Decision records: why things are the way they are. `docs/adr/` holds the active ones, `docs/adr/superseded/` the replaced ones |
| `openspec/` | Specifications of what malzeit does, and the changes on the way ([OpenSpec](https://github.com/Fission-AI/OpenSpec)) |
| `dev/` | Scripts for development: `verify.py` (every check CI runs), `new_adr.py`, `check_adr.py`, `check_scenarios.py`, `check_citations.py`, `check_names.py`, `check_licences.py`, `package.py`, `lucide_icon.py` (turns a Lucide icon into a line of `web/src/ui/icons.ts`), `cut_fonts.py` (makes the fonts in `web/src/engine/fonts/` from their originals), `measure_fonts.py` (writes how wide their characters are, for the coding agent's tool) |
| `.github/` | CI: `workflows/check.yml` runs the checks on every pull request and on `develop` and `main`, `workflows/release.yml` makes a release from a tag, `workflows/guide.yml` publishes the user guide after it, `dependabot.yml` asks for dependency updates once a week. The workflows use actions by commit, with the version in a comment; Dependabot moves both |
| `CLAUDE.md`, `web/CLAUDE.md` | Instructions for the AI agents that write most of the code: the constraints, the layout, how work is done |
| `.claude/` | Claude Code's part: `settings.json` (commands allowed without a question, a hook that checks the checkout when a session starts) and `skills/`, which holds links to `.agents/skills/` and what `./apmw install` adds |
| `.agents/` | The OpenSpec skills, where OpenSpec installs them |
| `apm.yml`, `apm.lock.yaml`, `apmw`, `apmw.cmd`, `apm/` | The agent skills this project uses, installed with `./apmw install`: `apm.yml` names the package by commit, with its version tag in a comment, and `apm.lock.yaml` records what was installed |
| `LICENSE`, `LICENSE-lucide`, `LICENSE-mermaid`, `LICENSE-packages`, `LICENSE-fonts` | malzeit's licence, that of the Lucide icons it copies, that of Mermaid with what Mermaid itself takes from others, those of the other packages in the built app, and those of its fonts |
| `ruff.toml`, `.editorconfig` | The lint rules for the Python code; indentation and line ends for editors |

## License

MIT, see `LICENSE`. The standard icons in `web/src/ui/icons.ts` are copied from
[Lucide](https://lucide.dev), under the ISC licence and, for those Lucide took from Feather, the
MIT licence; both are in `LICENSE-lucide`. The built app holds [Mermaid](https://mermaid.js.org)
and its language package, under the MIT licence in `LICENSE-mermaid`. It also holds code of
[Svelte](https://svelte.dev), [@noble/hashes](https://github.com/paulmillr/noble-hashes),
[clsx](https://github.com/lukeed/clsx), [Vite](https://vite.dev) and
[Rolldown](https://rolldown.rs), all under the MIT licence; their texts are in
`LICENSE-packages`. Its fonts are cut from [Inter](https://rsms.me/inter/),
[Source Serif 4](https://github.com/adobe-fonts/source-serif), [JetBrains Mono](https://www.jetbrains.com/lp/mono/) and
[Shantell Sans](https://shantellsans.com), under the SIL Open Font License 1.1 in `LICENSE-fonts`. The release zip
holds all of these files.

The fonts are in the repository as the built app uses them, so a build needs no font tools. `dev/cut_fonts.py` made
them; the comment at its top says how to run it again, for a new version of a font. Run `dev/measure_fonts.py` after it, which
writes the widths of their characters for the coding agent's tool.

A new package in the built app needs its licence text in `LICENSE-packages`, and so does one
whose licence text changes with an update. `dev/check_licences.py` compares the build with the
licence files and names what is missing.
