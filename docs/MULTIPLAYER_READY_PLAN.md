# Multiplayer Ready Plan

## Boundary

This audit does not add networking, lobbies, accounts, matchmaking, chat,
leaderboards, or backend authority.

The goal is smaller and important: Combinada should be able to describe a run
as seed + content version + explicit player actions. A future lobby should be
able to replay that log and arrive at the same matchday, boleto, cábala timing,
resolution, and closure result.

## Current Readiness

Ready now:

- Core run state is plain JSON data.
- Matchday generation is deterministic from seed and fecha.
- Match resolution is deterministic from `matchday.resolutionSeed`.
- Ticket resolution is deterministic from closed ticket, match results, and
  equipped cábalas.
- Player decisions now have a serializable action log on `RunState.actionLog`.
- Each action event has `sequence`, `playerId`, `at`, and a typed action payload.
- The UI has a `localPlayerId` instead of hardcoding an invisible single-player
  actor.

Still intentionally local:

- Zustand owns UI selection, shop view state, owned cábalas, and equipped
  cábalas.
- There is no network transport.
- There is no server-side validation.
- There is no content-version pin in saves yet.
- There is no complete replay reducer that consumes action logs end to end.

## Action Log Contract

Action events live in core as JSON-safe records:

- `start_run`
- `set_stake`
- `toggle_market`
- `close_ticket`
- `resolve_ticket`
- `pay_closure`
- `buy_cabala`
- `equip_cabala`
- `unequip_cabala`
- `reroll_shop`
- `room_interact`

Future replay should treat the action log as intent, not as blindly trusted
truth. For example, `buy_cabala` can include the displayed price, but a replay
or server should recompute the price from prior actions and reject mismatch.

## Replay Shape

Minimal future replay input:

```ts
{
  version: 1,
  seed: "abc",
  contentVersion: "mvp-local-content",
  actionLog: PlayerActionEvent[]
}
```

Replay steps:

1. Create run from seed, content version, starting guita, max fechas.
2. Apply action events in sequence order.
3. Rebuild tickets from market IDs and stakes.
4. Resolve matchdays from deterministic seeds.
5. Apply cábala effects from equipped cábala IDs at that action point.
6. Compare derived events against stored debug summaries, if present.

The future replay reducer should live in pure TypeScript under
`src/game/core` or `src/game/sim`, not in React.

## Co-Op Shared Ticket Mode

Pitch: two or more players are trapped in the same room and build one shared
boleto. Everyone sees the same terminal, shop, phone calls, and closure.

Needed later:

- A lobby-owned action log with multiple `playerId`s.
- Turn or lock rules for editing the ticket slip.
- A consensus rule for closing the boleto: captain closes, majority vote, or
  first player to hit cierre owns the shame.
- Shared cábala inventory with clear ownership labels.
- Conflict handling for simultaneous `toggle_market` and `set_stake` actions.

Core fit:

- `close_ticket` already captures market IDs and stake.
- Cábala equip/buy actions are explicit.
- Match resolution does not care who clicked, only what final action log says.

Backend later:

- WebSocket room channel.
- Server sequence numbers.
- Server-side action validation.
- Reconnect with latest action log snapshot.

## Versus Same-Seed Cubicle Mode

Pitch: players sit in separate cubicles. Same seed, same fechas, same shop offer
logic, different choices. The winner is whoever survives further or leaves with
more guita.

Needed later:

- A shared challenge envelope: seed, content version, rule preset.
- One independent action log per player.
- Deterministic replay for each player.
- Comparison summary: closure reached, final guita, ticket count, cábala use,
  bust reason.

Core fit:

- This is the easiest future mode because no shared mutable state is required.
- Runs can be simulated locally and compared after the fact.
- Current balance simulator already exercises same-seed-style comparisons.

Backend later:

- Challenge creation endpoint.
- Result upload endpoint.
- Anti-tamper replay validation.
- Optional leaderboard or friend comparison page.

## Sabotage/Mufa Mode

Pitch: players can spend limited mufa tokens to bend another player's room:
bad phone call, cursed cábala offer, fake comfort, extra pressure, or a noisy
CRT omen.

Needed later:

- New action category for external interventions.
- Strict timing windows: before cierre, before shop, before resolution, etc.
- Validation that sabotage does not use real teams, real money, or hidden
  unfairness.
- UI that explains who caused the mufa and what rule changed.

Core fit:

- Cábala hooks already bend rules through data-driven effects.
- Sabotage should probably become a separate `external_effect` action rather
  than mutating existing cábala definitions.
- Replay must include both player actions and incoming mufa actions in one
  ordered log.

Backend later:

- WebSocket delivery for live sabotage.
- Rate limits and cooldowns.
- Server authority for token spend.
- Moderation and abuse controls if messages become player-authored.

## Spectator/Streamer Mode

Pitch: one player runs the room while spectators vote on omens, cábalas, or
phone-call pressure. Streamers get a readable overlay and deterministic run
share.

Needed later:

- Read-only spectators that receive state snapshots.
- Optional vote actions collected outside the core run until committed.
- Overlay-safe summaries: current cierre, ticket legs, active cábalas, feed.
- A delayed mode so spectators cannot spoil deterministic resolution.

Core fit:

- Action log can power a live feed or post-run replay.
- `room_interact` actions are already explicit enough for spectator traces.
- The current Debug panel shape is close to what a streamer overlay export
  would need, but should be separated from dev-only data later.

Backend later:

- WebSocket fan-out.
- Vote aggregation service.
- Stream-safe overlay endpoint.
- Permission model for host, moderators, and spectators.

## Backend And WebSocket Needs Later

When networking is actually implemented, the backend should own:

- Lobby creation and join codes.
- Player identity inside a lobby.
- Monotonic action sequence assignment.
- Validation of legal action timing.
- Content version pinning.
- Replay validation.
- Snapshot compaction for reconnect.
- Optional persistence of completed run summaries.

The client should own:

- Rendering the room.
- Local optimistic UI, where safe.
- Submitting actions.
- Replaying accepted action logs.
- Showing mismatch errors clearly.

The backend should not need:

- Three.js room state.
- React component state.
- Browser-only objects.
- Real sports data APIs.

## Minimal Refactors Completed

- Added `src/game/core/actions.ts` with typed, serializable player action
  events.
- Added `RunState.actionLog`.
- Core transitions now log `start_run`, `close_ticket`, `resolve_ticket`, and
  `pay_closure`.
- UI/store actions now log stake changes, market toggles, shop actions, cábala
  equip changes, and room interactions.
- Debug now exposes `localPlayerId` and `actionLog`.
- Tests assert JSON serializability and deterministic replay shape.

## Risks To Watch

- Shop ownership and equipped cábalas still live in Zustand. A complete replay
  reducer should move or mirror that state into a pure replay model.
- Content versioning is not implemented. Same seed across changed content may
  not mean the same run.
- Action logs can grow noisy because UI actions like stake edits are logged.
  Future lobbies may want compaction or intent debouncing.
- Current derived fields like displayed shop price should be validated during
  replay, not trusted.

## Next Technical Step

Build a pure `replayActionLog` reducer that consumes `ReplayEnvelope` and
returns a reconstructed run snapshot plus validation warnings. Keep it offline
and local first. Only after that should WebSockets enter the room.
