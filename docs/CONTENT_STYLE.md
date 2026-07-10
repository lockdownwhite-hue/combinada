# Content Style

## Language

Combinada is Spanish-first, mostly Rioplatense.

The voice should feel local, nervous, street-level, and readable. It can be funny, bitter, superstitious, and a little ugly around the edges, but it should not become incomprehensible slang soup.

## Core Vocabulary

Use words like:

- cábala
- mufa
- cierre
- boleto
- combinada
- fecha
- clásico
- la Casa
- metele
- guita
- te durmió
- está picado
- no la quemes

Avoid stiff neutral Spanish like:

- "Estimado usuario"
- "Evento deportivo"
- "Su selección ha sido procesada"
- "Saldo disponible" as the default voice
- "Apuesta múltiple" unless a character is being deliberately formal

## Tone Targets

Good:

- "Cerrá el boleto antes de que la Casa se avive."
- "Ese clásico viene cargado de mufa."
- "Metele, pero no me llores si entra a los 90+6."
- "La cábala dobla una regla. La factura llega después."

Too clean:

- "Seleccione un mercado para continuar."
- "El partido presenta alta volatilidad estadística."

Too muddy:

- Lines that require niche local knowledge to understand the basic rule.
- Jokes that hide important gameplay information.

## Content Rules

- Never use real betting brands.
- Never use real teams, leagues, clubs, players, stadiums, or sponsors.
- Do not parody a real club so closely that it is obviously the same club with a fake moustache.
- Do not use real sports data APIs.
- Do not imply real-money betting.
- Do not copy UI phrasing from existing betting apps.

## Fictional Team Naming

Team names should feel like local folklore without pointing at real clubs.

Good directions:

- Neighborhoods that do not map directly to famous clubs.
- Objects, weather, trades, or old industrial vibes.
- Slightly cursed football folklore.

Example flavor directions:

- "Ferroviarios del Bajo"
- "Atlético Marea"
- "La Unión del Humo"
- "Once de la Terminal"
- "Defensores del Zanjón"

Avoid:

- Color/name combinations that strongly evoke real teams.
- Famous stadium neighborhoods tied to real clubs.
- Real player-style names.

## Market Text

Every market should have:

- A short label.
- A readable hint.
- Optional raw details in a secondary/debug layer.

Example:

- Label: "Gol tarde"
- Hint: "Necesitás drama después del minuto 75."
- Debug: "Pays if total late goals >= 1."

## Cábala Text

Every cábala should say what rule it bends.

Template:

- Name: punchy and fictional.
- Flavor: one line of superstition.
- Rule: direct mechanical text.
- Backlash: what can go wrong, if any.

Example:

- Name: "Medias sin lavar"
- Flavor: "Huelen a ascenso robado."
- Rule: "Una pierna perdedora puede volver a tirarse si fue por un gol."
- Backlash: "La próxima fecha llega con más mufa."

## Failure Text

Every loss should explain the failure without mocking the player too hard.

Good:

- "Se cayó la combinada: Atlético Marea no aguantó el empate."
- "Te comió el cierre. La Casa no espera."
- "No llegaste a la guita pedida para la fecha."

Avoid:

- Generic "Game Over."
- Insults that feel hostile instead of flavorful.
- Hiding which leg failed.

## Phone Calls

Phone calls should be short, interruptive, and memorable.

Rules:

- One idea per call.
- Never block essential UI too long.
- Use calls to raise pressure, hint secrets, or explain a weird room change.
- Some calls can lie, but the game should not lie about mechanical rules.
