import { summarizeCabalaBuildTags } from "../../game/core/relics";
import { PALETTE } from "./theme";

import type {
  CabalaBuildTag,
  CabalaDefinition,
  CabalaRarity
} from "../../game/core/relics";

export interface CabalaBuildIdentityView {
  readonly label: string;
  readonly shortTag: string | null;
  readonly tag: CabalaBuildTag | null;
  readonly strength: number;
  readonly color: number;
}

export function buildCabalaIdentity(
  cabalas: readonly CabalaDefinition[]
): CabalaBuildIdentityView {
  const [topTag] = summarizeCabalaBuildTags(cabalas);

  if (!topTag) {
    return {
      label: "SIN BUILD",
      shortTag: null,
      tag: null,
      strength: 0,
      color: PALETTE.muted
    };
  }

  const shortTag = cabalaShortTag(topTag.tag);
  const labelTag = cabalaBuildLabel(topTag.tag);

  return {
    label:
      topTag.count >= 2
        ? `BUILD ${labelTag} ${romanBuildLevel(topTag.count)}`
        : `RUMBO: ${labelTag}`,
    shortTag,
    tag: topTag.tag,
    strength: Math.min(3, topTag.count),
    color: cabalaBuildColor(topTag.tag)
  };
}

export function cabalaBuildColor(tag: CabalaBuildTag | undefined): number {
  const colors: Record<string, number> = {
    localía: PALETTE.success,
    underdog: PALETTE.orange,
    tarjetas: PALETTE.money,
    goles: PALETTE.warning,
    under: PALETTE.crtGreen,
    VAR: PALETTE.mufa,
    "90+": PALETTE.money,
    mufa: PALETTE.mufa,
    economía: PALETTE.success,
    sistema: PALETTE.paper,
    directo: PALETTE.warning,
    seguro: PALETTE.paper
  };

  return colors[tag ?? ""] ?? PALETTE.muted;
}

export function cabalaRarityColor(rarity: CabalaRarity | undefined): number {
  const colors: Record<string, number> = {
    comun: PALETTE.paper,
    rara: PALETTE.crtGreen,
    epica: PALETTE.money,
    maldita: PALETTE.warning
  };

  return colors[rarity ?? ""] ?? PALETTE.muted;
}

export function cabalaShortTag(tag: CabalaBuildTag | undefined): string {
  switch (tag) {
    case "localía":
      return "LOC";
    case "underdog":
      return "UND";
    case "tarjetas":
      return "TARJ";
    case "goles":
      return "GOL";
    case "under":
      return "UNDER";
    case "VAR":
      return "VAR";
    case "90+":
      return "90+";
    case "mufa":
      return "MUFA";
    case "economía":
      return "ECO";
    case "sistema":
      return "SIS";
    case "directo":
      return "DIR";
    case "seguro":
      return "SEG";
    default:
      return "LIBRE";
  }
}

export function cabalaMarketHint(tag: CabalaBuildTag | undefined): string {
  switch (tag) {
    case "localía":
      return "Buscá: Local";
    case "underdog":
      return "Buscá: x2.40+";
    case "tarjetas":
      return "Buscá: Tarjetas";
    case "goles":
      return "Buscá: Goles";
    case "under":
      return "Buscá: Under";
    case "VAR":
      return "Buscá: raras";
    case "90+":
      return "Buscá: 80+";
    case "mufa":
      return "Buscá: mufa";
    case "economía":
      return "Buscá: saldo";
    case "sistema":
      return "Buscá: Sistema";
    case "directo":
      return "Buscá: Directo";
    case "seguro":
      return "Buscá: seguro";
    default:
      return "Buscá: pata clara";
  }
}

export function cabalaOneLineEffect(text: string): string {
  return text
    .replace(/\.$/, "")
    .replace(/^.*?:\s*/, "")
    .replace("local gana, empate, visitante gana", "1X2")
    .replace("SISTEMA recovery/partial", "Sistema parcial")
    .replace("gol después del 80", "80+")
    .replace("más de 4.5 tarjetas", "+4.5 tarj.")
    .replace("boletos", "bol.")
    .replace("tarjetas", "tarj.")
    .replace("pierna", "pata")
    .replace("shop", "Shop")
    .slice(0, 38);
}

function cabalaBuildLabel(tag: CabalaBuildTag): string {
  switch (tag) {
    case "localía":
      return "LOCALÍA";
    case "underdog":
      return "UNDERDOG";
    case "tarjetas":
      return "TARJETAS";
    case "goles":
      return "GOLES";
    case "under":
      return "UNDER";
    case "VAR":
      return "VAR";
    case "90+":
      return "90+";
    case "mufa":
      return "MUFA";
    case "economía":
      return "ECO";
    case "sistema":
      return "SISTEMA";
    case "directo":
      return "DIRECTO";
    case "seguro":
      return "SEGURO";
  }
}

function romanBuildLevel(count: number): string {
  if (count >= 4) {
    return "III";
  }

  return count >= 3 ? "II" : "I";
}
