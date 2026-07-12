# Combinada Direction V2

Status: **AUTHORITATIVE DESIGN DIRECTION**  
Product name: **COMBINADA**  
Club dataset: **PL_2026_07_11**

## 1. Executive direction

Combinada is a short football gambling roguelite played through a physical cabinet. Every Play loads one fixture and three six-token reels: Result, Goals, and Cards. The player can read the exact token bags, choose one outcome on each reel, print a three-part same-match ticket, and pull a real lever. The machine reveals the three parts quickly. Two early hits create the central dilemma: bank a useful win or risk it for a large Perfect Parlay.

Football ratings create flavor and honest distributions, but football knowledge is optional. The readable rule is physical: more tokens mean more likely; fewer tokens pay more. Charms visibly alter future token bags, reel rules, streaks, protection, shops, and rack capacity. They never rewrite a locked pull.

A Random Run is an honest, reproducible 18-pull run. A Safe Run is a clearly marked scripted laboratory for demonstrating a deliberately broken build. The visual north star is a fixed-camera 3D cabinet occupying most of the screen, with semantic DOM reserved for critical text, choices, settings, and accessibility.

## 2. Rejected V1 decisions

V2 discards the V1 repeated action rather than reskinning it:

- no five-fixture board as the main play surface;
- no cross-fixture three-leg sportsbook ticket;
- no mandatory Safe, Value, Longshot, Anchor, Nexus, or Bomb roles;
- no named Combo pattern layer;
- no three-slot ceiling with only one minor expansion;
- no Charm catalog dominated by percentage payout modifiers;
- no mechanically fair “Safe Run” with merely favorable shop support;
- no automatic commitment to PixiJS as the main renderer;
- no implementation plan that builds the whole headless campaign before proving one physical pull.

The useful V1 foundations remain determinism, public/private truth separation, semantic UI, exact ledgers, reduced motion, seeded shops, and the physical cabinet art direction.

## 3. Full repeated action

Each Play follows one compact ritual:

1. A single fixture cartridge enters the cabinet.
2. The machine exposes three token bags, each containing exactly six tokens.
3. The player chooses one Result, one Goals band, and one Cards band.
4. The thermal ticket prints all three choices, token counts, and values.
5. The player locks the ticket and pulls the lever.
6. Result and Goals resolve sequentially.
7. If both choices hit, the machine pauses at **BANK NOW** or **GO FOR THE PARLAY**.
8. If holding, Cards resolves and decides the Perfect Parlay.
9. Cash, Tickets, streaks, and Charm triggers settle in a short cascade.
10. The next fixture loads immediately.

The fixed reveal order is Result → Goals → Cards. This creates a stable learned rhythm and makes Cards the recognizable pressure reel. A normal pull takes 6–12 seconds at x1, excluding player decisions. x2 and x4 only alter presentation timing.

The cabinet shows no tutorial wall. Its first-use affordances teach the loop: six physical token sockets, values beside each outcome, one illuminated key per reel, a ticket with three blank lines, and a lever that unlocks only after all three lines are filled.

## 4. Full run structure

A run contains six Matchdays, three Plays per Matchday, and 18 total lever pulls. This is long enough for a build to form and short enough for a 10–15 minute target.

At the start of each Matchday, the cabinet shows its Cash target. Three fixtures then arrive one at a time. After the third Play, the target is collected as a real Cash ledger debit. Failure to pay ends the run. Clearing Matchdays 1–5 opens the Shop; clearing Matchday 6 resolves the run and scores remaining Cash, Perfect Parlays, and the highest achieved streak.

Recommended pace:

- fixture read and selection: 10–25 seconds;
- lever and reveal: 6–12 seconds plus Bank/Hold choice;
- settlement and reload: 2–4 seconds;
- Shop: 20–40 seconds;
- full run: approximately 12 minutes at x1, 8–10 at x2.

Players may select x1, x2, or x4 at any time outside the physical lever stroke. A quick replay uses the last mode with a new seed; exact replay uses the displayed seed.

## 5. Reel, token, and truth model

