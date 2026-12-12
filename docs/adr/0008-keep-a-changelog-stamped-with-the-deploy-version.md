# Keep a changelog stamped with the deploy version

- Status: Accepted
- Date: 2026-12-12
- Deciders: owner

## Context

What changed on the dashboards, and what the owner must do in HA (create a dashboard, add a helper, hard-refresh), was only in commit
messages. There is no release pipeline: deploys run by hand, and each one is named by its backup id (`YYYYMMDDHHMMSS`, ADR-0005),
which is also what `rollback.sh` takes. `signal-feed` names each pull request's section by a word that its pipeline later versions.

## Decision

`CHANGELOG.md` gets entries under `## [Unreleased]` in the same commit as the change, with the categories and templates of the
`write-changelog` skill. After a successful deploy, `scripts/deploy.ts` renames `[Unreleased]` to `[<deploy version>] - <date>`, and
the owner commits it. `scripts/changelog.ts validate` checks the rules; `changelog-guard.sh` runs it on commit.

## Options considered

- **A word per change, as in signal-feed**: avoids collisions between parallel pull requests, but nothing here turns words into versions.
- **`Unreleased` stamped with the deploy version**: one owner, one deploy at a time; a section maps to a backup for rollback. Chosen.

## Consequences

Entries describe what the owner sees on the dashboards and what to do, never how the code changed. Internal changes need none and say
so with a `No-changelog:` trailer. A deploy from a branch stamps the branch's changelog; merge it so `main` holds the record.

## Updates

2026-12-12: accepted by the owner.
