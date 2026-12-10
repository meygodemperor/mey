---
name: mey-agent-drawer
description: Use when creating scratch files, generator scripts, verification dumps, screenshots, or intermediate renders in /mey. Encodes where agent working files live and what never gets committed.
---

# Mey Agent Drawer

`/mey/abyss/opencode` is the permanent stand-in for `/tmp/opencode`. Survives reboots and `/tmp` cleanups.

## Rules

- Ephemeral scratch may use the session-approved `/tmp/opencode`. Reusable scripts/artifacts go under `/mey/abyss/opencode/` — never commit drawer contents to a project repo
- Generator scripts, intermediate renders, verification dumps, anything reusable across sessions goes in drawer
- Finished artifacts belonging to a project — e.g. finished PDFs, SVGs — live with that project under `/mey/abyss/`, only working files stay in drawer
- Never commit drawer contents to any project repo without being asked — it is a working drawer, not a deliverable
- Examples in drawer: `dreams-import.mjs`, `revelations-import.mjs`, `probe_*.py`, `walk_*.py`, `verify_*.py`, `*-shots/`, manifest dumps
