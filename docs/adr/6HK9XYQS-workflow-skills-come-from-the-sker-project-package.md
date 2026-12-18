# ADR-6HK9XYQS: Workflow skills come from the sker-project package, pinned in apm.yml

**Context.** The owner runs several projects the same way: every change goes through a pull
request that the owner reviews, and decisions are kept as records (ADR-6HK9XVY0). The skills for
this are `sker-pr` and `sker-adr` in the `sker-project` package, which is installed per
project with APM.

**Decision.** `apm.yml` pins `sker-project` at `v1.2.0`. `./apmw install` puts its skills into
`.claude/skills/`, which git ignores. The `apmw` wrapper pins the APM version in
`apm/wrapper/apmw.properties` and downloads it on first use, so no global APM install is
needed.

**Consequences.** Every checkout and every worktree runs `./apmw install` once, and again when
the version in `apm.yml` changes. A newer version of the package is taken on purpose, by
changing the pin.
