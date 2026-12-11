# Chat components — which one, and how they compose

Two pairs look alike at a glance. This is the map (round 11
consolidation note):

| Need | Use | Why |
|---|---|---|
| A full agent chat input (autogrow, @// menus, chips, send/stop) | `MeyChatComposer` | Owns keyboard/menu/state behavior |
| A bare input plate inside a custom shell | `MeyComposer` | Slots only (leading/field/trailing); no behavior |
| One tool invocation row (name, brief, input/output) | `MeyToolCall` | Polymorphic transcript row |
| A compact summary row (title + status + brief) | `MeyToolCallCard` | Bug-ticket / dense-list shape |
| An aggregated "Used N tools" run | `MeyToolRun` | Derives the summary from its tools; composes MeyToolCall rows |

Composition: `MeyChatComposer` is the behavior layer; `MeyComposer`
is the plate it supersedes for chat use (keep MeyComposer for custom
shells that need the plate without behavior). `MeyToolRun` composes
`MeyToolCall`; `MeyToolCallCard` remains for summary-first surfaces
(it predates MeyToolCall and is not deprecated, just narrower).

## Transcript aggregation rules (apps buffer, kit renders)

Buffer tool parts across consecutive assistant messages when the
turn carries no visible text yet. Reasoning does not break a run;
visible assistant text flushes before it renders; user and
synthetic/system messages flush; invisible switch/idle messages
neither render nor flush. Render one `MeyToolRun` per flushed run —
counts and display names derive from the parts (`toolDisplayName`
registry: bash → Shell, execute → Execute, unknown → capitalized).

## Ownership notes (round 11 lessons)

- File reading for attachments is app-side; surface size rejections
  to the user (MeyPrompt's SessionComposer pattern) — never add
  data-less chips the server cannot read.
- Chat base CSS (`chat.css`) is the avatar-comic voice; packs that
  want a different chat family voice `.mey-permission-card`,
  `.mey-chat-composer`, bubbles explicitly. `mey_pack_check` warns
  when chat is voiced without permission/composer coverage.
- Model picker labels split provider/name so small screens can hide
  the provider (`mey-model-picker__provider` hides ≤760px in kit CSS).
