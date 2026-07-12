# COMBINADA Cabinet Production Report

## Visual verdict

The cabinet now reads as a deliberately authored football gambling game object rather than a Three.js placeholder behind web panels. The deterministic game and repeated action are unchanged. The strongest improvement is the unified mechanical ritual: ticket selection, physical lever pull, separated reel stops, Bank/Hold focus, Shop drawer, growing rack and oversized Safe Run payoff all share one material, motion and audio language.

## Cabinet geometry

`renderer/cabinetModel.ts` now builds a chamfered chassis with shoulders, crown, feet, recessed workface, instanced fasteners and a grounded lower rail. Authored assemblies include:

- recessed cartridge bay, latch and two crest plates;
- three merged-material reels with drum, axle, hubs, rims, three outcome faces, pawl stops and instanced six-token banks;
- lever base, collar, shaft, handle, visible return spring and a real pivot/hit target;
- thermal roll, mouth, cutter, tray and feeding ticket;
- CRT bezel/scanlines, physical Bank/Hold plungers and two decision shutters;
- Cash/Ticket drums, target plate and seed plate;
- Shop drawer, four wells and hanging procedural Charm objects;
- an animated brass rail and three-to-eight physical sockets.

Repeated reel geometry, token lamps, fasteners, scanlines and particles are merged or instanced. The renderer remains read-only and receives sanitized public state.

## Material and lighting system

`renderer/materials.ts` owns named shared roles: worn black metal, inset metal, steel, clean/dirty brass, aged cream plastic, thermal paper, rubber, CRT glass, green, red, purple, Cursed and signal materials. Three deterministic 128 px CanvasTextures provide wear, plastic variation and paper fibers; they are created once, reused and disposed explicitly.

The scene uses ACES tone mapping, sRGB output, one warm shadow-casting work light, cheap hemispheric fill and green CRT spill. DPR is capped at 1.75; test mode uses DPR 1. There are no post-processing passes. Premier crests retain the existing 128/256 px palette-reduced, saturation-controlled, sharpened treatment and nearest-filtered 3D display.

## Mechanical animation timings

- selection press: 90 ms; token/key ignition: 220 ms;
- ticket ink lines: 240 ms staggered; paper feed: 360 ms;
- initial reel reveal: 1.1 s at x1; reel cadence: 1.7 s; x2/x4 scale timing only;
- post-Hold suspense window: 2.0 s at x1 before Cards;
- lever stroke/return: approximately 600 ms with spring return and cabinet impulse;
- drawer rise: 320 ms; rack extension uses a 280 ms physical interpolation;
- Charm purchase travels from drawer to socket in approximately 360 ms;
- jackpot frame/chase: 640–720 ms; value drums roll for 430 ms;
- reduced motion removes large movement/vibration while retaining state, stamps and exact values.

Reel landing is deterministic. The 3D lever and semantic mirror dispatch the same command; a renderer-side latch prevents double pull. Skip and all presentation speeds preserve the ledger.

## Audio map

`audio/proceduralAudio.ts` now routes layered synthesis through a shared compressor. Cues cover selection, invalid input, printer, lever release/bottom, motor, three differentiated stops, hit, miss, crowd-like noise rise, Bank offer, Bank, Hold, jackpot, Charm inspect/socket/trigger/Cursed trigger, rack expansion, drawer, reroll, Tickets, target and defeat. Mechanical low-frequency layers lead; high UI ticks are quiet. Repeated cues have cooldowns, phase changes stop active voices, mute/low/high remain persistent, and missing WebAudio is a no-crash path.

## UI, stress presentation and screenshots

The DOM remains semantic but is visually integrated as clipped metal controls, reel bezels, a textured ticket, physical rail, hanging Shop bays and cabinet decision plates. Bank is green/gold; Hold is purple and exposes exact sacrifice/upside. Charm inspection now shows silhouette, rarity, one-sentence effect, upgrade, affected system and latest trigger.

Safe Run supports eight visible sockets, abbreviated HUD numbers with exact accessible values, exact full payout detail, two-column trigger queues, ten-plus triggers, a controlled jackpot chase and readable recovery.

Evidence is under `reports/combinada-production/`:

- `run-select.png`
- `reel-selection.png`
- `lever-pull.png`
- `bank-hold.png`
- `shop.png`
- `eight-slot-rack.png`
- `safe-run-jackpot.png`
- `random-run-result.png`

The actual-UI visual self-play completed both a scripted broken build and an honest Random result without console errors.

## Performance profile

Measured evidence was collected from the real browser renderer rather than inferred from source.

Production-style normal rendering was audited at 1280×720, 1600×900 and 1920×1080:

| Metric | Result | Budget |
|---|---:|---:|
| Draw calls | 188 | under 200 |
| Visible triangles | 31,116 | under 250,000 |
| Geometries | 92 | monitored |
| Textures | 7 | under 40 |
| Materials | 19 | shared roles |
| Meshes | 94 | monitored |
| Shadow lights | 1 | 1 |
| Post passes | 0 | maximum 2 |
| Headless sampled FPS | 58 | approximately 60 |

All three samples reported matching canvas/display sizes, zero primary overflow and zero console errors. Instanced particles cap at 48 in one draw call. No per-frame textures are created.

## Verification

- `npm run check`: 0 errors, 0 warnings.
- `npm run test`: 135/135 tests across 19 files.
- `npm run test:e2e:combinada`: 14/14 routes, including full Random/Safe, physical lever equivalence, reduced-motion Skip reconciliation, Shops, rack, replay, speeds and three desktop viewports.
- visual self-play: passed, eight required screenshots generated.
- `npm run build`: passed; COMBINADA chunk 661.97 kB minified / 176.37 kB gzip.
- `npm run audit:combinada-render`: passed all budgets and viewports.

