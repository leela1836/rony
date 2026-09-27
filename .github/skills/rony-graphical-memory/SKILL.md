---
name: rony-graphical-memory
description: Read and maintain Rony's source-linked graphical project memory when onboarding, resuming work, tracing behavior, or changing its architecture. Distinguishes the active desktop assistant from retained Iron Man code and records verification gaps.
---

# Rony graphical memory

Read [project-map.md](references/project-map.md) before substantial Rony work. It contains Mermaid diagrams readable both as text and in a Markdown preview that supports Mermaid, source links, current behavior, and unresolved integration gaps. No graph service or runtime dependency is required.

## Resume work

1. Read the snapshot and diagram relevant to the task; follow its source links.
2. Verify relevant imports, callers, native registration, and capabilities in the working tree. Source wins over memory. A file's existence does not prove it runs.
3. If Git exists, inspect status and relevant diffs without disturbing user changes. Otherwise report the snapshot limitation; do not invent a change history.
4. Treat listed gaps as context, not authorization to fix everything. Continue the user's actual task.

## Maintain the memory

Update the same project map when changing an entry point, dependency connection, external service, persistence contract, native permission, or material behavior. Keep node IDs stable when possible; describe each edge with the actual import, call, or data movement. Use solid arrows for active code paths and dotted arrows for disconnected or missing connections, with a text explanation.

For each material fact, keep a relative source link and distinguish source inspection, executed checks, and unverified runtime behavior. Record the review date and the precise outcome of relevant validation. Replace stale facts instead of appending contradictory history. Do not claim a full review when only one subsystem was checked; record the scope.

Preserve useful unresolved findings until source or runtime evidence resolves them. Record only known user decisions; label proposals as proposals. Keep sensitive runtime data out of memory. Re-read the map before saving if another agent may have edited it, and preserve unrelated updates.

For discovery, keep the root `AGENTS.md` link valid. This is repository documentation for coding agents, separate from the application's localStorage chat history.
