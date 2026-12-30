# Cases of how large texts are

`cases.json` says for small boards how large malzeit takes each text to be, and where connectors and their texts run
(ADR-6J145SFH). The app and the coding agent's tool share no code, so both run every case:

- `web/tests/text-cases.test.ts` against the app's engine,
- `agent/tests/test_measure.py` against `agent/malzeit-room/measure.py`, `marks.py` and `drawn.py`.

Both measure characters with the tool's table, `agent/malzeit-room/widths.json`, and not with the fonts. How near
that comes to a browser is tested by `web/e2e/agent-measures.spec.ts`.

Each case has `objects` and `expected`, by the id of the object: `w` and `h` of a text; `size` and `h` of the text in a shape or a
note, and for a shape with a `textAlign` `starts`, how far from its left side each line with words begins; `way`, the points of a connector, and `labels`, the boxes of its texts as x, y, w, h.

After a change of the layout, or of the table, write the expected values again from the app, look at what changed, and
bring the tool in step:

```bash
cd web && MALZEIT_WRITE_CASES=1 npx vitest run tests/text-cases.test.ts
```
