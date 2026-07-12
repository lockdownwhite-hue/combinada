# COMBINADA — Football-First Visual Overhaul

## Verdict

The current complete game now presents one football fixture with three physical predictions instead of three slot reels. The deterministic run, economy, Shops, Charms, Bank/Hold and seed behavior were not changed. The strongest improvement is the reveal phase: a focused pitch broadcast now explains which prediction is in play while the printed ticket remains visible.

## Art direction

- Rebased the cabinet from brown/sepia casino hardware to charcoal, deep navy, pitch green and stadium white.
- Active club crests remain recognizable and their fixture colors drive cabinet light bars and pitch markers.
- Electric lime is reserved for live/selected/positive state, red for misses and Hold danger, amber for Cash/Tickets, and purple for Cursed items.
- PS1 influence comes from low-poly geometry, flat shading, a 78% internal render scale, nearest-filtered procedural textures, ordered CSS dithering, non-antialiased WebGL and restrained stepped movement—not from scanlines alone.
- No new generated or external assets were added. Premier crest assets were reused; all cabinet, pitch, Charm and material work is procedural/local.

## Commitment ritual

The red-ball slot lever and player-facing `PULL LEVER` language were removed. A ticket scanner/printer, illuminated low-poly KICK OFF cap and semantic `KICK OFF` button now call the same existing `lockPull()` command. The physical and DOM routes are credit/debit equivalent and command-latched against double activation. The keyboard shortcut is `Alt+K`.

## Cabinet and phase composition

- Rebuilt the Three.js object as a football broadcast desk with stadium stand, floodlights, pitch screen, team-color player markers, fixture crest plates, three flat prediction modules, ticket scanner, rack rail, Shop drawer and separate intercom.
- Result, Goals and Cards use large labels, six square token lamps, visible Cash values and explicit longshot Ticket rewards.
- During reveal, selection keys recede and a dominant semantic pitch shows the active prediction, fixture, selected outcome and HIT / MISS / IN PLAY / WAITING state.
- Bank/Hold now uses a cool broadcast frame: Bank is warm gold and Hold is danger red. The underlying decision math is unchanged.
- The Charm Shop is a physical three-object shelf with one focused inspect area rather than three description cards. Bookie Call remains a separate phone phase.

## Charm objects

Starter and common advanced Charms use distinct low-poly or billboard silhouettes: magnet, coin, ball, stamp, boot, whistle, pin, glove, key, open book, ticket/card, hook and rack rail. Rarity changes material accents; purple is only used for Cursed objects. Equipped objects remain pointer- and keyboard-inspectable.

## Typography and readability

Critical HUD numbers, fixture names, prediction headers, outcome labels, KICK OFF, Bank/Hold values and Shop inspection copy were enlarged. Persistent secondary copy was reduced or pushed into focused inspection. The supported desktop sizes have no page overflow.

## Performance

Production audit, sampled at 1280×720, 1600×900 and 1920×1080:

- 83 draw calls;
- 4,916 triangles;
- 80 geometries, 7 textures, 20 materials, 85 meshes;
- DPR 1, one shadow light, zero post-process passes;
- approximately 58 reported FPS in headless Chromium;
- zero horizontal or vertical overflow and zero console errors.

This improves the previous representative cabinet sample of 188 calls and 31,116 triangles while adding the football stage and procedural Charm props.

## Visual QA

Reviewed screenshots are in `reports/combinada-football-overhaul/`:

- `run-select.png`
- `selection.png`
- `kickoff.png`
- `live.png`
- `charm-shop.png`
- `bookie-call.png`
- `run-result.png`

The live screenshot now reads most clearly as a football videogame. Selection is substantially clearer and no longer resembles a reel cabinet, though it still carries more DOM surface than the ideal final presentation.

## Verification

- `npm run check`: 0 errors, 0 warnings.
- `npm test`: 154 tests passed across 23 files.
- `npm run test:e2e:combinada`: 20 Playwright tests passed, including physical/semantic KICK OFF equivalence, double-debit protection, keyboard flow, reduced motion and three desktop viewports.
- Visual self-play: 1 complete screenshot route passed with no console errors.
- `npm run build`: passed. Vite reports the existing 678.87 kB Combinada JS chunk size warning.
- `npm run audit:combinada-render`: passed all budgets at all three viewports.

## Remaining visual debt

1. The selection phase is still DOM-heavy; a future art pass could merge the prediction modules more deeply into the 3D desk without moving critical text into WebGL.
2. Procedural Charm props are readable silhouettes, not final authored models with bespoke textures and animation rigs.
3. The run-select overlay is clearer and cooler, but remains less diegetic than the live football broadcast and could use a stronger stadium/cabinet entrance sequence.
