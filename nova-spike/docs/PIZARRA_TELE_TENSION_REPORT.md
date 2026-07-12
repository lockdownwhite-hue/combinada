# Pizarra — Tele y tensión

## Veredicto corto

La Tele ahora comunica una Jugada, no solo un resultado. El foco cambia físicamente a la pata activa, la acción atraviesa cuatro beats legibles y el boleto conserva un estado vivo de las tres patas. Cash Out dejó de ser una opción dominada: compra puntos garantizados por encima de lo que la Jugada conservaría si la última pata falla.

## Por qué faltaba tensión

- La misma placa de evento permanecía durante casi toda la animación.
- Las tres patas tenían idéntica duración; la última no construía un clímax mayor.
- Cartelera, Tele y Pizarra conservaban el mismo peso visual durante la resolución.
- El jugador debía reconstruir desde el boleto qué pata estaba activa y qué necesitaba.
- Cash Out ofrecía exactamente la suma de las dos patas acertadas. Como una derrota en la tercera conserva esa misma suma, cobrar no aportaba protección y renunciaba a toda la Perfecta: era una decisión estrictamente peor.

## Cambios en La Tele

Cada pata recorre una secuencia centralizada e independiente del resultado:

1. `ENCUADRE` — la señal toma el partido;
2. `ATAQUE` — aparece la jugada de fútbol;
3. `PELIGRO` — cámara, luz y objetivo concentran la amenaza;
4. `DEFINICIÓN` — la acción se congela cerca del desenlace antes del sello.

Las duraciones x1 son 2,6 s, 3,0 s y 3,8 s. La tercera pata recibe el mayor buildup; x2 y x4 solo cambian tiempo. El reloj instantáneo sigue resolviendo exactamente la misma verdad.

Durante la resolución, el centro pasa de 31,5% a 47% de la mesa y los módulos laterales se atenúan. Una tira de transmisión muestra para cada pata:

- partido;
- `NECESITA LOCAL/X/VISITANTE`;
- `EN JUEGO`, `ESPERA`, `BANCADA +N` o `CAYÓ`.

La placa principal declara el foco, el requisito, el valor y el estado de momentum: `UNA BANCADA · FALTAN DOS`, `DOS BANCADAS · TODO EN ESTA PATA` o `PATRÓN ROTO · CADA ACIERTO SUMA`.

Pixi ahora usa movimiento escalonado, zoom de presión, anillos de definición y marcas de peligro. El DOM conserva toda la información crítica. Reduced motion elimina cámara y temblor, pero mantiene beats, texto y sellos.

El audio procedural agrega un pulso breve al entrar en `DEFINICIÓN`; peligro, VAR, acierto y falla mantienen cues separados y con cooldown.

## Cambios en Cash Out

La oferta usa solo estado público:

```text
piso si falla
+ (techo Perfecta - piso) × probabilidad visible última pata × 0,58
```

Se redondea hacia abajo, usa 68% del retorno completo como cap normal y respeta siempre un piso público que pudiera ser mayor; tampoco alcanza el techo completo. No recibe plan futuro, resultado oculto ni información de rendimiento. Boleto Grapado eleva el piso antes de cotizar porque su protección ya es pública.

El diálogo compara consecuencias, no valor esperado:

- `COBRAR Y CERRAR`: oferta, piso de derrota, puntos de seguridad comprados y estado de objetivo;
- `AGUANTAR`: resultado si falla, techo si pega, patrón/Perfecta y puntos adicionales perseguidos.

En la semilla QA `decision-e2e-5`, la comparación queda:

- falla al aguantar: 16;
- cobrar: 35;
- seguridad comprada: +19;
- Perfecta: 216;
- upside sacrificado al cobrar: 181.

El resumen de una Jugada cobrada explica `PISO + FUTURO VENDIDO = COBRADO`, evitando que el premio parezca arbitrario.

## ¿Crea un dilema mejor?

Sí. Cobrar ahora tiene una ventaja concreta y visible, mientras aguantar conserva una diferencia grande y emocional. La decisión sigue ocurriendo solo después de dos aciertos y antes de revelar la tercera pata; no interrumpe Jugadas ya dañadas ni consulta el futuro.

Playwright verificó el recorrido de beats, foco de pata, comparación aritmética, cobro exacto, ruta de Perfecta y encaje a 1280×720 y 960×540.

## Debilidades restantes

1. Los highlights siguen viniendo de un vocabulario pequeño; después de muchas Fechas puede aparecer repetición audiovisual.
2. Los factores 0,58 y 0,68 son tuning provisional. Hace falta playtest humano para comprobar tasas reales de `COBRAR` por clase de última pata.
3. La Tele ya domina visualmente, pero todavía dramatiza una jugada cerrada de pocos segundos; no produce historias largas o remontadas entre eventos múltiples.
