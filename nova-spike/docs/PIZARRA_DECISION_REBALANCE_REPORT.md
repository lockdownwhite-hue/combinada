# Pizarra Decision Rebalance

## Veredicto corto

La decisión es materialmente mejor. La Cartelera ya no permite armar una Jugada con tres opciones realmente seguras y esperar que el patrón más rentable aparezca gratis. Cada tecla explica frecuencia, premio, rol y efecto sobre el patrón; el boleto muestra la mezcla elegida, su techo y el ritmo que necesita la Fecha.

Todavía no es un equilibrio final. La simulación identifica a Escalera de Cuota como el patrón de valor dominante y la Sorpresa sigue siendo emocionalmente difícil de evaluar en solo tres Jugadas.

## Por qué antes dominaba SEGURA

La tabla anterior hacía que 3/6 y 4/6 fueran SEGURA, mientras que la Sorpresa tenía el peor aporte esperado individual. TRIDENTE x3 podía completarse con tres mercados seguros. En 3.000 seeds, el optimizador público elegía 83,3% patas seguras y TRIDENTE en 99,8% de las Jugadas. La interfaz reforzaba el sesgo: verde para SEGURA, rojo para SORPRESA y el efecto del patrón separado de la tecla que lo activaba.

## Economía nueva

Cada rueda conserva seis fichas. La Fecha muestra cuatro cartuchos construidos con una receta determinista: dos favoritos 4/1/1, un partido abierto 3/2/1 y un partido parejo 2/2/2. Eso produce exactamente 2 SEGURA, 5 MEDIA y 5 SORPRESA en cada tablero.

| Fichas | Clase | Rol | Si pega |
|---:|---|---|---:|
| 4/6 | SEGURA | ANCLA · estabiliza | +4 |
| 3/6 | MEDIA | NEXO · conecta | +7 |
| 2/6 | MEDIA | NEXO · conecta | +12 |
| 1/6 | SORPRESA | BOMBA · explota | +20 |

- SEGURA reduce la frecuencia de cero, pero su techo es bajo.
- MEDIA mejora el aporte por pata y conecta patrones sin exigir el extremo de una Bomba.
- SORPRESA compra una cola de premios enorme a cambio de muchos boletos vacíos.
- Los aciertos parciales siguen sumando su valor impreso. El multiplicador y Perfecta x2 exigen las tres patas, salvo Boleto Grapado.

El objetivo de Fecha baja a 100. Los multiplicadores son FORTÍN x1.5, TRIDENTE x2, ESCALERA x3, CONTRA LA CASA x5 y MUFA TOTAL x12. TRIDENTE ahora exige Local + X + Visitante y un máximo de un ANCLA: evita que dos seguras cobren el patrón de diversidad sin pagar riesgo.

## Qué entiende el jugador

Cada resultado muestra en el mismo control:

- `SEGURA/MEDIA/SORPRESA · n/6`;
- `ANCLA/NEXO/BOMBA` y su verbo;
- `SI PEGA +N`;
- el patrón que avanza o `ENCIENDE ...`;
- al completar la tercera pata, el techo y si cubre el ritmo requerido.

La Pizarra dice exactamente qué falta (`FALTA VISITANTE`, `CAMBIÁ 1 ANCLA`) y marca rutas cerradas. El boleto resume la identidad (`1 ANCLA · 1 NEXO · 1 BOMBA`), compara el techo Perfecta contra el ritmo de la Fecha y hace visible el costo de ignorar patrones.

Una derrota ya no contradice la etiqueta de riesgo: `SEGURA 4/6 · SALIÓ X · HABÍA 2 FICHAS EN CONTRA` explica que era frecuente, no garantizada. SORPRESA usa violeta mufa; rojo queda reservado para una falla real.

## Auditoría determinista

`npm run audit:pizarra-decision` resolvió 45.000 Jugadas: 3.000 tableros × 3 Jugadas × 5 estrategias.

| Línea | Media | Cero | Perfecta | P99 | Máximo | Cuota 100 |
|---|---:|---:|---:|---:|---:|---:|
| Segura | 12,82 | 5,46% | 22,09% | 45 | 45 | 1,13% |
| Media/valor | 13,78 | 15,33% | 7,29% | 112 | 112 | 7,10% |
| Sorpresa | 17,45 | 57,68% | 0,53% | 40 | 1.440 | 2,10% |
| Aleatoria | 14,44 | 30,30% | 3,43% | 216 | 520 | 5,63% |
| Lee patrones | 18,11 | 13,82% | 5,47% | 186 | 186 | 15,43% |

La estrategia de patrón elige 33,3% ANCLA, 33,3% NEXO y 33,3% BOMBA. Sus siete puertas de control pasan: identidad, orden de volatilidad, frecuencia de Perfecta, techo de riesgo, ventaja sobre azar, activación real de patrones y coherencia con la matemática pública.

## Tests añadidos

- Proyección pública sin verdad oculta.
- Roles, aporte visible, reemplazo de fixture y composición exacta del tablero.
- Progreso/cierre de patrón y límite de ANCLAS de TRIDENTE.
- Techo y ritmo en boleto.
- Explicación determinista de una SEGURA fallida.
- Playwright: roles visibles, Escalera por teclado, reemplazo/corrección, boleto y overflow.

## Riesgos restantes

1. El optimizador público ahora converge a ESCALERA, no a “todas seguras”. Es una mejora sustancial, pero puede convertirse en el siguiente piloto automático si las cábalas no cambian la ruta óptima entre Jugadas.
2. MUFA TOTAL tiene una cola extrema: media alta por jackpots raros, pero solo 2,10% de Fechas llega a 100 con la estrategia de tres Bombas. Hace falta playtest humano para saber si el premio compensa la frustración percibida.
3. Cuatro cartuchos mejoran legibilidad, pero reducen variedad combinatoria. El próximo paso de diseño debe profundizar decisiones contextuales, no volver a agregar información plana.
