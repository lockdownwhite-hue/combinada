# Art Direction

## Visual Promise

Combinada should feel like being trapped in a damp back-room where football folklore, bad debt, and broken electronics share the same outlet.

The first playable should be graybox-clear before it becomes stylish. Final art waits until the core loop works.

## Camera And Space

- Fixed first-person view.
- One oppressive room.
- The terminal is the main focal point.
- The ticket printer, phone, shop hatch, and door/wall pressure marker support the loop.
- No large exploration requirement for MVP.

The room should feel authored around decisions, not around walking.

## Room Identity

Key objects:

- Central terminal or machine.
- Ticket printer with physical output.
- Phone with too much presence.
- Shop hatch, drawer, or slot.
- Wall calendar/fecha board.
- Door, shutter, or impossible exit marker.
- CRT glow, cables, stains, old stickers, heat, dust.

Avoid:

- Copying CloverPit's room layout, props, item names, story, or UI.
- Making the room a generic casino.
- Real betting signage or brand-like marks.
- Real club colors arranged as obvious references.

## PS1 Visual Pass

The PS1 pass comes after the loop works.

Direction:

- Low-poly geometry.
- Chunky silhouettes.
- Limited texture resolution.
- Slight affine wobble or texture crawl if it does not hurt readability.
- Pixelated postprocess.
- Harsh baked-feeling light.
- CRT scan/flicker treatment for the terminal.
- Minimal animation with strong timing.

Acceptance:

- The room reads clearly with postprocess enabled.
- The terminal remains usable.
- The player can disable heavy effects in debug.

## UI Direction

React/DOM owns text-heavy interfaces:

- Terminal screens.
- Ticket builder.
- Shop.
- Debug panel.
- Run summary.

UI should feel like old terminal software infected by football superstition, not a modern sportsbook.

Use:

- Monospace or terminal-like typography where useful.
- Big readable action buttons.
- Printer-style ticket panels.
- CRT flicker and warning states.
- Flavor labels before raw numbers.

Avoid:

- Glossy betting app cards.
- Real odds board layouts copied from existing products.
- Too many raw percentages in the first layer.
- Purple/blue generic neon as the whole identity.

## Color And Lighting

Base mood:

- Sickly CRT green.
- Warm dirty bulb.
- Printer paper white.
- Warning red.
- Deep room shadow.
- Occasional football-broadcast color flashes.

Do not make the palette one-note. The room can be grimy, but tickets, alerts, shop items, and phone calls need distinct readable states.

## Juice Priorities

Add juice where it sells the loop:

- Ticket printer rattle.
- Paper tear.
- Terminal flicker when odds shift.
- Phone ring that cuts through the room.
- Late goal flash.
- VAR pause.
- Cierre countdown pressure.
- Shop hatch clank.

## Asset Policy

MVP can use primitives and placeholders.

Later assets should use:

- GLB or glTF for 3D models.
- Stable manifest keys.
- Clear separation between environment, UI, audio, and FX assets.
- Original models/textures only.

No final art push should begin before the graybox loop is playable.
