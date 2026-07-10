# Asset Status

Hard reset rule: source sheets are art direction only. Runtime visuals must be
clean individual files or procedural Phaser shapes that improve readability.

## Logo

- Status: integrated.
- Runtime asset: `public/assets/combinada/processed/logos/combinada-wide.png`.
- Decision: keep. It is the only processed crop readable enough for runtime.
- Risk: it has a dark rectangular backing, so it should be used as a cabinet/logo
  plate, not as transparent art.

## Club Badges

- Status: procedural fallback used.
- Runtime assets: no badge SVG/crop is loaded by Phaser.
- Source sheet status: reference only.
- Decision: do not crop the generated badge sheet blindly.
- Needs: individual transparent 256x256 badge PNGs per fictional club.

## Market Icons

- Status: procedural fallback used.
- Runtime assets: no market SVG/crop is loaded by Phaser.
- Source sheet status: reference only.
- Decision: use short Phaser glyphs until clean individual icons exist.
- Needs: transparent 96x96 icons for Local, Visitante, Empate, Ambos, Over,
  Under, Tarjetas, 80+, VAR, Mufa, Seguro, Boss, Cierre, Saldo, Boleto,
  Printer, CRT, and Final.

## Cábala Icons

- Status: procedural fallback used.
- Runtime assets: no cábala SVG/crop is loaded by Phaser.
- Source sheet status: reference only.
- Decision: use tagged socket glyphs until individual cábala icons exist.
- Needs: one transparent 128x128 icon per cábala ID.

## Stamps / Banners

- Status: procedural fallback used.
- Runtime assets: Phaser text/shape stamps.
- Source sheet status: reference only.
- Decision: generated banner sheet is not clean enough for direct runtime slicing.
- Needs: individual transparent stamp/banner files for PEGÓ, CAYÓ, VIVA,
  PENDIENTE, VOID, CÁBALA ACTIVADA, FECHA JEFE, CIERRE FINAL, and LA CASA
  OFRECE.

## UI Kit

- Status: procedural Phaser shapes.
- Runtime assets: no generated machine SVG/crop is loaded by Phaser.
- Source sheet status: reference only.
- Decision: keep panels, CRT frame, lever, bulbs, sockets, phone, and coin as
  clean runtime primitives until final individual assets exist.
- Needs: clean panel, CRT, lever, button, cábala socket, ticket paper, phone, and
  bulb assets as individual files.

## Textures

- Status: procedural only.
- Runtime assets: Phaser paper fibers, CRT scanlines, metal panel lines/rivets,
  warning glows, cábala slot glows, and payout coin particles.
- Source sheet status: reference only.
- Decision: no texture sheet crops in runtime.
- Needs: subtle tiling textures for metal, CRT glass, paper, and mufa sockets if
  they improve readability.

## Rejected Runtime Assets

- White/checkerboard logo sources were rejected because they read like pasted
  source boards.
- Badge, icon, cábala, stamp, UI, and texture sheets are rejected as runtime
  spritesheets.
- Generated placeholder SVGs are not loaded by Phaser after this reset.
