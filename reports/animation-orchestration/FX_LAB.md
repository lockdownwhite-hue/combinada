# FX Lab

Open the dev-only animation lab with:

```text
http://localhost:5173/?fxlab=1
```

The lab runs inside Phaser and does not start a gameplay run.

Preview buttons:

- market select
- invalid market
- close boleto
- event reveal
- PEGÓ
- CAYÓ
- VIVA / VOID
- payout
- cábala
- boss intro
- game over
- run won

Testing notes:

- Toggle `FLASH` in the bottom-right to test reduced motion.
- Toggle audio separately; visual pulses should still make important feedback readable while muted.
- Effects should clean themselves up after each click.
- No effect in this lab changes gameplay state.
