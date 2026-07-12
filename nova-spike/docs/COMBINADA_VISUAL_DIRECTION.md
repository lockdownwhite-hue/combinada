SUPERSEDED — See `docs/COMBINADA_DIRECTION_V2.md`.

# Combinada Visual Direction

## North star

Combinada is a cursed Saturday-night football broadcast cabinet: aged steel, bakelite, CRT glass, thermal paper, dirty gold controls, and a Charm rack built into one physical object. It should read as a videogame before the player reads a word.

It is not a sportsbook website, dashboard, card wall, or office interface. Panels exist only when they represent physical parts of the cabinet.

## Cabinet composition

The target composition is 16:9 at 1280×720, scaling cleanly through 1920×1080 and remaining usable at 960×540.

### Crown: 10–12%

- `COMBINADA` wordmark only;
- `MATCHDAY 1/6` rail;
- Bankroll / Goal / Gap mechanical drums;
- three Charm sockets, with a physical position reserved for a fourth;
- visible short seed and copy control;
- compact audio and motion controls.

### Match Board phase

- Fixture drum dominates approximately 52% of the workbed.
- Five cartridges use large club names, crests, pips, odds, and physical outcome keys.
- Ticket tray occupies roughly 30% and overlaps the dormant CRT edge.
- One narrow Combo rail is engraved beside the ticket; it shows only the best reachable and active Combo.
- Lever occupies the lower-right edge and is visibly blocked until the ticket is legal.

### Live phase

- Fixture drum shutters into a narrow three-lamp ticket rail.
- CRT expands to roughly 55% of the cabinet.
- Thermal ticket remains visible at roughly 27%.
- Current leg is unmistakably dominant; other legs persist as lamps and stamps.

### Cash Out phase

- The cabinet shutters dim the perimeter.
- The unresolved third-leg lamp stays visible.
- Two large mechanical choices rise from the workbed: `BANK $N` and `HOLD FOR $N`.
- This is a cabinet state, not a floating website modal.

### Settlement and Shop

- Settlement pushes the paper tray forward over the CRT and stamps each causal line.
- Charm Shop opens a real drawer with three hanging objects and one service bay.
- Run Result uses the vault plate and score drums; it does not become a report page.

## Materials and palette

- tar-black painted chassis;
- worn brown steel and aged bakelite;
- cream thermal paper with slight ink drift;
- dirty gold trim and lever hardware;
- phosphor green for live/success;
- warning red only for actual danger or misses;
- restrained purple for Charm energy and cursed effects;
- warm amber work light from upper-left;
- CRT green spill and temporary Charm purple spill.

Avoid blue corporate dark mode, glass cards, soft SaaS gradients, excessive glow, and rounded rectangles unrelated to physical objects.

## Typography

- Condensed broadcast sans for headlines and club names.
- Monospaced mechanical numerals for odds, Bankroll, stake, and payout.
- Minimum critical size targets: 14 px at 1280×720, 12 px at 960×540.
- Secondary seed/settings text may be smaller but must remain accessible.
- Short English labels replace prose: `HOME`, `DRAW`, `AWAY`, `HIT`, `MISS`, `LIVE`, `BANK`, `HOLD`.

## Club presentation and assets

`nova-spike/premier.zip` exists and was inspected during this plan.

Verified inventory:

- 20 usable ARGB PNG crest files;
- 18 at 1500×1500;
- 2 at 1000×1000;
- 20 `__MACOSX` metadata entries to ignore;
- archive SHA-256: `487CA1DAAB18C9A0E4AA1D9FBDF2E269311470224E1E799A56913AB43E644F48`;
- one `ipswich_town` filename contains a hidden zero-width Unicode character and must be sanitized.

Supplied catalog: Arsenal, Aston Villa, Bournemouth, Brentford, Brighton, Chelsea, Coventry, Crystal Palace, Everton, Fulham, Hull City, Ipswich Town, Leeds United, Liverpool, Manchester City, Manchester United, Newcastle United, Nottingham Forest, Sunderland, and Tottenham Hotspur. The prototype treats this as the supplied local catalog rather than asserting a particular season roster.

Primary local workflow:

