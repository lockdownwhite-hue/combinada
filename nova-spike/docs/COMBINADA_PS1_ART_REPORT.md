# COMBINADA — PS1 Spatial Art Pass

## Outcome

This pass preserves the complete deterministic game, Clover economy and Charm Engine. It replaces the remaining prototype staging with a fixed-position football booth: Market Values and Reserve live to the left, fixture/predictions/ticket/highlights at center, and Parlay Lines/Charm rack/phone to the right. Camera moves use three authored anchors and become immediate cuts under reduced motion.

The presentation is now a coherent charcoal-and-pitch-green place rather than a brown cabinet, slot machine, or black canvas covered by transparent panels. Critical controls remain semantic DOM; Three.js remains read-only.

## Room, rendering and materials

- Added low-poly booth pipes, cable runs, beam, Reserve/ATM, Fusion Press, phone, boards and physical signal paths.
- Reworked the material kit around worn cool metal, dark concrete, cream paper, pitch green, stadium white, club color and controlled amber.
- The Three.js framebuffer is capped at **640×360**, nearest-scaled into the viewport with pixel-aware CSS, ordered dither, posterized 64×64 crests and modest camera quantization.
- One shadow light, no post-process passes, shared procedural geometry/materials and pooled particles keep the scene inexpensive.
- Side cameras move close to real board surfaces. The accessible board mirrors become opaque instrument faces only while focused; off-focus detail is visually hidden.
- The persistent TV/mini-match remains removed. The center terminal appears only for short highlight events.

## Center station and physical systems

The fixture plate now has large posterized crests, club names/colors and compact ratings. Result, Goals and Cards are chunky prediction modules around the thermal ticket and physical KICK OFF scanner. No lever, reel or spin language remains.

Market Values uses rolling values, token lamps and multiplier/modifier rows. Parlay Lines uses five physical rows, connection progress and impact lighting. Reserve has a cash slot, interest screen, coverage lamps and semantic deposit controls. The Charm Shop opens as one physical shelf; the phone is a separate ringing intercom; Fusion animates through a press and returns a fused rack object.

Charm silhouettes now include dedicated magnet, coin, whistle, glove, safety pin, stamp, boot, book, key, ticket, referee card, binoculars, line badge, copy slip, double printer and fused-object treatments. Triggered objects pulse and send a visible source-to-effect signal.

## Audio and game feel

No continuous ambience loop was introduced. The audio lifecycle reports zero continuous loops and zero stale oscillators after phase cleanup. The event map adds bounded transients for phone ring, Reserve deposit, Fusion and Matchday close alongside KICK OFF, goal/card, Charm, Bank and Perfect Parlay cues.

Meaningful peaks drive room response only when earned:

- Parlay Line completion connects board lamps and hits the cabinet.
- Goals/cards punch the short highlight feed and ticket.
- Charm triggers animate source, path, queue and affected value.
- Fusion operates the physical press.
- Perfect Parlay sequences outcome values, market multipliers, line/global multipliers and Cash.
- Matchday close exposes target, unused-Play Tickets and Reserve consequences.

Reduced motion removes camera interpolation, vibration and particle excess while retaining labels, stamps and exact values.

## Performance and QA

Representative Chromium/WebGL profile at 1600×900:

- **94 draw calls**
- **5,090 triangles**
- **7 textures**
- **640×360 internal buffer**
- **1 shadow-casting light**
- **0 post-process passes**

The tested scene is comfortably below the stated 200-call / 250k-triangle budgets. Viewport gates passed at 1280×720, 1600×900 and 1920×1080 without primary overflow. KICK OFF dispatch count now directly proves physical and semantic control equivalence without confusing a valid asynchronous payout for a duplicate command.

Verification:

- `npm run check`: 0 errors, 0 warnings.
- `npm run test`: 31 files, 185 tests passed.
- `npm run test:e2e:combinada`: 33 tests passed.
- `npm run build`: passed; Vite retains a pre-existing large Combinada chunk warning (749.54 kB / 203.01 kB gzip).

The compact evidence set is in `reports/combinada-ps1-final/`: run select, center, both boards, Reserve, Charm Shop, phone, highlight, Fusion, Perfect Parlay, Safe broken state and Matchday close.

## Main implementation files

- `renderer/CabinetScene.ts`, `cabinetModel.ts`, `materials.ts`, `charmObjects.ts`
- `renderer/boardTextures.ts`, `renderer/spatial.ts`, `renderer/spatial.test.ts`
- `audio/proceduralAudio.ts`, `audio/proceduralAudio.test.ts`
- `styles/combinada.css`, `CombinadaApp.svelte`
- `e2e/combinada-ps1-art.spec.ts`, updated production/Clover routes

## Remaining visual debt

1. Result/Goals/Cards and Run Select still rely on large DOM surfaces; they are readable and spatially integrated, but need more authored low-resolution decals and physical edge detail to fully disappear into the booth.
2. Peripheral room geometry is intentionally sparse and dark. Additional authored wall/floor texture variation and prop dressing would improve silhouette without changing layout.
3. Settlement and Shop overlays necessarily cover much of the room. A later production pass could move more of their presentation onto in-world plates while preserving the current semantic mirrors.
