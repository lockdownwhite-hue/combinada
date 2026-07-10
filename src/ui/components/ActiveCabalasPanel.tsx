import {
  describeCabalaBuildLabels,
  describeCabalaEffects,
  summarizeCabalaBuildTags
} from "../../game/core/relics";

import type { CabalaDefinition } from "../../game/core/relics";

interface ActiveCabalasPanelProps {
  readonly cabalas: readonly CabalaDefinition[];
  readonly compact?: boolean;
}

export function ActiveCabalasPanel({
  cabalas,
  compact = false
}: ActiveCabalasPanelProps) {
  const effectLines = describeCabalaEffects(cabalas);
  const buildLabels = describeCabalaBuildLabels(cabalas);
  const buildTags = summarizeCabalaBuildTags(cabalas);
  const primaryBuildTag = buildTags[0]?.tag;

  return (
    <section
      className="panel cabala-impact-panel"
      aria-labelledby={compact ? "cabala-impact-compact" : "cabala-impact"}
    >
      <h2 id={compact ? "cabala-impact-compact" : "cabala-impact"}>
        Cábalas activas
      </h2>

      {cabalas.length === 0 ? (
        <p className="muted">
          El cajón está quieto. Comprá una cábala y equipala para doblar reglas.
        </p>
      ) : (
        <>
          {buildLabels.length > 0 ? (
            <div className="build-label-row" aria-label="Identidad de build">
              {buildLabels.map((label) => (
                <span className="build-label-chip" key={label}>
                  {label}
                </span>
              ))}
            </div>
          ) : null}
          {primaryBuildTag ? (
            <p className="build-nudge">
              {buildLabels[0] ??
                `Tu cábala empuja mercados de ${formatBuildTag(
                  primaryBuildTag
                )}.`}
            </p>
          ) : null}
          <div className="build-tag-row" aria-label="Tags activos">
            {buildTags.map((entry) => (
              <span className="build-tag-chip" key={entry.tag}>
                {entry.tag} x{entry.count}
              </span>
            ))}
          </div>
          <div className="active-cabala-list">
            {cabalas.map((cabala) => (
              <article className="active-cabala-chip" key={cabala.id}>
                <strong>{cabala.name}</strong>
                <span>
                  {formatCabalaRarity(cabala.rarity)} ·{" "}
                  {formatCabalaCategory(cabala.category)}
                </span>
                <small>{cabala.buildTags.join(" / ")}</small>
              </article>
            ))}
          </div>
          <ul className="plain-list cabala-effect-list">
            {effectLines.slice(0, compact ? 3 : 8).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function formatBuildTag(tag: string): string {
  return tag === "90+" ? "cierre tardío" : tag;
}

function formatCabalaRarity(rarity: string): string {
  return (
    {
      comun: "común",
      rara: "rara",
      epica: "épica",
      maldita: "maldita"
    }[rarity] ?? rarity
  );
}

function formatCabalaCategory(category: string): string {
  return (
    {
      underdog: "underdog",
      tarjetas: "tarjetas",
      under_over_goles: "goles",
      var: "VAR",
      late_goal: "90+",
      localia: "localía",
      mufa: "mufa",
      ticket_insurance: "seguro",
      economy_shop: "economía"
    }[category] ?? category
  );
}
