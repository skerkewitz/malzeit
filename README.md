# malzeit

An endless-canvas whiteboard that runs in the browser, for sketching during calls at work.
Draw lines, shapes, arrows and text, add sticky notes and Mermaid diagrams, and let a
colleague take over the board while you watch. It runs on your own machine with nothing but
Python 3 and contacts no service outside.

**State:** first prototype. You can draw freehand strokes with a smoothed pen, pan and zoom.
Nothing is saved yet, and there is no collaboration yet. `docs/vision.md` describes what
malzeit is for and what the first version contains.

## Run it

You need Python 3.9 or later to run malzeit, and Node.js 22.12 or later once to build the
browser app.

```bash
cd web && npm ci && npm run build && cd ..
./malzeit.sh            # Windows: malzeit.cmd
```

The server prints the address to open on your machine and the addresses colleagues on the
same network can open. Options: `--port 9000` for another port, `--host 127.0.0.1` to allow
only your own machine; `./malzeit.sh --help` lists them all.

How to use it: drag with the left mouse button to draw. Drag with the middle button, or hold
the space bar and drag, to move the canvas. Turn the wheel to zoom; click the percentage in
the bottom right corner to go back to 100%. Add `?tune` to the address for a panel that
changes how strongly the pen smooths.

## Develop

```bash
cd web
npm run dev             # Vite dev server with hot reload, at http://localhost:5173/
npm run check           # types (svelte-check)
npm run build           # build into web/dist, which the Python server serves
npm test                # unit tests (Vitest); after a build also checks the built files
cd ..
python3 -m unittest discover -s server/tests -t server   # server tests
python3 dev/check_adr.py                                 # decision records
```

## Layout

| Path | Holds |
|---|---|
| `malzeit.sh`, `malzeit.cmd` | Start scripts; they pass their arguments to the server |
| `server/` | The Python server (standard library only) and its tests |
| `web/` | The browser app: `src/engine/` is the canvas engine in plain TypeScript, `src/ui/` the Svelte components around it |
| `docs/vision.md` | The product: the problem, the users, the first version, open questions |
| `docs/ADR.md`, `docs/adr/` | Decision records: why things are the way they are |
| `openspec/` | Specifications of what malzeit does, and the changes on the way ([OpenSpec](https://github.com/Fission-AI/OpenSpec)) |
| `dev/` | Scripts for development: `new_adr.py`, `check_adr.py` |
| `apm.yml`, `apmw` | The agent skills this project uses, installed with `./apmw install` |

## License

MIT, see `LICENSE`.
