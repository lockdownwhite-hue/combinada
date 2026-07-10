# Combinada Arcade — Visual Audit V2

## Summary

Pass: presentable early-beta arcade prototype. The screen reads as a cursed betting machine instead of a dashboard. The boleto, HUD, and market chips are readable at 1366x768.

## Screenshot Checks

| Screenshot     | Looks like a game? | Dashboard feel? | Too much text? | 3-second choice? | Boleto important? | Clipping? |
| -------------- | ------------------ | --------------- | -------------- | ---------------- | ----------------- | --------- |
| start.png      | Yes                | No              | No             | Yes              | N/A               | No        |
| matchday.png   | Yes                | No              | No             | Yes              | Yes               | No        |
| selected.png   | Yes                | No              | No             | Yes              | Yes               | No        |
| resolution.png | Yes                | No              | No             | N/A              | Yes               | No        |
| shop.png       | Mostly             | No              | Slight         | Yes              | N/A               | No        |
| casa-offer.png | Mostly             | No              | No             | Yes              | N/A               | No        |
| game-over.png  | Yes                | No              | No             | Yes              | N/A               | No        |
| run-won.png    | Yes                | No              | No             | Yes              | N/A               | No        |

## Fixes Applied During Review

- Lowered the machine title so the HUD no longer cuts into it.
- Expanded the game-over recap panel so saldo/objective text stays inside the frame.
- Raised the run-won cábala slots so they do not collide with retry buttons.

## Remaining Rough Edges

- Shop still has the most menu-like composition, though it now reads as a cábala drawer.
- Phaser bundle size warning remains during build because the prototype ships the arcade runtime in one chunk.
- Some legacy React/CSS code still exists outside the main player path.