1. read only root PNG entries and ignore `__MACOSX`;
2. normalize Unicode and strip zero-width/control characters;
3. map each supplied club to a stable content ID and English display name;
4. validate PNG decode, dimensions, and alpha;
5. resize non-destructively into consistent runtime variants;
6. emit individual crests into `public/assets/clubs/`;
7. write a manifest with source entry, normalized ID, hash, original dimensions, and runtime paths;
8. keep `premier.zip` outside the runtime bundle.

Fallback remains mandatory:

- fictional club names;
- procedural shield crests with initials and two-color patterns;
- deterministic home/away kit colors;
- no missing-image icons.

Because this is a private local prototype, the catalog uses the supplied club names and crest PNGs. The build retains the fallback catalog so tests and development remain functional if the archive or an individual crest is unavailable. These assets are not approved for public distribution.

## CRT and football vignette

PixiJS remains the renderer for atmosphere and highlights. Render internally near 640×360 or another profiled low resolution and scale with a pixel-aware filter.

Scene layers:

1. crowd strip and stadium light;
2. top-down pitch;
3. chunky player markers and goal;
4. ball path;
5. event flash and particles;
6. CRT glass, scanlines, barrel edge, and restrained bloom.

Highlight templates:

- Home goal;
- Away goal;
- Save;
- Shot wide;
- Late equalizer;
- Counterattack;
- VAR reversal;
- Scoreless finish;
- Comeback winner;
- Post hit;
- Goal-line clearance;
- Last kick.

The renderer visualizes an immutable result. It never decides or modifies it.

## Animation language

### Selection

- outcome key: 70–100 ms depression;
- probability chip: 180–240 ms travel;
- ticket stamp: 160–200 ms;
- Combo rail response: 220–320 ms;
- combined return count: 180–260 ms.

### Lever

- unlock relay clicks when ticket becomes legal;
- pull arc: 250–320 ms;
- ticket feed: 400–500 ms;
- board shutters and CRT ignition overlap the final third.

### Live

- one purposeful camera move per leg;
- whistle → setup → attack → suspended beat → stamp;
- goal: score punch and 6–10 coin motes;
- miss: one paper jolt, red stamp, and three fibers;
- no constant particle field or constant shaking.

### Charm

- relevant socket wakes before the rule applies;
- object pulses once;
- exact before/after number appears beside it;
- affected market, Combo, offer, or payout flashes in the same visual rhythm;
- dormant Charms remain readable without pulsing.

### Payout

- leg stamps first;
- combined odds drum spins;
- Combo multiplier slams;
- Charms trigger in order;
- final payout counts with coin ticks;
- a large win uses a controlled 600–750 ms flash and no more than 24 particles;
- loss partially powers down the cabinet but preserves the explanation.

## Sound direction

The procedural audio layer remains event-driven and cooldown-limited.

Required cues:

- dry bakelite hover/select click;
- ticket stamp and feed rattle;
- lever latch and relay thunk;
- CRT power-on;
- whistle and low crowd bed;
- attack pulse;
- goal impact and crowd pop;
- save snap;
- miss solenoid thud;
- VAR electrical rise;
- Cash Out register bell;
- Bank lever lock;
- Charm pickup, socket, trigger, and cursed sting;
- payout ticks;
- full-win cadence;
- vault unlock;
- run-loss power-down.

UI ticks sit lowest in the mix, match cues in the middle, and payout/Charm climaxes highest. Phase changes stop prior loops. No important meaning exists only in sound.

## Readability and accessibility

- Critical content remains semantic DOM.
- Canvas is decorative or duplicated in DOM.
- Outcome keys expose `aria-pressed`.
- Lever, Cash Out, Shop, speed, audio, and replay are semantic buttons.
- Focus uses a cream/purple double ring, not color alone.
- Selected, hit, miss, live, dormant, and cursed states use text and shape.
- Reduced motion removes camera shake, parallax, chip travel, and large movement while preserving immediate stamps, lamps, number completion, and audio controls.
- No primary page scroll or horizontal overflow at supported viewports.

## Art-production priorities

1. Cabinet silhouette and phase composition.
2. Club crest pipeline and fallback shields.
3. Thermal ticket and lever.
4. Twelve-plus Charm objects with strong silhouettes.
5. Pitch, goal, player markers, ball, and crowd modules.
6. Broadcast overlays and score bug.
7. Final material textures and authored audio.

Do not create mixed AI asset sheets. Runtime art is one reviewed object per file with documented provenance.
