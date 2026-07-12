# Pizarra — Game Feel Pass

## Objetivo

Este pase mejora jerarquía, legibilidad y respuesta física sin alterar las reglas deterministas de La Pizarra. La decisión activa debe dominar; la máquina no debe presentar Cartelera, Tele, boleto y patrones con el mismo peso todo el tiempo.

## Cambios de legibilidad

- La composición ahora cambia por fase. Durante el armado, Cartelera y boleto reciben más espacio y el CRT queda secundario. Durante la revelación, La Tele vuelve a expandirse y los laterales pierden brillo.
- Los cartuchos agrupan cada elección en tres lecturas rápidas: resultado y valor; rol y riesgo; aporte al patrón. Se eliminó la fila de valor duplicada y el rótulo redundante `ELEGIR`.
- Los nombres de equipo, resultados, valores, roles, patas, multiplicadores y estados principales crecieron. Los datos secundarios conservan menor contraste.
- El techo proyectado queda disponible al enfocar, pasar el puntero o fijar una selección; ya no ensucia las doce opciones simultáneamente.
- La Pizarra reemplazó el segundo socket de cábala por un contador funcional de patrones. Cada fila reúne progreso y estado en una sola línea.
- El boleto resume la cábala como objeto conectado, sin repetir su descripción larga. Su bandeja, patas y total tienen más presencia durante el armado.

## Salto de “interfaz” a “juego”

- La máquina usa una jerarquía de escena: mesa de armado, cámara de revelación, dilema de Cash Out y bóveda final son focos sucesivos, no paneles equivalentes.
- Los mercados reaccionan como teclas mecánicas: elevación breve, luz de borde, depresión y línea impresa en el boleto.
- El patrón activo recibe un barrido luminoso y un golpe de multiplicador. No hay brillo constante ni significado exclusivamente cromático.
- El Cash Out refuerza sus dos mitades como objetos rivales: oro para cerrar, mufa púrpura para aguantar, cifras mayores y palancas más pesadas.
- Se conservaron papel térmico, metal usado, vidrio CRT, ruido procedural y las cábalas físicas existentes. No se agregaron assets en este pase.

## Dopamina y game feel

- Toda selección dispara un estampado corto sobre la pata recién incorporada.
- Completar un patrón conserva el golpe de pantalla y ahora suma un barrido legible sobre la línea activada.
- Los resultados no-Perfecta golpean el marcador; la Perfecta mantiene su ráfaga de pago más fuerte.
- El socket de cábala gana un destello localizado cuando se activa.
- El desglose de resultado entra pata por pata, seguido por ecuación y total. El orden visual comunica causa y premio.
- Movimiento reducido elimina desplazamientos, golpes y transiciones, pero mantiene estados, sellos, texto y cifras finales.

## Nivel todavía provisional

- En 960×540, los datos secundarios de mercado siguen cerca del mínimo práctico; una futura dirección tipográfica propia ayudaría más que seguir agrandando dentro de cuatro cartuchos.
- El campo y los personajes de La Tele continúan siendo procedurales y abstractos.
- Las cábalas tienen buenos objetos individuales, pero el marco físico de oferta aún comparte demasiada geometría entre las cuatro opciones.

## Verificación visual

Se inspeccionaron en navegador el armado vacío, patrón activo, Tele/Cash Out y el viewport mínimo. La máquina ocupa el 16:9 disponible, no genera scroll y mantiene botones, boleto y Pizarra visibles. Las pruebas enfocadas de Pizarra y tensión Tele validaron además 1280×720, 1600×900 y 1920×1080.
