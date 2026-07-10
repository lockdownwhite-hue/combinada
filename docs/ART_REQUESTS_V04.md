# ART_REQUESTS_V04.md — Combinada v0.4

## Objetivo

Pedir assets individuales para la UI de Boleto Draft. No integrar arte todavía. No recortar sheets viejas. No crear SVGs placeholder como arte final.

## Dirección General

- Estilo: PS1-inspired 2D pre-rendered arcade asset.
- Fantasía: máquina de apuestas futboleras maldita, oscura y física.
- Materiales: metal verde oscuro, CRT con fósforo verde, papel térmico sucio, ribetes dorados, luces rojas de advertencia.
- Lectura: formas grandes, chunky, reconocibles a tamaño chico.
- Paleta: negro/marrón de fondo, verde máquina, verde fósforo, crema papel, rojo advertencia, dorado dinero, violeta mufa.
- Prohibido global: clubes reales, marcas reales, sponsors, logos reales, escudos que parezcan clubes reales, texto chico horneado, estética dashboard/admin, assets en sheets gigantes.

## Pedidos

### 1. Boleto Offer Seguro

- Asset id: `boleto_offer_seguro`
- File name: `boleto_offer_seguro.png`
- Size: `512x320`
- Transparent PNG: yes
- Where it appears: carta grande izquierda/primera opción en MatchdayScene.
- Style: boleto/cartucho seguro, papel grueso crema, marco verde suave, pequeño ribete dorado, sensación de opción confiable.
- Forbidden details: no texto horneado salvo símbolos grandes; no logos reales; no apariencia de tarjeta bancaria o formulario.

### 2. Boleto Offer Picante

- Asset id: `boleto_offer_picante`
- File name: `boleto_offer_picante.png`
- Size: `512x320`
- Transparent PNG: yes
- Where it appears: carta grande central/segunda opción en MatchdayScene.
- Style: boleto/cartucho de riesgo medio, borde amarillo/naranja, pequeñas marcas de calor, energía arcade.
- Forbidden details: no fuego realista excesivo; no texto chico; no marcas de betting.

### 3. Boleto Offer Degenerado

- Asset id: `boleto_offer_degenerado`
- File name: `boleto_offer_degenerado.png`
- Size: `512x320`
- Transparent PNG: yes
- Where it appears: carta grande derecha/tercera opción en MatchdayScene.
- Style: boleto/cartucho peligroso, violeta mufa + rojo advertencia, bordes gastados, pequeñas grietas.
- Forbidden details: no gore; no símbolos religiosos reales específicos; no texto horneado salvo iconografía grande.

### 4. Ticket Paper Large

- Asset id: `ticket_paper_large`
- File name: `ticket_paper_large.png`
- Size: `768x384`
- Transparent PNG: yes
- Where it appears: panel inferior del boleto seleccionado y recap de resolución.
- Style: papel térmico sucio, perforaciones suaves, manchas de tinta, bordes irregulares.
- Forbidden details: no texto preimpreso chico; no números; no logos; no textura ilegible muy contrastada.

### 5. Machine Background

- Asset id: `machine_background`
- File name: `machine_background.png`
- Size: `1920x1080`
- Transparent PNG: no
- Where it appears: fondo base del canvas 16:9.
- Style: gabinete arcade/apuestas oscuro, metal verde envejecido, CRT glow lateral, luces rojas, sombra pesada.
- Forbidden details: no perspectiva 3D compleja; no marcas reales; no pantallas con texto horneado; no aspecto oficina.

### 6. Close Lever

- Asset id: `close_lever`
- File name: `close_lever.png`
- Size: `256x512`
- Transparent PNG: yes
- Where it appears: botón/palanca grande de `CERRAR BOLETO`.
- Style: palanca física chunky, mango rojo gastado, base metálica, lectura clara de acción táctil.
- Forbidden details: no texto chico; no look de joystick moderno; no marca comercial.

### 7. Cabala Slot Empty

- Asset id: `cabala_slot_empty`
- File name: `cabala_slot_empty.png`
- Size: `256x256`
- Transparent PNG: yes
- Where it appears: ranura de cábala vacía alrededor de la máquina.
- Style: socket metálico vacío, borde oscuro, leve glow apagado, forma lista para insertar item.
- Forbidden details: no letras `VAC`; no texto; no parecer botón de app.

### 8. Cabala Slot Active

- Asset id: `cabala_slot_active`
- File name: `cabala_slot_active.png`
- Size: `256x256`
- Transparent PNG: yes
- Where it appears: ranura de cábala equipada, detrás del icono/item.
- Style: socket activo con glow dorado/verde, contactos visibles, pulso mágico sutil.
- Forbidden details: no texto; no asset demasiado brillante que tape el icono.

### 9. Stamp Pegó

