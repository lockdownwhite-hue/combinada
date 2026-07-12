# COMBINADA — Pizarra Visual Rebase

> **Nota de balance:** la dirección visual de este documento sigue vigente, pero sus cantidades de fixtures, valores y multiplicadores fueron reemplazadas por [PIZARRA_DECISION_REBALANCE_REPORT.md](./PIZARRA_DECISION_REBALANCE_REPORT.md).

Fecha: 2026-07-10  
Estado: vertical slice jugable; Pizarra es el modo por defecto y Classic sigue disponible con `?mode=classic`.

## Dirección visual seleccionada

Se compararon tres conceptos originales para la misma pantalla:

1. **Cursed arcade machine**: cartuchos, CRT, boleto, Pizarra y socket integrados en un gabinete físico.
2. **Retro television betting desk**: mejor presencia de transmisión, pero demasiada semejanza con una mesa de apuestas.
3. **Occult football analysis table**: identidad fuerte, aunque menos inmediata para leer cinco partidos y tres selecciones.

Se eligió **cursed arcade machine**. Es la dirección que mejor convierte reglas abstractas en objetos: la Cartelera es un banco de cartuchos, las selecciones entran en una bandeja térmica, los patrones viven en una placa iluminada y la cábala ocupa un socket real. El gabinete usa metal marrón gastado, papel crema, oro sucio, fósforo verde, rojo de falla y púrpura de mufa. La composición mantiene una sola máquina 16:9 en vez de una colección de paneles equivalentes.

## Decisión de renderer

Se añadió **PixiJS 8** solamente para La Tele y la atmósfera read-only. Svelte y el DOM conservan todos los nombres, probabilidades, valores, reglas, estados, botones y resultados críticos.

El renderer recibe una proyección pública saneada: fase, pata activa, resultados ya revelados, highlight y progreso. No recibe selecciones futuras, plan completo, fórmula de score ni comandos. Renderiza a una referencia interna de 1280×720, sin ticker autónomo, con resolución limitada a 1 y repintado explícito. Esto permite pitch 2.5D, cámara, balón, marcadores, iluminación, partículas, CRT y dithering sin convertir Canvas en autoridad de juego.

Durante Cash Out la escena fuerza `idle`; el highlight de la tercera pata no puede filtrarse desde el plan privado.

## Loop implementado

Una Fecha contiene cinco fixtures y exactamente tres Jugadas:

1. leer seis fichas visibles por partido;
2. elegir tres outcomes de fixtures distintos;
3. completar y bloquear un patrón principal;
4. revelar cada pata durante 3 segundos a x1, con un golpe de resultado de 720 ms;
5. tras dos aciertos, cobrar los valores bancados o perseguir la Perfecta;
6. ver score parcial, patrón roto/activo/grapado y total;
7. después de Jugada 1, equipar una de cuatro cábalas;
8. cerrar la Fecha tras Jugada 3 contra un objetivo visible de 120.

Velocidades x1/x2/x4 modifican exclusivamente el reloj de presentación. El modo instantáneo usa las mismas transiciones sin esperar. Los aciertos parciales conservan su valor; Pizarra no hereda el all-or-nothing del modo Classic.

## Probabilidad, valor y patrones

Cada outcome tiene entre una y cuatro fichas; los tres outcomes suman siempre seis. La tabla central es:

| Fichas | Riesgo | Valor |
|---:|---|---:|
| 4 | Segura | 4 |
| 3 | Segura | 6 |
| 2 | Media | 9 |
| 1 | Sorpresa | 14 |

El score natural es `suma de valores acertados × patrón activo × Perfecta`. Perfecta multiplica x2. Con fallas, cada acierto sigue sumando y el patrón normalmente se rompe.

Patrones y prioridad explícita:

- **FORTÍN**: dos o más Local, x1.5.
- **TRIDENTE**: Local + X + Visitante, x3.
- **ESCALERA DE CUOTA**: segura + media + riesgo, x3.
- **CONTRA LA CASA**: dos o más Sorpresa, x3.5.
- **MUFA TOTAL**: tres Sorpresa, x6.

Si coinciden varios, gana la prioridad `MUFA > Contra > Escalera > Tridente > Fortín`. Todas las filas permanecen visibles y muestran requisito, progreso, multiplicador y estado; las completadas no principales dicen `COMPLETO`.

