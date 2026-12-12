# Changelog

What changed on the dashboards and what the owner must do about it. Newest first. Not a commit log: only changes someone using the
dashboards or deploying them would notice are listed.

Entries go under `## [Unreleased]` in the same commit as the change. A successful deploy renames that section to its deploy version,
`## [20261212154500] - 2026-12-12`, the same id as the backup `rollback.sh` restores (ADR-0008).
Categories, in order: Setup required, Contract changes, Added, Changed, Fixed, Removed, Dependencies. Templates and rules: the
`write-changelog` skill (`.claude/skills/write-changelog/SKILL.md`). History before 2026-12-12 is in the git log.
