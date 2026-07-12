# COMBINADA SPIKE 0.1 — CRITIC GATE

## Veredicto

**READY FOR HUMAN PLAYTEST.** El spike es estable, explica sus estados y ya contiene decisiones que cambian una corrida. La automatización alcanzó su límite: puede probar exactitud y rutas, pero no puede demostrar tensión, comprensión causal ni deseo de jugar otra vez.

## Evidencia y método

- 70 corridas completas por UI real con Playwright: 28 antes del ajuste, 14 de control y 28 de auditoría final.
- Siete políticas: Favoritos-heavy, balanced, Sorpresa-heavy, always Cash Out, never Cash Out, quota-aware Cash Out y random beginner.
- Reloj instantáneo; viewports 1280×720 y 960×540 alternados.
- Todas las corridas atravesaron Cartelera → Boleto → Tele → Cash Out/hold → liquidación → Agencia → cábala → Fecha 2 → cuota → reinicio.
- El registro final por corrida —semilla, selecciones, apuesta, cuota, resultados, Cash Out, ofertas, cábala, Saldo, cuota, reinicio, consola y softlock— está en `reports/SELFPLAY_FINAL.log` como `SELFPLAY_RESULT` JSON.
- 0 errores de consola, 0 softlocks, 100% de reinicios correctos y 100% de llegada a Agencia.

## Métricas finales — 28 corridas

| Estrategia | Corridas | Éxito cuota | Acepta Cash Out | Saldo final medio* |
|---|---:|---:|---:|---:|
| Favoritos-heavy | 4 | 25% | 50% | 63.25 |
| Balanced | 4 | 75% | 37.5% | 102.25 |
| Sorpresa-heavy | 4 | 75% | 50% | 34.00 |
| Always Cash Out | 4 | 50% | 100% | 49.25 |
| Never Cash Out | 4 | 0% | 0% | 72.00 |
| Quota-aware Cash Out | 4 | 75% | 50% | 36.00 |
| Random beginner | 4 | 25% | 37.5% | 61.00 |

\* En victorias es Saldo después de pagar la cuota; en derrotas, Saldo previo al pago. Promedio global: 59.68.

- Éxito global de cuota: **46.4%**.
- Aceptación de Cash Out: **46.4%**; oferta media: **11.86 Saldo**.
- Oferta / cobro posible: media 14.9%; mínimo 0.3%, P25 3.3%, mediana 7.6%, P75 21.5%, máximo 66.7%.
- Oferta menor que apuesta: 60.7%; oferta superior a 50% del cobro posible: 5.4%.
- Hold: 3 aciertos de 30 decisiones (10%).
- Cábala activada: 57.1%; cambió selección o cobro de Fecha 2: 75%.
- Elección de cábala: La X Marcada 9, Contra la Pizarra 6, Pulso Firme 5, Borde Rojo 5, Comprobante Sellado 3. Tiza Blanca no apareció como elección preferida en esta muestra.
- Duración automatizada modelada: 60.75 s a x1 y 30.75 s a x2, sin tiempo humano de deliberación.
- Pérdida más común: `No terminó empatado` (24), seguida por `El local no ganó` (19) y `El visitante no ganó` (7).
- No hubo selección universal. Los conteos más altos fueron Fixture 1 Local (26), Fixture 1 X (22) y Fixture 2 Visitante (21). La X es el riesgo estratégico más visible.

## Antes / después

Único ajuste de producto: **Cuota Final 95 → 100**. Con Saldo inicial 100, la cuota 95 permitía perder valor, terminar exactamente en 95 y aun mostrar `NIVEL SUPERADO`; era un P1 de integridad del objetivo. No se tocaron resultados, Cash Out, apuestas ni cábalas.

| Métrica | Antes, 28 | Después, 28 |
|---|---:|---:|
| Éxito de cuota | 50.0% | 46.4% |
| Aceptación Cash Out | 51.8% | 46.4% |
| Oferta / cobro posible | 14.9% | 14.9% |
| Oferta media | 11.84 | 11.86 |

