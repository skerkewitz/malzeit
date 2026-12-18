# ADR-6HKAXG55: Feature branches are squash-merged into main until the first release, then into develop

**Context.** `sker-pr` merges a pull request with a merge commit, so every commit of a branch
stays in the history. The owner prefers one commit per pull request on the integration branch,
and merged the first pull request that way. For releases the owner wants a merge commit from
`develop` into `main`. There is no release yet, and until there is one, a `develop` branch
would only repeat `main`.

**Decision.**

- Until the first release, feature branches go into `main` by squash merge.
- For the first release, `develop` is created from `main`. From then on, feature branches go
  into `develop` by squash merge, and a release goes from `develop` into `main` as a merge
  commit and is tagged `v<version>` on `main`.
- This replaces the merge commit that `sker-pr` uses by default for feature branches; the
  project's "Pull requests" section in `CLAUDE.md` says so.

**Consequences.** The integration branch has one commit per pull request; the single commits
of a branch remain only in its pull request on GitHub. After a squash merge, git does not see
the branch as merged, so `git branch -d` refuses it: the cleanup checks on GitHub that the
pull request is merged and then deletes the branch with `git branch -D`. Once `develop`
exists, the "Pull requests" section changes with it.
