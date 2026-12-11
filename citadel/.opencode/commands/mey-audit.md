---
description: Audit changed files for kit contract violations
---

Audit changed files for MeyMatrix contract violations. Run: !`git -C /mey status --porcelain | sed 's/^...//' | grep -v '^citadel/\.deploy' | head -60` Paths come back repo-root-relative — strip any leading `citadel/` prefix before passing them to mey_validate (its file argument is citadel-relative). Then call mey_validate with no file for the whole-kit checks and mey_validate per changed tsx/css file. Report every issue with file and line, and fix mechanical ones (unknown tokens, legacy vars) when safe.
