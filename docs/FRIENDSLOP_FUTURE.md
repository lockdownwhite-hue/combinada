# Friendslop Future

## Purpose

This document keeps future social and multiplayer-adjacent ideas visible without letting them invade the MVP.

Combinada should be architected so future shared seeds, friend challenges, async ghosts, or community cábalas are possible. It should not implement multiplayer yet.

## MVP Boundary

Do not build in the MVP:

- Realtime multiplayer.
- Lobbies.
- Matchmaking.
- Accounts.
- Chat.
- Server authority.
- Friend lists.
- Leaderboards that require backend services.

Allowed in MVP architecture:

- Serializable run state.
- Stable seed format.
- Run event logs.
- Content IDs.
- Replayable decisions.
- Exportable local summaries.

## Future Concepts

### Shared Seed Challenges

A player sends a seed and challenge label to a friend. Both players face the same generated fechas, shop offers, and room events, but make their own decisions.

Architecture needed later:

- Stable seed/version format.
- Content version pinning.
- Deterministic simulator.
- Run summary export.

### Async Ghost Runs

The room can show traces of another player's past decisions: a printed boleto, a phone message, a terminal warning.

Architecture needed later:

- Event log format.
- Privacy-safe summary data.
- Presentation layer separate from simulation.

### Friend Cábalas

A future mode could let a friend send one cursed blessing into a run.

Architecture needed later:

- External cábala payload validation.
- Clear effect timing.
- Anti-spam limits.
- No real-money hooks.

### Community Fecha Packs

Players or designers create fictional teams and matchday packs.

Architecture needed later:

- Data validation.
- Fictional-content rules.
- Content IDs.
- Versioned packs.

## Architecture Notes

To stay future-ready:

- Store decisions as events: start run, select leg, close boleto, buy cábala, use cábala, advance fecha.
- Keep display text separate from saved decision IDs.
- Avoid browser-only objects in run state.
- Make seeds and content versions visible in debug.
- Keep core systems deterministic and testable.

## Acceptance For Milestone 8

- No multiplayer implementation exists.
- Run state and event logs are serializable.
- The docs explain how shared seeds could work later.
- Future social ideas do not block MVP browser playability.
