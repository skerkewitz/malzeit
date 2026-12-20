#!/bin/sh
# SessionStart hook of .claude/settings.json: warns when the checkout the session starts in
# is not set up. A worktree made by hand has neither the skills of ./apmw install nor
# web/node_modules, and without the warning the first sign is a skill or a command that is
# not found. Claude Code shows systemMessage to the user and gives additionalContext to the
# model. Prints nothing when both are there.
#
# Claude Code runs it only for a session started at the root of a checkout, where it finds
# .claude/settings.json: tried on 2026-12-20 with Claude Code 2.1.347, it warned in a fresh
# worktree and did not run in a session started in web/. It checks the checkout the session
# started in, not a worktree the session moves to later.
root="${CLAUDE_PROJECT_DIR:-$PWD}"
missing=""
[ -f "$root/.claude/skills/sker-pr/SKILL.md" ] ||
    missing="$missing .claude/skills/sker-pr/SKILL.md is missing: run ./apmw install."
[ -d "$root/web/node_modules" ] ||
    missing="$missing web/node_modules is missing: run npm ci in web/."
[ -n "$missing" ] || exit 0
# The texts above hold no quote and no backslash, so they are JSON strings as they are.
text="malzeit: this checkout is not set up.$missing"
printf '{"systemMessage": "%s", "hookSpecificOutput": {"hookEventName": "SessionStart", "additionalContext": "%s"}}\n' "$text" "$text"
