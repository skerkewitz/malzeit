# malzeit

An endless-canvas whiteboard that runs in the browser, for sketching during calls at work.
Draw lines, shapes, arrows and text, add sticky notes and Mermaid diagrams, and let a
colleague take over the board while you watch. It runs on your own machine with nothing but
Python 3 and contacts no service outside.

**State:** planning. There is no code yet. `docs/vision.md` describes what malzeit is for and
what the first version contains.

## Layout

| Path | Holds |
|---|---|
| `docs/vision.md` | The product: the problem, the users, the first version, open questions |
| `docs/ADR.md`, `docs/adr/` | Decision records: why things are the way they are |
| `openspec/` | Specifications of what malzeit does, and the changes on the way ([OpenSpec](https://github.com/Fission-AI/OpenSpec)) |
| `dev/` | Scripts for development: `new_adr.py`, `check_adr.py` |
| `apm.yml`, `apmw` | The agent skills this project uses, installed with `./apmw install` |

## Checks

```bash
python3 dev/check_adr.py
OPENSPEC_TELEMETRY=0 npx -y @fission-ai/openspec@2.4.1 validate --all --strict
```

## License

MIT, see `LICENSE`.
