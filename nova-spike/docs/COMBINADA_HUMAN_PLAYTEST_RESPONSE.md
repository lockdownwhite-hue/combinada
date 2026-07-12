# COMBINADA — Human Playtest Response

Status: **ACTIVE NARROW OVERRIDE**  
Scope: Charm readability, starter discovery, risk rewards, Safe Run communication, Charm Shop/Bookie Call separation, and related visual/audio corrections.

The current COMBINADA core game and architecture remain intact: one fixture, Result/Goals/Cards reels, immutable seeded truth, six Matchdays, three base Plays, Bank/Hold, Cash, Tickets, Shops, rack expansion, Random Run, Safe Run, Three.js cabinet, Svelte semantic UI, and exact ledgers.

## Charm discovery

The 21-Charm catalog is split into:

- **Starter pool (10):** Home Crowd, Draw Magnet, Open Game, Loose Ref, Away Streak, Safety Pin, Lucky Coin, Refund Stamp, Extra Time, and Double Down.
- **Advanced pool (11):** Double Vision, Split Ticket, Keeper's Glove, Golden Whistle, Road Trip, Spare Key, Streak Book, Echo, Freeze Tag, Lucky Drawer, and Twin Hook.

Matchdays 1–2 teach through Starter offers. Later Shops mix Starter and Advanced offers using the deterministic Shop stream. Rare pity may surface an Advanced Rare earlier. This affects discovery only; Random Run still provides no build guarantee.

Every equipped Charm is an interactive object. Inspection exposes name, rarity, pool, exact current rule, live counter/state, next trigger, latest trigger, base rule, upgrade rule, and affected reel/system.

## Visible trigger contract

A gameplay-relevant Charm change must be visible through the same Play queue:

1. the Charm source is named;
2. the affected bag, ticket, payout, Shop, or run state is identified;
3. the exact token/value change is stated as before → after when numeric;
4. the affected UI carries the change annotation;
5. settlement retains the trigger in its ordered breakdown.

Pre-lock token changes are no longer throwaway annotations. They enter the public trigger queue. No Charm effect may exist only as a ledger reason.

## Risk reward

**Longshot Hit Bonus:** the first selected one-token outcome that hits in a Play immediately awards +1 Ticket. It survives a later Perfect Parlay miss and is capped at one bonus per Play. The possible Ticket is shown before lock, on the ticket, at reveal, in the trigger queue, and in the Ticket ledger.

The resulting decision language is direct:

- more tokens improve Cash survival;
- a one-token hit accelerates Charm purchases and rack growth.

Selection also previews Perfect Parlay Cash and whether that total covers the current Matchday target. The UI does not call any choice best, safe, or bad.

## Safe Run communication

The four existing scripted blueprints remain. A persistent build strip displays:

- build target;
- current step and next purchase;
- why it connects to the existing rack;
- expected Matchday 4 breakpoint;
- state: STARTING, ASSEMBLING, SYNERGY ONLINE, or BROKEN.

SYNERGY ONLINE appears after the first functional pair is equipped. BROKEN requires the late Safe breakpoint. Pre-lock changes and payout chains remain visible before the large Safe multiplier, so the total reads as an assembled build rather than a surprise.

## Charm Shop and Bookie Call

The Charm Shop contains only three Charm offers, inspection, purchase/upgrade/replacement, rack expansion when rolled, one Charm reroll, and Close Shop.

Cash services are not Charm cards and never appear in that grid. After closing the Shop, one optional **Bookie Call** may present the already deterministic service offer through a physical phone/intercom. The player sees its exact effect, cost, and Cash after purchase, then accepts or declines. Rack expansion remains Shop hardware paid in Tickets.

This override does not authorize new modes, currencies, reel types, Matchdays, or architecture changes.