Every reel has three outcomes and exactly six visible tokens:

| Reel | Outcomes |
|---|---|
| Result | HOME / DRAW / AWAY |
| Goals | 0–1 / 2–3 / 4+ |
| Cards | 0–3 / 4–5 / 6+ |

All outcomes retain at least one token in the base generator. Ratings produce continuous weights; largest-remainder allocation converts those weights into six honest physical tokens. Automatic Charm changes then move, add, remove, or mark tokens according to explicit rules while preserving each reel's stated bag size unless the Charm visibly says otherwise.

### Rating influence

- **Result:** home Power plus the Home rating is compared with away Power. Attack-versus-Defense edges break close weights and prevent Power from being the only influence.
- **Goals:** home Attack versus away Defense and away Attack versus home Defense create the low, middle, and high scoring weights. The Home rating slightly raises home attacking pressure.
- **Cards:** both Discipline ratings create match card pressure. Higher Discipline means fewer expected cards. A large Discipline mismatch affects which club receives more cards, not the public total band alone.

### One immutable joint truth

The cartridge begins with a matchup and public base bags. Future-facing Charm hooks apply before the lock. When the player commits the ticket, the core freezes the final public bags, then draws a private truth plan from a dedicated truth RNG stream without reading the selections:

1. draw one Result token from its final bag;
2. draw one Goals token from its final bag;
3. construct a concrete score consistent with both bands and weighted by the two attack/defense matchups;
4. draw one Cards token from its final bag;
5. construct a concrete card total and club split from Discipline;
6. store the complete immutable truth and reveal plan.

This produces one coherent record: score determines HOME/DRAW/AWAY and total Goals, while the card record determines Cards. A player choice never changes the truth, and changing speed never consumes gameplay RNG. Shop, presentation, fixture, truth, service, and flavor streams are isolated. A pre-lock Charm may alter a future bag; no Charm, Bank choice, animation, or selection may rewrite truth after the lever unlocks.

## 6. Payout and Bank/Hold formula

The visible base value of an outcome is determined by its token count:

| Tokens out of 6 | Hit value |
|---:|---:|
| 4 | 2 Cash |
| 3 | 4 Cash |
| 2 | 8 Cash |
| 1 | 20 Cash |

If a temporary rule creates five tokens, its value is 1 Cash. Zero-token outcomes cannot be selected unless a Charm explicitly makes them Wild and states their value.

Every Play costs **4 Cash** when the lever locks. In ordinary resolution, each hit pays its displayed value, so an early miss does not erase later hits. If Result and Goals both hit, their ordinary payout is suspended and becomes **Bank Now**:

- **BANK NOW:** secure `Result value + Goals value`, plus explicit bank modifiers. Cards need not resolve except as optional spectacle. Later truth cannot change the payment.
- **GO FOR THE PARLAY:** risk the entire Bank amount. If Cards hits, pay `(Result value + Goals value + Cards value) × 3`. If Cards misses, pay 0 unless an explicit protection Charm applies.

The x3 is the Perfect Parlay multiplier. It is displayed before the lever and again at the decision. It does not stack invisibly.

Example: HOME has 4 tokens and pays 2; 4+ Goals has 2 tokens and pays 8; 4–5 Cards has 3 tokens and pays 4.

- If HOME misses but Goals and Cards hit: payout is `8 + 4 = 12 Cash`.
- If HOME and Goals hit: Bank Now is `2 + 8 = 10 Cash`.
- Hold and hit Cards: `(2 + 8 + 4) × 3 = 42 Cash`.
- Hold and miss Cards: `0 Cash`.
- With Safety Pin: a failed hold returns half the displayed Bank, `5 Cash`.

Three one-token choices can pay `(20 + 20 + 20) × 3 = 180 Cash`, but each choice visibly has only one winning token. This is the temptation; it needs no abstract risk label.

## 7. Two-currency economy

### Cash

Cash pays for pulls, Matchday targets, Shop rerolls, and selected services. Cash is survival: a reroll can leave the player unable to fund the next pull or debt payment.

