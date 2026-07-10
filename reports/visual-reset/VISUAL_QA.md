# Visual QA

Generated screenshots:

- `01-start.png`
- `02-matchday-empty.png`
- `03-matchday-two-legs.png`
- `04-resolution.png`
- `05-result.png`
- `06-shop.png`
- `07-casa-offer.png`
- `08-game-over.png`

## 01 Start

- Looks like a game: yes.
- Clipping: none after keeping only the readable dark logo crop.
- New-player action: clear.
- Boleto readable: not present.
- Objective readable: not present yet.
- Too much text: no.
- Asset revert: no, logo is acceptable as a cabinet plate.

## 02 Matchday Empty

- Looks like a game: yes.
- Clipping: no critical clipping after moving speaker and shortening cábala labels.
- New-player action: clear, "Elegí 2 patas".
- Boleto readable: yes, empty state is large and clear.
- Objective readable: yes, top HUD shows saldo, objetivo, faltan, boletos.
- Too much text: borderline but acceptable.
- Asset revert: no processed sheet asset in use besides logo.

## 03 Matchday Two Legs

- Looks like a game: yes.
- Clipping: no critical clipping; hint line is shorter and no longer fights the ticket slot.
- New-player action: clear, close boleto.
- Boleto readable: yes.
- Objective readable: yes.
- Too much text: acceptable.
- Asset revert: no.

## 04 Resolution

- Looks like a game: yes.
- Clipping: no critical clipping; speaker no longer overlaps the top frame.
- New-player action: clear, accelerate/skip.
- Boleto readable: yes.
- Objective readable: indirectly through boleto/projection.
- Too much text: acceptable.
- Asset revert: no.

## 05 Result

- Looks like a game: yes.
- Clipping: no important result text clipped.
- New-player action: clear, go to cábala when successful.
- Boleto readable: yes.
- Objective readable: visible through result summary and ticket.
- Too much text: acceptable for recap.
- Asset revert: no.

## 06 Shop

- Looks like a game: yes.
- Clipping: title/action banner no longer collide.
- New-player action: clear.
- Boleto readable: not present.
- Objective readable: not relevant in shop.
- Too much text: some cábala effects still wrap, but no paragraphs.
- Asset revert: no.

## 07 Casa Offer

- Looks like a game: yes.
- Clipping: none observed.
- New-player action: clear.
- Boleto readable: not present.
- Objective readable: not relevant.
- Too much text: no.
- Asset revert: no.

## 08 Game Over

- Looks like a game: yes.
- Clipping: no critical clipping.
- New-player action: clear retry buttons.
- Boleto readable: not present.
- Objective readable: yes through saldo/objective recap.
- Too much text: acceptable for run end.
- Asset revert: no.

## Remaining Visual Blockers

- Shop cábala cards still depend on fallback icons and text-heavy effect lines.
- Boleto is readable but visually dense with 3+ legs.
- The dark logo crop is acceptable, but a true transparent logo PNG would be better.
- Existing older screenshot tests still create many reports; future passes should avoid adding more unless QA requires it.
