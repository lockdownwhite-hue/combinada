# AUDIO_MAP.md — Combinada Arcade

Combinada v0.3 usa audio procedural WebAudio para este pase. No se agregaron
assets externos, por lo tanto no hay licencias nuevas que documentar en
`LICENSES.md`.

Reglas:

- Audio inicia solo después de interacción del usuario.
- Sin loops infinitos.
- Cada escena corta fuentes activas al salir.
- Mute y volumen bajo/alto persisten localmente.
- El modo reduced motion no baja audio; solo mute lo silencia.
- Cada sonido importante genera pulso visual en el speaker/CRT.

## Controles

- `ALTO`: preset normal.
- `BAJO`: preset reducido.
- `MUDO`: sin salida de audio ni pulso nuevo.

El botón de audio cicla:

```text
ALTO -> BAJO -> MUDO -> ALTO
```

## Sound Map

| Momento                   | Método           | Dirección                                     |
| ------------------------- | ---------------- | --------------------------------------------- |
| Seleccionar chip          | `clickMarket`    | Tick casino corto y brillante.                |
| Deseleccionar chip        | `deselectMarket` | Tick descendente más suave.                   |
| Acción inválida/conflicto | `invalidAction`  | Buzz seco, corto, sin cola molesta.           |
| Cerrar boleto             | `closeBoleto`    | Palanca pesada, chunk grave.                  |
| Impresora                 | `printTicket`    | Rattle térmico en bursts.                     |
| Evento CRT                | `crtTick`        | Blip con estática mínima.                     |
| VAR                       | `varSuspense`    | Buzz eléctrico ascendente.                    |
| Pata PEGÓ                 | `legWin`         | Ping de moneda chico.                         |
| Pata CAYÓ                 | `legFail`        | Thud grave.                                   |
| Sistema parcial           | `partialPayout`  | Cuenta chica de monedas.                      |
| Directo/full hit          | `fullPayout`     | Kaching burst.                                |
| Pago normal               | `payoutWin`      | Conteo de monedas medio.                      |
| Combo                     | `comboTrigger`   | Shimmer multiplicador.                        |
| Cábala                    | `cabalaActivate` | Sparkle/slot mágico.                          |
| Boss intro                | `bossIntro`      | Alarma doble + slam de máquina.               |
| Objetivo en peligro       | `objectiveAlarm` | Beep de alarma breve.                         |
| Público/reacción          | `footballCrowd`  | Ruido corto tipo tribuna.                     |
| Game over                 | `gameOver`       | Power-down grave.                             |
| Run won                   | `runWon`         | Jackpot procedural.                           |
| Compat viejo              | `timerWarning`   | Alias de buzz seco; no representa timer real. |

## Dónde se dispara

- `coreBridge.toggleMarket`: select/deselect/invalid.
- `coreBridge.closeTicket`: palanca o invalid action.
- `coreBridge.advanceResolution`: CRT, VAR, leg win/fail, cábala, payout.
- `coreBridge.skipResolution`: solo un payout/fail final, sin spam de beats.
- `MatchdayScene`: boss intro y alarma de objetivo/boletos.
- `GameOverScene`: power-down.
- `RunWonScene`: jackpot.
- `CasaOfferScene`: phone ring.

## Pendiente Humano

Probar con auriculares y parlantes:

- El click de chip debe sentirse inmediato.
- El close boleto debe sentirse pesado.
- El printer no debe tapar la lectura.
- VAR debe generar espera, no molestia.
- Kaching de Directo debe ser claramente más rico que Sistema parcial.
- Game over debe doler sin ser irritante.