Starting hypothesis:

- starting Cash: **40**;
- pull cost: **4**;
- Matchday target debits: **6, 8, 10, 12, 15, 20**;
- one Shop reroll: **4 Cash**;
- final score: remaining Cash after the sixth target.

Targets are known one Matchday ahead. The HUD always shows Cash, next target, mandatory remaining pull cost, and the spendable remainder. Exact tuning follows full-run simulation, but these values are disclosed and never adapted to performance.

### Tickets

Tickets buy Charms, upgrades, and rack expansion. They do not pay debt.

- clear a Matchday: **+2 Tickets**;
- complete a Perfect Parlay: **+1 Ticket**;
- one visible milestone per Matchday: **+1 Ticket maximum**;
- Common / Uncommon / Rare / Cursed Charm prices: **2 / 4 / 7 / 1 Tickets**;
- upgrades: **3 / 5 / 8 / 4 Tickets** by rarity.

Cursed Charms are cheap because their downside is visible before purchase. No hidden conversion exists between Cash and Tickets.

## 8. Luck-driven Shop

After Matchdays 1–5 the cabinet opens a physical drawer containing three random Charm offers and one random service. The player may buy any affordable offers, replace equipped Charms, upgrade an owned Charm, or pay for one reroll. Random Run never guarantees the current build family.

Rarity weights per Charm slot are Common 62%, Uncommon 27%, Rare 9%, and Cursed 2%. The Shop uses its own deterministic RNG stream. Rules:

- an exact owned Charm becomes an upgrade offer if upgradeable;
- a maxed duplicate rerolls internally and does not consume the player's reroll;
- at most one Cursed offer appears per Shop;
- after two Shops without a Rare or Cursed offer, the next Shop guarantees one Rare; Cursed is never forced;
- the first Shop contains at least two Common offers but no family guarantee;
- services use a separate pool and RNG draw.

Service hypotheses: Extra Pull for 8 Cash; pre-lock Reel Service for 5 Cash; Debt Delay for 6 Cash; Ticket Spotlight for 5 Cash. Rack expansion is a rare Ticket-paid service with prices 6, 8, 11, 15, and 20 Tickets for slots four through eight. Eligibility advances by Matchday, but Lucky Drawer-style effects can reveal it early. A fortunate run can reach six to eight slots; the normal run should finish with three to five.

## 9. Starter Charm catalog

Every Charm is a short English object name, one sentence of rules text, a simple silhouette, a source animation, and an exact trigger line. Upgrades improve one number or use. Only locked future state may be affected.

| Family | Charm | Rarity | Effect |
|---|---|---|---|
| Draw | Draw Magnet | Common | Next Result bag moves one token from the largest HOME/AWAY group to DRAW. |
| Draw | Double Vision | Rare | After a DRAW hit, the next selected DRAW pays its value twice if it hits. |
| Draw | Split Ticket | Uncommon | A DRAW hit stores its base value and adds it to the next reel hit. |
| Goals | Goal Rush | Common | After a 4+ hit, next Goals bag moves one token from 0–1 to 4+. |
| Goals | Keeper's Glove | Uncommon | A 0–1 Goals hit remains paid if a later Hold fails. |
| Goals | Extra Time | Rare | Two consecutive Goals hits add one extra Play this Matchday, once per Matchday. |
| Cards | Loose Ref | Common | A Cards miss moves one token into that selected Cards band next Play. |
| Cards | Golden Whistle | Uncommon | The first 6+ Cards hit each Matchday also pays the Goals hit value again. |
| Cards | Clean Record | Uncommon | A 0–3 Cards hit lets the current hit streak survive one miss. |
| Away | Away Streak | Common | Every missed AWAY pick adds 3 visible Cash to its next hit value until it hits. |
| Away | Road Trip | Uncommon | An AWAY hit moves one token toward AWAY in the next Result bag. |
| Away | Giant Killer | Rare | A one-token AWAY hit earns 1 Ticket. |
| Protection | Safety Pin | Common | A failed Hold returns half of the displayed Bank amount. |
| Protection | Wild Card | Cursed | Once per Matchday, one selected reel pays on a miss but disables Perfect Parlay for that Play. |
| Protection | Spare Key | Rare | Once per Matchday, reroll one future reel bag before locking the lever. |
| Streak | Streak Book | Common | Consecutive reel hits add 1 Cash to the next hit; any unprotected miss resets it. |
| Streak | Echo | Uncommon | The first hit matching the same band as the previous Play pays that hit value again. |
| Streak | Freeze Tag | Rare | Once per Matchday, a miss does not reset the hit streak. |
| Shop | Lucky Drawer | Uncommon | The first paid Shop reroll upgrades one Charm offer by one rarity step. |
| Shop | Twin Hook | Rare | The next Common Charm bought is duplicated without a slot for one Matchday, then breaks. |
| Shop | Brass Rail | Common | Rack expansions cost 2 fewer Tickets and may appear one Matchday earlier. |