El cociente de oferta no cambió. El contexto de cuota sí cambió decisiones: una ruta quota-aware dejó de cobrar 7 al comprobar que 97 ya no alcanzaba y sostuvo por 45; una ruta always-cashout que cerraba en 95 dejó correctamente de superar el nivel. El grabador también corrigió cómo comparaba la selección base de Fecha 2, por lo que el delta agregado debe leerse como evidencia direccional, no como experimento económico aislado.

## Auditoría de comprensión

1. **Siguiente acción:** obvia; el riel inferior mantiene una sola instrucción y un primario dominante.
2. **Boleto:** permanece visible, físico y reconciliable desde selección hasta recap.
3. **Patas:** resultado elegido, score, estado y necesidad están en DOM y se explican sin color.
4. **Evento actual:** domina el centro de Tele con minuto, tipo, partido, score y consecuencia.
5. **Cash Out:** la comparación Saldo/cuota hace legible el costo de cerrar frente al upside.
6. **Cábala:** relevancia pre-pick, disparo y cambio numérico son visibles; 75% cambió decisión o pago.
7. **Payout:** la cascada comunica causa y monto; la satisfacción emocional aún requiere humanos y audio real.
8. **Resultado:** recap por pata más ledger responde qué falló y cuánto se acreditó.
9. **Identidad:** ninguna fase parece software de oficina; Cartelera, boleto, CRT y Agencia comparten terminal.
10. **Competencia visual:** no se observó clipping severo. El HUD a 960×540 es denso, pero no desplaza la decisión.

## Crítica

**Parte más fuerte:** el boleto como objeto persistente. Une lectura, autoría, riesgo, seguimiento y liquidación; los números cierran exactamente y las pérdidas nombran la pata decisiva.

**Parte más débil:** la profundidad estratégica comprobable. Fuerza/Racha/Localía y las cábalas generan señales, pero la muestra es demasiado pequeña para distinguir lectura experta de suerte. Las políticas de Sorpresas y balanced superaron a random, aunque con sólo cuatro corridas por política.

**¿La Tele sigue siendo tiempo muerto?** No en términos de información: cada evento altera o reafirma una condición visible. Puede seguir sintiéndose predeterminada durante ~30 s; sólo un humano puede juzgar si el ritmo convierte espera en suspenso.

**¿Cash Out es un gimmick?** No: cambió decisiones de cuota y always-cashout ganó 50% donde never-cashout ganó 0%. Pero la mediana de 7.6% del cobro posible y 60.7% de ofertas bajo la apuesta dejan demasiadas decisiones fáciles de aguantar. Subir un mínimo arbitrario sería valor gratis; requiere diseño y prueba humana, no un parche nocturno.

**¿Una cábala alcanza para variar?** Alcanza para probar legibilidad y cambio de regla: 57.1% disparó y 75% alteró selección o pago. No alcanza para sostener replay prolongado. La X Marcada fue la más elegida (32.1%), sin ser universal.

**¿Existe “una más”?** Hay una promesa real: corridas cortas, resultado rápido, cuota clara y un objeto que cambia Fecha 2. Todavía no hay evidencia humana de que la lectura pre-partido y la Tele creen aprendizaje acumulativo suficiente.

## Cinco bloqueadores para avanzar más allá de playtest

1. Validar con humanos si Fuerza, Racha y Localía producen decisiones explicables, no sólo selección de la etiqueta `Favorito`.
2. Confirmar que los ~30 s de Tele se sienten tensos y no como espera de una verdad ya decidida.
3. Revisar Cash Out: demasiadas ofertas son pequeñas, pero elevarlas sin nueva evidencia puede convertirlo en dinero gratis.
4. Confirmar que una sola cábala crea adaptación recordable; la muestra favoreció La X Marcada y nunca prefirió Tiza Blanca.
5. Investigar si la frecuencia de pérdidas por Empate enseña criterio o simplemente enseña a evitar X.

## Decisión de gate

Continuar con **playtest humano dirigido**, no con nuevas features. El loop es técnicamente confiable, comprensible y suficientemente prometedor para observar jugadores; todavía no justifica expansión de contenido ni progresión.
