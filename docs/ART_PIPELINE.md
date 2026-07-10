# Art Pipeline

## Objetivo

El cuarto de Combinada arranca como graybox PS1: primitivas, texturas
procedurales chicas, luces parpadeantes y overlays CRT. El arte final se puede
reemplazar más adelante con assets low-poly hechos en Blender sin tocar el core
del juego.

Regla principal: el arte es presentación. Los IDs de interacción y la lógica de
corrida siguen viviendo fuera del mesh.

## Contrato Actual

Los interactables actuales son:

- `terminal`
- `printer`
- `crt`
- `phone`
- `shop`
- `door`
- `fixtureBoard`
- `altar`

Al reemplazar placeholders, cada asset debe mantener un punto de hit claro para
ese ID. Puede ser el mesh visible o un collider invisible simple, pero React y
el core no deben depender del nombre del objeto 3D.

## Blender Low-Poly Pass

1. Modelar cada objeto como silueta simple, con detalle grande y legible.
2. Mantener escala aproximada del graybox: el cuarto mide cerca de `6.2 x 3.2 x
5.6` unidades.
3. Aplicar transforms antes de exportar: `Ctrl+A > Rotation & Scale`.
4. Usar materiales por paleta, no texturas enormes.
5. Exportar como glTF/GLB 2.0.
6. Nombrar assets por función: `terminal.glb`, `ticket_printer.glb`,
   `red_phone.glb`, etc.
7. Mantener pivotes razonables: base del objeto o centro visual.

## Materiales

Para sostener el look PS1:

- Texturas de 32px a 256px como máximo para props chicos.
- Nearest filtering.
- Paleta limitada: verdes de terminal, ámbar sucio, rojo teléfono, madera
  oscura, pared gris verdosa.
- Roughness alto, metalness bajo salvo manijas o herrajes.
- Emissive solo donde comunica gameplay: terminal, CRT, altar, luces.

Evitar:

- Fotos o assets con copyright.
- Modelos de tiendas con estilo ajeno.
- Logos, marcas, clubes reales o UI parecida a casas de apuestas reales.
- Normal maps o postprocesos caros antes de que el loop esté balanceado.

## Reemplazo Técnico

Cuando se agreguen GLB:

- Crear un loader bajo `src/room` o `src/room/assets`.
- Mantener `RoomScene` como dueño del render, no del gameplay.
- Crear helpers de props, por ejemplo `createTerminalProp()` o
  `createPhoneProp()`.
- Registrar hit targets con el mismo `RoomInteractionId`.
- Dejar fallback a geometría procedural si un GLB falla.
- Medir draw calls antes y después.

## Presupuesto Inicial

Objetivo para el primer pase con assets:

- Menos de 50k triángulos en todo el cuarto.
- Menos de 40 draw calls.
- Texturas totales por debajo de 16 MB.
- Sin postprocesos pesados obligatorios.
- El juego debe seguir corriendo en desktop y móvil con el canvas pixelado.

## Export Checklist

Antes de meter un asset:

- Se ve claro desde la cámara fija.
- No tapa terminal, boleto, feed ni shop.
- Tiene silueta reconocible incluso en baja resolución.
- No rompe clicks del interactable.
- No introduce marcas, equipos, ligas, jugadores o UI copiada.
- Pesa lo bastante poco como para entrar al prototipo sin excusas.

## Próximo Paso Sugerido

Reemplazar primero estos tres:

1. Terminal central.
2. Ticket printer.
3. Red phone.

Son los objetos con más lectura de gameplay. El resto puede seguir como
placeholder hasta que el loop necesite más atmósfera.