No pure percentage payout modifier appears in the starter 21. Effects advertise relevance beside the affected reel, ticket, rack, or Shop object. Trigger order is deterministic and visible; simultaneous numeric changes form a short queue rather than overlapping.

## 10. Slot expansion and broken-build ceiling

The player starts with three physical rack sockets. Every new slot visibly extends a brass rail and adds a socket. Capacity is data-driven to eight, not hard-coded around three or four.

Normal builds emerge from cross-family chains: Road Trip feeds more Away opportunities; Away Streak raises their value; Giant Killer converts rare hits into Tickets; Brass Rail turns those Tickets into capacity. Goal Rush and Golden Whistle connect high Goals to high Cards. Draw Magnet, Split Ticket, and Streak Book create a consistency engine. Keeper's Glove plus Safety Pin makes Hold survivable without making it free.

Safe Run must stress values past ordinary expectations. Counters and ticket typography must support at least seven-digit Cash, ten or more simultaneous trigger lines in a queued recap, and eight occupied sockets without clipping. Large values abbreviate only after the full exact value is available to accessible text and detail view.

## 11. Safe Run specification

Run Select displays:

**SAFE RUN**  
**BROKEN BUILD TEST**  
**TEST RUN — RECORDS DISABLED**

Safe Run is not fair and does not pretend to be. A chosen blueprint deterministically curates fixture bags, locked truth, Tickets, Shop offers, Charm upgrades, and rack expansions. It remains reproducible by seed and uses the same transitions and ledger as Random Run.

The cabinet displays a persistent cheat sheet:

**BUILD TARGET: DRAW ENGINE**  
1. Buy Draw Magnet  
2. Buy Double Vision  
3. Buy Streak Book  
4. Add Rack Slot  
**EXPECTED BREAKPOINT: MATCHDAY 4**

Initial showcase blueprints are Draw Engine, Card Storm, Away Snowball, and Hold Fortress. The scripts intentionally produce stacked triggers, very large Perfect Parlays, rack growth, and overflow pressure. They exist to test whether the build fantasy reads and feels powerful, not to measure balance.

## 12. Random Run specification

Random Run is the honest deterministic game. Its seed is always visible and copyable. Fixture pairing, base bags, truth, Shops, services, rerolls, and presentation flavor use isolated derived streams. A Shop reroll cannot alter a fixture; a selection cannot alter truth; animation speed cannot alter either.

The game discloses token bags, values, prices, target debt, protection, and every trigger. It does not disclose unrevealed results. There is no adaptive pity tied to Cash, no desired win rate, and no family-matched Shop guarantee. Re-entering the same seed and command sequence reproduces the run.

## 13. Frozen Premier club ratings

Dataset `PL_2026_07_11` is a frozen local prototype catalog. Ratings are internal gameplay values, not official ratings or live data. No network call occurs during play. Higher Discipline means fewer expected cards.