## Cábala demo

Hay un socket y cuatro objetos, todos data-driven, serializables y deterministas:

- **LA X MARCADA** transfiere una ficha visible a la X más débil. El cartucho muestra rueda y valor antes/después.
- **GUALICHO VISITANTE** suma +8 de valor a Visitante con una o dos fichas.
- **PIZARRA VIEJA** eleva TRIDENTE de x3 a x4.
- **BOLETO GRAPADO** conserva la mitad del multiplicador con exactamente una falla. Para FORTÍN usa un piso declarado x1.25, evitando un trigger sin valor.

La generación garantiza un objetivo legal para las dos cábalas que modifican Cartelera. Cada aplicación deja mensaje persistente, marca el elemento afectado y reaparece en boleto, socket y desglose de score cuando corresponde.

## Assets y procedencia

Los tres conceptos y cuatro amuletos fueron generados con ImageGen de OpenAI para esta tarea, sin imágenes de referencia, clubes, marcas, jugadores ni logos reales. Los prompts, dimensiones y rutas están en `public/assets/pizarra/manifest.json`.

Assets runtime, uno por archivo y con alpha, 512×512:

- `charms/la-x-marcada.png`
- `charms/gualicho-visitante.png`
- `charms/pizarra-vieja.png`
- `charms/boleto-grapado.png`

Los fondos cromáticos intermedios fueron eliminados después del keying. Los tres conceptos 1672×941 permanecen como referencias no-runtime. El resto de la máquina usa CSS y gráficos procedurales de Pixi.

## Performance y accesibilidad

- Sin scroll primario ni overflow horizontal a 1280×720, 1600×900 y 1920×1080.
- Canvas sin input y marcado decorativo; DOM semántico duplica toda información crítica.
- Botones de outcome usan `aria-pressed`; Cash Out, cábala, velocidades y replay son botones reales.
- Focus visible y ruta crítica por teclado.
- Reduced motion elimina sacudidas y grandes transiciones, pero conserva sellos y cambios de texto.
- Audio procedural se desbloquea después de interacción y mantiene mute/bajo/alto.

## Hallazgos de playtest

Una corrida manual completa por UI mostró el cambio de estrategia buscado: tras dos Jugadas pobres (15 puntos), una tercera selección MUFA TOTAL expuso una Perfecta potencial de 504 y convirtió el último armado en una decisión de remontada, no en “elegir todo lo seguro”.

La semilla QA `pizarra-qa-4` produce un TRIDENTE legible: Cash Out 18 frente a Perfecta 192. `pizarra-grapado-0` produce una falla en FORTÍN y demuestra el rescate x1.25. Un fuzz de dominio de 1.000 combinaciones de seed/cábala completó tres Jugadas con score exactamente reconciliado, sin dobles créditos ni fallas de fase.

La Tele mejoró al mostrar un solo highlight dominante y un sello intermedio `PEGÓ/CAYÓ` antes de avanzar. El boleto conserva las otras patas como lámparas físicas. La placa final integra objetivo, tres Jugadas, cábala y replay dentro del mismo objeto.

La respuesta provisional a la pregunta de éxito es **sí**: después de dos Jugadas se entiende que el objetivo no es adivinar fútbol, sino fabricar una combinación que compense probabilidad, valor, patrón y cábala. La tercera Jugada ofrece una razón visible para construir distinto.

## Verificación

- `npm run check`: 0 errores, 0 warnings.
- `npm run test`: 12 archivos, 98 tests verdes.
- `npm run test:e2e`: 29/29 tests verdes, incluidos Classic, tres viewports y las siete capturas finales.
- `npm run build`: producción Vite correcta; 863 módulos transformados en 539 ms.
- Fuzz de dominio adicional: 1.000 combinaciones deterministas reconciliadas.

## Riesgos restantes

1. **Balance de largo plazo**: el objetivo 120 funciona en el slice y en seeds QA, pero necesita más partidas humanas antes de convertirse en economía de campaña.
2. **Variedad audiovisual**: los ocho highlights de marcadores top-down ya leen como escena de juego, pero todavía comparten geometría y audio procedural de placeholder.
3. **Descubrimiento**: cuatro ofertas fijas prueban decisiones de build; rareza, rotación y adquisición futura deben diseñarse sin tapar la claridad lograda.
