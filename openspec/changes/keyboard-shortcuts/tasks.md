# Tasks

## 1. The table

- [x] 1.1 After pull request #447 is merged and this branch is on it: a unit test that presses every key with every combination of modifiers on today's listeners and records the commands; it passes before anything is moved
- [x] 1.2 `web/src/engine/keys.ts` with the table and `keyOf`; unit tests for macOS, Alt letters, a German layout, `?`, and that no key is twice at one place (scenario "No key twice", named in `ELSEWHERE` of `dev/check_scenarios.py`)
- [x] 1.3 A decision record: the fixed keys stand in one table, the hints of an action stay with the tools; `python3 dev/check_adr.py` passes

## 2. The listeners and labels read it

- [x] 2.1 `keyboard.ts`, `markdownKeys.ts`, `App.svelte` and `copiedStyle.ts`; the test of 1.1 and the browser tests pass unchanged
- [x] 2.2 `MindmapEditor.svelte` and `SourceField.svelte`; `mindmap.spec.ts` and the source editor's tests pass unchanged
- [x] 2.3 The labels in `ui/keys.ts`, `align.ts`, `Bar.svelte`, `Toolbar.svelte` and the mind map's hint bar; a search finds no key written in place in `web/src/ui/`, and tooltips and menus show what they showed

## 3. The overview

- [x] 3.1 `ShortcutsDialog.svelte`, `?` and Keyboard shortcuts in the menu; a browser test for each scenario of `keyboard-shortcuts` and for the changed one of `page-layout`
- [x] 3.2 Look at the dialog in a wide and in a small window, and with the signs of macOS
- [x] 3.3 README on `?`, `docs/glossary.md` with "keyboard shortcuts", `docs/ui-philosophy.md` on where a new key goes, `docs/missing-features.md`; read them against the finished dialog
- [x] 3.4 A rule in `openspec/config.yaml`: a proposal with a new key names it and checks it against the table; `openspec validate --all --strict` passes

## 4. Together

- [ ] 4.1 `python3 dev/verify.py` passes

## Workflow follow-up

- Archive the change in the same pull request.