| Club | Power | Attack | Defense | Discipline | Home |
|---|---:|---:|---:|---:|---:|
| Arsenal | 94 | 93 | 94 | 78 | 4 |
| Manchester City | 93 | 95 | 89 | 76 | 4 |
| Liverpool | 86 | 90 | 82 | 72 | 4 |
| Chelsea | 85 | 88 | 81 | 67 | 3 |
| Manchester United | 85 | 84 | 85 | 71 | 3 |
| Aston Villa | 81 | 83 | 79 | 70 | 4 |
| Tottenham Hotspur | 80 | 86 | 72 | 64 | 3 |
| Newcastle United | 79 | 81 | 77 | 66 | 4 |
| Brighton & Hove Albion | 78 | 80 | 76 | 73 | 3 |
| AFC Bournemouth | 77 | 78 | 75 | 68 | 3 |
| Brentford | 76 | 77 | 74 | 66 | 3 |
| Crystal Palace | 75 | 76 | 75 | 64 | 3 |
| Sunderland | 75 | 75 | 73 | 61 | 4 |
| Nottingham Forest | 74 | 74 | 75 | 63 | 3 |
| Everton | 74 | 71 | 78 | 70 | 3 |
| Fulham | 73 | 74 | 72 | 68 | 3 |
| Leeds United | 72 | 74 | 69 | 60 | 4 |
| Ipswich Town | 69 | 70 | 67 | 62 | 3 |
| Coventry City | 68 | 70 | 65 | 63 | 4 |
| Hull City | 64 | 65 | 62 | 60 | 4 |

## 14. Chosen renderer and architecture

**Choice: B — Svelte + Three.js fixed-camera cabinet.**

PixiJS can animate reels but does not naturally deliver the physical lever, cylindrical reel stops, cabinet depth, shadows, drawer, and growing rack that define V2. A Three.js-plus-Pixi hybrid adds two render loops, asset systems, coordinate spaces, and accessibility synchronization without a necessary second gameplay surface. The chosen stack uses one WebGL scene and semantic DOM.

- Pure TypeScript core owns ratings, bags, locked truth, payouts, Charms, Shops, ledger, and transitions.
- The app layer owns commands, private truth access, clocks, serialized state, and view models.
- Svelte owns semantic buttons, readable values, menus, focus, settings, and accessible announcements.
- Three.js owns cabinet geometry, reels, lever, printer, rack, drawer, lights, particles, and CRT spectacle. It receives read-only snapshots and animation events; it cannot decide or mutate truth.
- A visible DOM lever control mirrors the raycastable scene lever. Either input emits the same typed command.
- Reel animation lands on a precomputed result. x1/x2/x4 change duration only.

Use a fixed long-lens PerspectiveCamera at a three-quarter overhead angle. There is no free movement, first-person room, or stadium simulation. Camera pushes are authored feedback and removed under reduced motion.

## 15. 2.5D cabinet composition

The Three.js scene occupies approximately 85% of the viewport; compact DOM utilities occupy 15%. The first frame is one object, not a panel grid.

- upper crown: COMBINADA, Matchday, Cash drums, target plate, Tickets, seed;
- center: three large rotating reels under glass, with all six token faces readable before lock;
- left cartridge bay: fixture crests and club names on an inserted physical slab;
- lower center: thermal ticket printer and tray with three large lines;
- right: real lever with pivot, handle travel, latch, and return;
- upper/right rail: three starting Charm sockets, physically extending to eight;
- lower drawer: Shop objects and service bay after Matchdays;
- CRT inset: short score/card reveal, crowd light, and jackpot signal—not a full match simulation.

Materials are worn black metal, aged cream plastic, dirty brass, thermal paper, emissive green glass, warning red, and restrained purple for Cursed rules. One warm key light, one green CRT spill, baked/cheap ambient contact, and one shadow-casting light establish depth. Scanlines, dither, posterized crests, and restrained bloom create the premium retro-sports treatment without hiding labels.

## 16. Asset, 3D, image, and audio pipeline

Credential probe result on this workstation:

- Tripo 3D generation: **UNAVAILABLE**;
- Gemini image generation: **UNAVAILABLE**;
- ElevenLabs audio generation: **UNAVAILABLE**.

