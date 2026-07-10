# ART_REQUESTS.md — Combinada Arcade

Este documento reemplaza cualquier intento de usar source sheets como spritesheets de runtime.

Regla base:

- Los source sheets actuales son moodboards y referencia visual.
- No recortar sheets salvo que el recorte sea 100% limpio.
- No pedir giant sheets.
- Pedir archivos individuales transparentes, listos para runtime.
- Preferir PNG transparente. SVG solo si viene limpio, editable y sin fondos pegados.
- Nada de clubes reales, logos reales, sponsors, marcas de apuestas ni escudos parecidos a clubes reales.

Estilo común:

- Arcade oscuro, máquina de apuestas maldita, fútbol ficticio.
- Pixel-adjacent, chunky, alto contraste.
- Legible a tamaño chico.
- Paleta limitada: negro/marrón, verde máquina, crema boleto, rojo alerta, amarillo dinero, verde éxito, rojo fallo, violeta mufa.
- Sin párrafos ni texto chico dentro del arte.

## Club Badges

Formato:

- 12 PNG transparentes individuales.
- Tamaño: 256x256 px.
- Safe area: dejar 16 px de margen interno.
- Nombre sugerido: `badge-<team-id>.png`.

Uso:

- MatchTile, fixture cartridge, recap, debug visual.
- Deben leerse a 48x48 px.

Equipos:

- Cerro Azul — `CAZ`
- Olimpo Norte — `OLN`
- Barrio Rojo — `BRO`
- Atlético Sajonia — `SAJ`
- Deportivo Ypacaraí — `YPA`
- Sportivo Ñandutí — `ÑAN`
- Defensores del Paraná — `DPA`
- General Mercado — `GME`
- 12 de Tacuarí — `TAC`
- Encarnación Ferro — `EFE`
- Club Central Sur — `CCS`
- Estrella de Luque — `EDL`

Notas:

- Escudos geométricos ficticios.
- Puede incluir código de 3 letras si sigue legible.
- Evitar referencias obvias a Cerro Porteño, Olimpia, Libertad, Guaraní, Luqueño, Nacional, Tacuary, Trinidense u otros clubes reales.
- Cada badge debe tener silueta distinta.

## Market Icons

Formato:

- PNG transparente individual.
- Tamaño: 96x96 px.
- Safe area: 8 px.
- Nombre sugerido: `market-<id>.png`.

Uso:

- Chips de mercado a 22-34 px.
- Boleto a 18-24 px.
- Resolución/Jugada Machine a 64 px.

Pedidos:

- `market-local` — casa/cancha local.
- `market-visitante` — micro, flecha o tribuna visitante.
- `market-empate` — dos flechas trabadas o X deportiva.
- `market-ambos` — dos arcos o dos pelotas.
- `market-over` — pelota subiendo / + goles.
- `market-under` — pelota bajando / menos goles.
- `market-tarjetas` — amarilla/roja bien claras.
- `market-80` — reloj 80+.
- `market-var` — ojo/pantalla VAR.
- `market-mufa` — amuleto quebrado.
- `market-seguro` — boleto con clip o escudo.
- `market-boss` — silbato/corona de fecha jefe.
- `market-cierre` — persiana/objetivo rojo.
- `market-saldo` — moneda.
- `market-boleto` — ticket térmico.
- `market-printer` — impresora térmica.
- `market-live` — CRT con línea.
- `market-final` — silbato final.

Notas:

- No depender solo de color; silueta clara.
- Sin texto largo dentro del ícono.

## Cábala Icons

Formato:

- PNG transparente individual.
- Tamaño: 128x128 px.
- Safe area: 10 px.
- Nombre sugerido: `cabala-<id>.png`.

Uso:

- Slots activos a 28-44 px.
- Shop a 70-96 px.
- Callouts a 48 px.

Pedidos prioritarios:

- `cabala-var-bendito` — ojo VAR con brillo sagrado.
- `cabala-santo-90-6` — estampita/reloj 90+.
- `cabala-ticket-manchado` — boleto con mancha violeta.
- `cabala-camisa-transpirada` — camiseta arrugada.
- `cabala-arbitro-protagonista` — silbato/tarjeta exagerada.
- `cabala-clasico-no-se-juega` — banderines rivales rotos.
- `cabala-radio-am` — radio vieja.
- `cabala-cancha-pesada` — pelota en barro/lluvia.
- `cabala-botines-prestados` — botines gastados.
- `cabala-moneda-pegada` — moneda con cinta.
- `cabala-billetera-cinta` — billetera remendada.
- `cabala-primo-sabe` — libreta con dato marcado.
- `cabala-silbato-torcido` — silbato doblado.
- `cabala-estampita-90` — vela/reloj.
- `cabala-boleto-grapado` — ticket con grampa.
- `cabala-bufanda-ascenso` — bufanda gastada.
- `cabala-ojo-var` — ojo de pantalla.
- `cabala-gualicho-visitante` — amuleto viajero.
- `cabala-vestuario` — percha/locker.