- Asset id: `stamp_pego`
- File name: `stamp_pego.png`
- Size: `512x256`
- Transparent PNG: yes
- Where it appears: estado de pata ganadora en resolución y boleto.
- Style: sello grande verde, tinta corrida, palabra grande `PEGÓ`.
- Forbidden details: no texto adicional; no tipografía fina; no tilde ilegible.

### 10. Stamp Cayó

- Asset id: `stamp_cayo`
- File name: `stamp_cayo.png`
- Size: `512x256`
- Transparent PNG: yes
- Where it appears: estado de pata fallida en resolución y boleto.
- Style: sello grande rojo, golpe seco, palabra grande `CAYÓ`.
- Forbidden details: no gore; no texto adicional; no borde demasiado fino.

### 11. Stamp Rescate

- Asset id: `stamp_rescate`
- File name: `stamp_rescate.png`
- Size: `512x256`
- Transparent PNG: yes
- Where it appears: payout parcial de Boleto Sistema/Seguro.
- Style: sello dorado/amarillo con tinta gastada, palabra grande `RESCATE`.
- Forbidden details: no texto chico; no parecer premio total/jackpot.

### 12. Stamp Void

- Asset id: `stamp_void`
- File name: `stamp_void.png`
- Size: `512x256`
- Transparent PNG: yes
- Where it appears: pata anulada/void por cábala o VAR.
- Style: sello violeta/gris, distorsión CRT, palabra grande `VOID`.
- Forbidden details: no texto legal; no estilo documento bancario.

### 13. Event Goal

- Asset id: `event_goal`
- File name: `event_goal.png`
- Size: `256x256`
- Transparent PNG: yes
- Where it appears: Jugada Machine, evento de gol.
- Style: pelota entrando a arco simple, alto contraste, glow verde/dorado.
- Forbidden details: no escudos reales; no jugador realista; no texto.

### 14. Event Card

- Asset id: `event_card`
- File name: `event_card.png`
- Size: `256x256`
- Transparent PNG: yes
- Where it appears: Jugada Machine, amarilla/roja/tarjetas.
- Style: dos tarjetas chunky amarillo/rojo, silbato o destello opcional.
- Forbidden details: no árbitros reales; no texto; no icono demasiado fino.

### 15. Event VAR

- Asset id: `event_var`
- File name: `event_var.png`
- Size: `256x256`
- Transparent PNG: yes
- Where it appears: Jugada Machine, revisión VAR.
- Style: ojo/monitor CRT, líneas de scanline, violeta/verde, sensación de suspenso.
- Forbidden details: no marcas oficiales; no logos de VAR reales; no texto chico.

### 16. Event Late Goal

- Asset id: `event_late_goal`
- File name: `event_late_goal.png`
- Size: `256x256`
- Transparent PNG: yes
- Where it appears: Jugada Machine, gol después del 80.
- Style: reloj 90+, pelota/centro al área, rojo de alarma + dorado.
- Forbidden details: no texto largo; si incluye `90+`, debe ser enorme y legible.

### 17. Event Final

- Asset id: `event_final`
- File name: `event_final.png`
- Size: `256x256`
- Transparent PNG: yes
- Where it appears: Jugada Machine, pitazo final.
- Style: silbato grande, cinta/final stamp, CRT flash apagándose.
- Forbidden details: no texto chico; no icono deportivo genérico limpio.

### 18. Payout Coin Burst

- Asset id: `payout_coin_burst`
- File name: `payout_coin_burst.png`
- Size: `512x512`
- Transparent PNG: yes
- Where it appears: cascada de pago, cobro, jackpot y run won.
- Style: explosión de monedas doradas pixel-adjacent, chispas verdes, centro transparente para superponer números.
- Forbidden details: no monedas con símbolos reales; no billetes reales; no exceso de partículas que tape texto.

### 19. Boss Fecha Jefe

- Asset id: `boss_fecha_jefe`
- File name: `boss_fecha_jefe.png`
- Size: `1024x384`
- Transparent PNG: yes
- Where it appears: intro de Fecha 3 / boss date.
- Style: banner grande rojo/dorado, máquina temblando, luces de alarma, texto grande `FECHA JEFE`.
- Forbidden details: no texto secundario; no personajes; no clubes reales.

### 20. Boss Cierre Final

- Asset id: `boss_cierre_final`
- File name: `boss_cierre_final.png`
- Size: `1024x384`
- Transparent PNG: yes
- Where it appears: intro de Fecha 5 / final boss y recap final.
- Style: banner final oscuro, rojo advertencia, dorado gastado, CRT glitch, texto grande `CIERRE FINAL`.
- Forbidden details: no texto pequeño; no logos; no terror gore; no marcas reales.

## Entrega Esperada

- Archivos individuales, no sheets.
- PNG transparente cuando se indique `yes`.
- Sin fondos extra si el asset es overlay.
- Mantener nombres exactos de archivo.
- Revisar lectura a 50% y 25% de escala.
