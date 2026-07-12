# Pizarra — Roguelite Layer Report

## Qué cambió

La cábala dejó de ser una elección fija entre los mismos cuatro objetos. El pool ahora contiene seis cábalas y cada Fecha ofrece cuatro, elegidas por un stream determinista aislado. En 500 semillas aparecieron las 15 combinaciones posibles de cuatro objetos.

Cada definición declara ahora una familia y una orden de juego breve. La Agencia presenta primero ese rumbo y después el efecto exacto:

- **LA X MARCADA · Control:** abrí una ruta de Empate; mueve una ficha visible.
- **GUALICHO VISITANTE · Codicia:** cazá Visitantes difíciles; sube su valor.
- **PIZARRA VIEJA · Patrón:** armá Tridentes; lleva el patrón de x2 a x3.
- **BOLETO GRAPADO · Rescate:** cerrá patrones sin miedo; una falla conserva medio multiplicador.
- **PATA DE CONEJO · Constancia:** apilá Anclas; cada Ancla gana +6 visible.
- **DADO MUFA · Caos:** cazá Bombas; cada Bomba gana +6 visible.

La cábala equipada permanece identificada por familia y plan de juego en corona, socket, boleto y recap. Los mercados afectados muestran el valor nuevo y `CAMBIÓ`; el tablero emite el cambio exacto. Los dos objetos nuevos usan amuletos procedurales locales, sin nuevas dependencias ni assets externos.

## Identidad de build

Antes, las cuatro opciones aparecían siempre. X Marcada y Gualicho alteraban mercados concretos, Pizarra Vieja pedía un único patrón y Boleto Grapado sólo podía comprobarse después de fallar. La elección no producía descubrimiento entre corridas y la intención estratégica quedaba escondida dentro de la descripción.

Ahora la oferta incompleta crea ausencia y descubrimiento, mientras las seis familias cubren control, codicia, patrón, rescate, consistencia y caos. Pata de Conejo y Dado Mufa convierten directamente las etiquetas ANCLA/BOMBA ya aprendidas en dos builds opuestas.

## Auditoría y self-play

El primer gate falló: Pata de Conejo con +2 era visible pero cambió 0% de las elecciones óptimas. Se ajustó a +6 y se repitió la auditoría.

Resultado sobre 500 Fechas deterministas:

| Cábala | Oferta | Cambió la mejor Jugada | Mezcla característica |
|---|---:|---:|---|
| X Marcada | 66.2% | 100% | 33% segura / 48% media / 18% sorpresa |
| Gualicho | 69.8% | 100% | 33% / 48% / 19% |
| Pizarra Vieja | 67.2% | 100% | 33% / 67% / 0% |
| Boleto Grapado | 66.2% | 100% | 33% / 0% / 67% |
| Pata de Conejo | 66.0% | 100% | 56% / 44% / 0% |
| Dado Mufa | 64.6% | 100% | 0% / 0% / 100% |

El porcentaje mide un optimizador de información pública, no conducta humana ni garantía de balance. Es útil para detectar opciones que matemáticamente no desvían ninguna decisión.

En self-play, elegir Dado Mufa cambió inmediatamente Bombas de +20 a +26 en la Cartelera, actualizó el socket a `CAOS · CAZÁ BOMBAS` y dejó el efecto visible antes de seleccionar. La Agencia se mantuvo legible y sin overflow.

## Critic gate

- **¿Cambia decisiones?** Sí. Todas las cábalas desvían la construcción automatizada y cuatro muestran su influencia antes de bloquear.
- **¿Da más motivo para repetir?** Sí, moderadamente: 15 sets posibles y seis rumbos producen una pregunta distinta después de Jugada 1.
- **¿Quedan elecciones muertas?** No en la auditoría matemática. Boleto Grapado puede sentirse muerto si no ocurre exactamente una falla; Gualicho sigue siendo más dependiente de la Cartelera que las builds de rol.

## Problemas restantes

1. Una sola adquisición y dos Jugadas con build limitan cuánto puede madurar una identidad.
2. No existe memoria de descubrimientos entre Fechas; la variedad es de oferta, no metaprogresión.
3. Los amuletos procedurales de Pata de Conejo y Dado Mufa son deliberadamente placeholder frente a los cuatro objetos ilustrados.
