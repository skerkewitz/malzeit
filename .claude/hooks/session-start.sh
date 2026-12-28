#!/bin/sh
# SessionStart hook of .claude/settings.json: warns when the checkout the session starts in
# is not set up. A worktree made by hand has neither the skills of ./apmw install nor
# web/node_modules, and without the warning the first sign is a skill or a command that is
# not found. A web/node_modules from before a package was added or updated fails as late, in
# the build. Claude Code shows systemMessage to the user and gives additionalContext to the
# model. Prints nothing when both are there and up to date.
#
# Claude Code runs it only for a session started at the root of a checkout, where it finds
# .claude/settings.json: tried on 2026-12-20 with Claude Code 2.1.347, it warned in a fresh
# worktree and did not run in a session started in web/. It checks the checkout the session
# started in, not a worktree the session moves to later.
root="${CLAUDE_PROJECT_DIR:-$PWD}"
missing=""
[ -f "$root/.claude/skills/sker-pr/SKILL.md" ] ||
    missing="$missing .claude/skills/sker-pr/SKILL.md is missing: run ./apmw install."
if [ ! -d "$root/web/node_modules" ]; then
    missing="$missing web/node_modules is missing: run npm ci in web/."
else
    # npm writes what it installed to node_modules/.package-lock.json. That file never equals
    # web/package-lock.json: it has no entry for the project itself (the path "") and none for
    # optional packages of other systems. So only a required package that is missing and another
    # version count. Exit code 3 says out of date. Any other failure (no Python under this name,
    # a file that is missing or broken) says nothing: the hook only warns of what it knows.
    for python in python3 python; do
        "$python" -I - "$root/web" 2>/dev/null <<'EOF'
import json
import sys


def packages(path):
    with open(sys.argv[1] + path, encoding="utf-8") as file:
        return json.load(file)["packages"]


installed = packages("/node_modules/.package-lock.json")
for path, wanted in packages("/package-lock.json").items():
    if path in installed:
        outdated = installed[path].get("version") != wanted.get("version")
    else:
        outdated = path != "" and not wanted.get("optional")
    if outdated:
        sys.exit(3)
EOF
        case $? in
            0) break ;;
            3)
                missing="$missing web/node_modules is out of date: run npm ci in web/."
                break
                ;;
        esac
    done
fi
[ -n "$missing" ] || exit 0
# The texts above hold no quote and no backslash, so they are JSON strings as they are.
text="malzeit: this checkout is not set up.$missing"
printf '{"systemMessage": "%s", "hookSpecificOutput": {"hookEventName": "SessionStart", "additionalContext": "%s"}}\n' "$text" "$text"