No generation call was made. Credentials are accelerators, not blockers.

### Premier crest pipeline

`premier.zip` contains the 20 expected PNG crests. Import reads only root PNG files, ignores `__MACOSX`, applies Unicode NFKC normalization, removes zero-width/control characters, and maps normalized filenames to the exact club IDs above. The Ipswich filename requires explicit zero-width cleanup. The importer validates decode, alpha, dimensions, and one-to-one mapping; stores source hash and dimensions; then emits individual 256 px and 128 px runtime variants plus a typed manifest.

Each crest receives slight posterization, controlled downsampling, and subtle ordered dither while preserving its recognizable silhouette and colors. Originals remain untouched. A procedural shield appears only on failed import/decode. These local prototype assets are not approved for public distribution.

### 3D production

The baseline uses Three.js primitives, custom BufferGeometry, beveled/extruded profiles, and optional Blender scripting if available. Assets stay modular: cabinet shell, one reel assembly reused three times, lever, printer/tray, rack segment, socket, drawer, and simple Charm props. If Tripo later becomes available, generate and review one object per file; retopologize and normalize before GLB export. No mixed scenes or unreviewed generated packs.

Initial desktop budgets: under 250k visible triangles, 200 draw calls, 40 texture bindings, one shadow-casting light, at most two post-processing passes, capped DPR around 1.5–2, and per-prop textures normally 1K or lower. Reels, sockets, tokens, and particles use instancing where appropriate.

### Image production

Use authored procedural materials first: metal roughness, plastic wear masks, paper noise, decals, CRT mask, and Charm silhouettes. If Gemini later becomes available, it may produce individual texture references, decals, Charm icons, menu art, or CRT overlays—one reviewed object per file with prompt/provenance. It does not generate mixed asset sheets or final runtime UI layouts.

### Audio production

The mix combines mechanical cabinet actions, stadium energy, and restrained casino payoff: heavy lever latch/clunk; reel acceleration, body, and three distinct stops; printer feed/cut; crowd riser; hit and miss impacts; Bank register; Perfect Parlay jackpot; Charm socket/trigger; rack extension; Shop drawer; and Matchday deadline. Avoid chiptune, thin bleeps, “pew” sounds, constant loops, and masking dialogue-like UI cues.

Until ElevenLabs is available, use synthesized WebAudio transients and reviewed local/licensed recordings. Sound events are cooldown-limited, phase-owned, and stopped on transition. Mute/low/high remain available; no information exists only in audio.

## 17. Skill-usage policy

Direct user instructions and this document remain product authority. Installed skills are specialist checklists:

- game director: phase ledger and integration discipline;
- gameplay systems: state machine, deterministic loop, feel timing, and boundary tests;
- AAA graphics: reference gate, silhouette/material hierarchy, budgets, LOD/instancing, and visual scorecard;
- UI designer: readable hierarchy, text fit, focus, safe areas, controller/keyboard parity;
- debug profiler: draw calls, triangles, textures, memory, resize, and input diagnostics;
- QA release: actual-UI playtests, canvas pixel inspection, console checks, and production gates;
- 3D/image/audio generators: optional asset accelerators only when credentials exist and provenance is recorded;
- Superpowers brainstorming and writing-plans: consistency and milestone review;
- TDD: deterministic rules and bugs, not rigid visual tuning;
- systematic debugging: only after a concrete failure;
- verification-before-completion: evidence at implementation gates.

No worktree, subagent workflow, automatic implementation executor, or skill may override this direction.

## 18. Implementation milestones

### Milestone 1 — one complete cabinet pull

Prove the product before the campaign. Build a fixed-camera Three.js cabinet with one real fixture cartridge, three visible six-token reels, DOM-equivalent controls, thermal ticket, animated lever, deterministic locked truth, sequential reel stops, Bank/Hold, exact payout, seed display, reset, crest fallback, reduced motion, and initial audio hooks. Unit-test bag totals, truth independence, payout, and credit-once behavior; use browser tests for pointer, keyboard, layout, and identical speed results.