Notas:

- Deben funcionar como “objetos enchufados” en la máquina.
- Color de build puede venir por glow externo del runtime; el icono no necesita traer glow gigante.

## Stamps

Formato:

- PNG transparente individual.
- Tamaño: 256x128 px.
- Nombre sugerido: `stamp-<id>.png`.

Uso:

- Estados de patas en boleto.
- Resultado de resolución.
- Cábala activada.

Pedidos:

- `stamp-pendiente`
- `stamp-viva`
- `stamp-pego`
- `stamp-cayo`
- `stamp-void`
- `stamp-cabala-activada`
- `stamp-build-tarjetas`
- `stamp-build-var`
- `stamp-build-mufa`
- `stamp-build-localia`
- `stamp-build-sistema`
- `stamp-build-directo`
- `stamp-build-seguro`

Notas:

- Estilo sello de tinta, no cartel limpio.
- Texto grande, máximo 2 palabras.
- Variantes verdes, rojas, violetas y amarillas si hace falta.

## Boss Banners

Formato:

- PNG transparente individual.
- Tamaño: 1024x256 px.
- Safe area: 32 px.
- Nombre sugerido: `banner-<id>.png`.

Uso:

- Intro de fecha.
- Overlays de boss/final.

Pedidos:

- `banner-fecha-jefe`
- `banner-clasico-barrio`
- `banner-noche-var`
- `banner-cancha-pesada`
- `banner-cierre-final`
- `banner-la-casa-ofrece`

Notas:

- Deben leerse a pantalla completa y también a media escala.
- No incluir párrafos.
- Puede traer textura, bordes, cinta, luces o sellos.

## UI Panels

Formato:

- PNG transparente individual, preparado para 9-slice si aplica.
- Tamaños:
  - Panel chico: 256x128 px.
  - Panel medio: 512x256 px.
  - Panel ancho: 768x192 px.
  - CRT frame: 512x320 px.
  - Boleto paper: 768x160 px.
  - Lever: 160x256 px.
  - Warning bulb: 96x96 px.
  - Cábala socket: 128x128 px.

Uso:

- HUD.
- Máquina central.
- Boleto.
- CRT.
- Shop tray.
- Casa offer.

Pedidos:

- `ui-crt-frame`
- `ui-boleto-paper`
- `ui-ticket-printer`
- `ui-lever`
- `ui-cabala-socket-empty`
- `ui-cabala-socket-active`
- `ui-warning-bulb`
- `ui-phone`
- `ui-machine-panel`
- `ui-shop-pedestal`
- `ui-objective-meter`
- `ui-coin-burst`

Notas:

- No traer texto embebido salvo que sea parte obvia del objeto.
- Bordes fuertes y alto contraste.
- Deben tolerar tint/glow desde Phaser.

## Textures

Formato:

- PNG individual.
- Tamaño: 512x512 px.
- Seamless cuando sea superficie repetible.
- Alpha opcional según uso.

Uso:

- Ruido de papel.
- Metal de máquina.
- Vidrio CRT.
- Scratch/grime.
- Mufa glow.
- Partículas.

Pedidos:

- `texture-paper-noise` — crema, fibras suaves.
- `texture-crt-glass` — scanlines/curva sutil, alpha.
- `texture-machine-metal` — panel oscuro rayado.
- `texture-cabinet-scratches` — desgaste arcade.
- `texture-mufa-noise` — violeta irregular, alpha.
- `texture-warning-light` — radial glow amarillo/rojo.
- `texture-coin-spark` — chispas/monedas pequeñas.

Notas:

- Las texturas no deben tapar legibilidad.
- Mejor sutil que decorativo.

## Entrega Esperada

Estructura sugerida:

```text
public/assets/combinada/final/
  badges/
  markets/
  cabalas/
  stamps/
  banners/
  ui/
  textures/
```

Cada archivo debe ser individual y listo para cargar por manifest.
No entregar sheets gigantes como runtime final.
