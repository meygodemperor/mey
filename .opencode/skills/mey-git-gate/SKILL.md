---
name: mey-git-gate
description: Use when staging, committing, squashing, or deploying git work in /mey. Also use before any push, history rewrite, tag, branch delete, or clean. Encodes Mey local-free shared-gated git.
---

# Mey Git Gate

Remote is `origin`, branch `master`. Agents never add/remove remotes or switch branches. One tree, always: agents never create worktrees or isolated copies — all work lands in the main tree, which the dev server reflects.

## Free — no ask needed

- Reading: `status`, `diff`, `log`, `show`, `blame`
- Local commits at task boundaries with scoped message: `feat(meyavatar): ...`, `fix(auth): ...`
- Batch related edits into one commit, never noise commits
- Skip commits for trivial mid-task tweaks — batch into next landing. If in doubt, don't commit.

## Gated — deploys only

- `git push` happens only inside deploy flow, never standalone. Even explicit "push now" means deploy.
- No `pull` / `fetch` during normal work. Work from local tree.
- History rewrites, `reset --hard`, `filter-repo`, `commit --amend` of published work, force-push, `tag`, `branch` deletion, `clean` are gated.

## Nudge, never silent write

- Substantial uncommitted WIP you didn't create: ask — "there's uncommitted work here (N files), commit separately or leave it?"
- Explicit ask mixing user WIP with agent work: ask how to split.

## Squash and sync

- Before gated push, agent-made unpushed commits may squash silently into scoped commits. Never squash user-authored or pushed work.
- Deploy is sync boundary: tree must be clean — commit, push, then `citadel/scripts/deploy.sh`.

## Never without explicit confirmation

History rewrites, `filter-repo`, `reset --hard`, `rebase -i`, force-push, `clean`, deleting branches/tags with work, touching `.git/` internals — describe blast radius first, wait for yes.