Human gate: the first screenshot reads as a videogame; a new player understands six tokens, completes a ticket, pulls the lever, and explains Bank versus Hold without a paragraph.

### Milestone 2 — deterministic run spine

Generalize the proven Play into pure versioned commands/events, isolated RNG streams, 18 fixtures, six Matchdays, Cash/Ticket ledgers, targets, insolvency, serialization, and replay. Add property/fuzz coverage before UI expansion.

### Milestone 3 — Shop, rack, and starter Charms

Implement the 21 data-defined Charms, trigger queue, upgrades, deterministic random Shops, services, pity/duplicate rules, three-to-eight-slot rack, and visible object feedback. Test every base/upgrade hook, order, deduplication, and truth boundary.

### Milestone 4 — Safe and Random Runs

Add Run Select, honest Random Run, four scripted Safe Run blueprints, cheat sheets, record exclusion, overflow-safe UI, exact seed replay, and stacked-trigger stress tests.

### Milestone 5 — full cabinet production pass

Complete modular geometry, club import pipeline, materials, lighting, particles, CRT sequences, Shop drawer, Charm objects, tactile audio, payout cadence, and reduced-motion alternatives. Profile against scene budgets and supported desktop viewports.

### Milestone 6 — balance and human gate

Simulate full policies, then play actual UI runs. Tune disclosed Cash, target, value, price, rarity, and service numbers only. Verify Random Run fairness and Safe Run spectacle separately. Fix P0/P1 truth, ledger, comprehension, input, clipping, and pacing failures before packaging.

## 19. Human acceptance gates

Production continues only when first-time players can:

1. explain “more tokens = more likely; fewer tokens = more Cash” after one screen;
2. choose one Result, Goals, and Cards outcome without football expertise;
3. understand that the ticket is one same-match combinada;
4. explain what was won or lost after every reel stop;
5. hesitate at Bank/Hold and state the exact sacrifice and prize;
6. identify at least one Charm-driven plan by Matchday 3;
7. understand why a Shop offer is useful without opening a glossary;
8. distinguish Safe Run as scripted testing and Random Run as honest play;
9. finish or fail a run with a fully reconciled Cash/Ticket history;
10. voluntarily choose another Random Run.

Visual gates: the cabinet dominates the first screenshot; the lever reads as a real object; critical text remains legible at supported desktop sizes; rack growth remains readable through eight slots; seven-digit payouts do not clip; reduced motion keeps all state changes; no dashboard/card-wall composition returns.

## 20. KEEP / REWRITE / DISCARD

### KEEP

- seeded deterministic RNG and isolated streams;
- immutable private truth with sanitized public projection;
- fixed-precision ledgers and credit-once settlement;
- Svelte semantic controls, keyboard focus, audio settings, and reduced motion;
- current testing knowledge, clocks, and reusable platform utilities after contract review;
- supplied local crest archive plus a deterministic fallback;
- physical thermal paper, CRT, brass, worn cabinet, and mechanical payoff language.

### REWRITE

- repeated action around one fixture and three reels;
- rating-to-token and token-to-joint-truth core;
- payout, Bank/Hold, Cash/Tickets, target, and insolvency economy;
- run progression as 6 × 3 fast pulls;
- Shop, rack growth, Charm catalog, trigger queue, and rarity logic;
- Safe Run as a scripted broken-build showcase;
- live presentation as real reel resolution rather than football-match watching;
- renderer as a fixed-camera Three.js cabinet with DOM accessibility;
- player-facing terminology in simple English.

### DISCARD

- five simultaneous fixtures as the core board;
- cross-fixture classic parlay as the repeated action;
- Safe/Value/Longshot and invented role labels;
- Combo patterns and associated jargon;
- percentage-heavy passive Charms;
- a three/four-slot hard ceiling;
- family-guaranteed Random shops;
- a fairness-claiming Safe Run;
- PixiJS as the default main surface or a dual-renderer architecture;
- any visible Reboot, Nova, Spike, Pizarra, or subtitle branding.

The only player-facing product name is **COMBINADA**.