## Visual scorecard

Scores use the cabinet as hero, decision states as hazards and Charms/payouts as rewards.

| Category | Before | After | Evidence |
|---|---:|---:|---|
| Art direction | 1.5 | 2.5 | unified industrial football cabinet forms and ritual |
| Hero/cabinet | 1.0 | 2.5 | authored silhouette and complete mechanical assemblies |
| Decision states | 1.5 | 2.0 | shutters, physical Bank/Hold and distinct fail/win states |
| Rewards/interactables | 1.0 | 2.0 | rarity Charms, travel/socket and jackpot states |
| Environment/composition | 1.5 | 2.0 | foreground ticket/lever, mid cabinet, grounded depth |
| Materials/textures | 1.0 | 2.5 | shared PBR roles and procedural wear/paper/plastic |
| Lighting/render | 1.5 | 2.0 | disciplined key/fill/CRT stack, one shadow light |
| VFX/motion | 1.0 | 2.5 | mechanical sequencing, pooled bursts, trigger/jackpot chase |
| UI/HUD | 1.5 | 2.5 | diegetic hierarchy, exact/compact numbers, stress fit |
| Performance evidence | 2.0 | 3.0 | three-view audit, budgets, browser routes and captures |

Average: **2.35/3**. Automatic failures remaining: none for this stylized production target.

Adversarial self-review: the cabinet still uses procedural geometry; decision plates remain rectangular; Charm objects lack bespoke sculpting; the setting is one cabinet rather than a broader world; close inspection exposes low-resolution texture repetition; lighting has no authored baked contact pass; particles are intentionally simple; the HUD still occupies substantial screen area; the Shop remains text-heavy; and FPS evidence is headless rather than a representative low-end GPU. These limitations cap all non-performance categories below showcase level.

## Skill and asset decisions

The director, AAA graphics, game UI, debug/profile, QA, 3D checklist, image workflow and audio workflow were loaded and applied serially. External generators were not called and credentials were not probed, per task instruction. Asset sourcing therefore remained: procedural Three.js for geometry/VFX, CanvasTexture for materials, supplied local crest PNGs for clubs and procedural WebAudio for sound. No runtime network dependency was added.

### Skill-loading ledger

- threejs-game-director: loaded; phase integration and completion gates applied.
- threejs-aaa-graphics-builder: loaded; geometry, material, lighting, VFX and visual scorecard applied.
- threejs-game-ui-designer: loaded; HUD hierarchy, text fit and semantic mirror applied.
- threejs-debug-profiler: loaded; draw-call root causes, instancing and production profile applied.
- threejs-qa-release: loaded; browser, screenshot, console, viewport and build gates applied.
- threejs-3d-generator / threejs-image-generator / threejs-audio-generator: loaded as modeling, image and audio checklists only.
- gameplay systems: not needed; repeated action and deterministic core were deliberately unchanged.

### Reference ledger

- AAA visual scorecard, implementation blueprint, model recipes, render recipes and technical art: loaded.
- Game UI patterns and responsive/text-fit checklists: loaded.
- Debug profile checklists and QA/release checklists: loaded.
- Mobile input: not needed; this pass targets the three specified desktop viewports.

### Phase ledger

- baseline and screenshot critique: done.
- hero/player equivalent (cabinet chassis): done.
- obstacles/enemies equivalent (Bank/Hold, Shop and failure decision states): done.
- rewards/interactables (Charms, rack and payout): done.
- world/environment (cabinet foreground/midground/background composition): done.
- materials/textures/decals and technical art: done.
- render budget and VFX readability: done.
- UI and accessibility: done.
- debug/profile and QA/release: done.

### External asset sourcing ledger

Chosen sources: cabinet/lever/reels/printer/rack/Shop are procedural Three.js; materials/textures/decals are deterministic CanvasTexture; club plates use supplied local PNGs; audio uses procedural WebAudio. World/sky/background is a fixed cabinet environment and required no external plate. Real external asset evidence or blocker: user requested no external generation calls and prohibited repeated credential probing.

Credential probe output (intentionally not executed):

```text
TRIPO_API_KEY=NOT_PROBED_USER_INSTRUCTION
GEMINI_API_KEY=NOT_PROBED_USER_INSTRUCTION
ELEVENLABS_API_KEY=NOT_PROBED_USER_INSTRUCTION
```

3D generator, image generator and audio generator made no API calls. Real audio asset evidence or blocker: user requested no external generation calls; final recorded layers are deferred and the implemented fallback is verified procedural audio.

### Technical art brief and visual QA

Hero surface: cabinet chassis, lever, reels and printer. Support surfaces: drawer, Charm objects, rack and plates. Render budget: under 200 calls, 250k triangles, 40 textures, one shadow light and two maximum post passes. VFX readability: bursts are event-driven, pooled and absent from critical text. Visual test harness: deterministic Safe/Random seeds plus eight actual-UI screenshots; dynamic effects are captured by state rather than pixel-baseline comparison. Page error and console collection reported zero errors. Canvas pixel evidence: all eight captures are nonblank active states and the renderer audit confirms nonzero drawing buffers matching each viewport. Mobile is outside this desktop pass.

## Remaining visual debt

1. Charm silhouettes and Shop objects need individually authored final models/icons to carry stronger collection desire.
2. Reel labels are still primarily semantic DOM overlays; a later texture-atlas pass could integrate more typography directly onto the rotating drums.
3. The procedural mix has good weight but cannot replace recorded mechanical/stadium layers for final audio depth.
4. The main route chunk remains above Vite's 500 kB advisory threshold and should eventually split Three.js/vendor code.
