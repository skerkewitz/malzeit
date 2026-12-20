# Tasks

## 1. Specs

- [x] 1.1 Check each REMOVED requirement and each removed scenario against the requirement that takes it over (page-layout's "Keys go into a focused text field" and "Controls do not draw", shape-text's "Several lines in a shape", rooms' "A room that is gone"), and confirm that nothing it said is lost
- [x] 1.2 Check that no MODIFIED requirement says more or less than before, apart from where a control sits, and that no placement is left outside `page-layout`, `inspector` and `quick-bar` in the specs named in the proposal (grep for "top left", "bottom left", "top centre", "header", "section")
- [x] 1.3 Add a rule for specs to `openspec/config.yaml`: placements only in `page-layout`, `inspector` and `quick-bar`, and the key rule for text fields only in `page-layout`; verify with `openspec instructions specs --change spec-cleanup --json` that the rule is listed

## 2. Browser tests

- [x] 2.1 Rename the titles in `web/e2e/` that name a scenario which moved or went away ("Toolbar on load: at the top centre" in `tools.spec.ts`, whose placement moved to page-layout's "On load") and the comment in `board-details.spec.ts` that names "Keys in the name field"; verify with a grep that every title prefix before ":" still names a scenario in `openspec/specs/` after the sync

## 3. Integration

- [x] 3.1 Run `python3 dev/verify.py` and verify that every step passes

## Workflow follow-up

- Archive the change with `openspec archive spec-cleanup` in the same pull request, then run `openspec validate --all --strict` on the archived result.
