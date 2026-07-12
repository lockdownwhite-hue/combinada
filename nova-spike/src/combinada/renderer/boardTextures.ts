import type { CombinadaView } from '../app/view';

const BG = '#08110f';
const PANEL = '#101d1a';
const INK = '#e8eee5';
const MUTED = '#83958b';
const LIVE = '#9cf06a';
const MONEY = '#efc85b';

function reset(canvas: HTMLCanvasElement, title: string, accent: string): CanvasRenderingContext2D {
  const context = canvas.getContext('2d')!;
  context.imageSmoothingEnabled = false;
  context.fillStyle = BG;
  context.fillRect(0, 0, canvas.width, canvas.height);
  for (let y = 0; y < canvas.height; y += 4) {
    context.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,.025)' : 'rgba(0,0,0,.035)';
    context.fillRect(0, y, canvas.width, 2);
  }
  context.fillStyle = accent;
  context.fillRect(0, 0, canvas.width, 18);
  context.fillRect(0, 108, canvas.width, 5);
  context.font = '700 48px monospace';
  context.fillStyle = INK;
  context.fillText(title, 30, 78);
  return context;
}

function fitText(context: CanvasRenderingContext2D, value: string, x: number, y: number, maxWidth: number): void {
  let text = value;
  while (text.length > 3 && context.measureText(text).width > maxWidth) text = `${text.slice(0, -2)}…`;
  context.fillText(text, x, y);
}

export function paintMarketValues(canvas: HTMLCanvasElement, view: CombinadaView): void {
  const context = reset(canvas, 'MARKET VALUES', LIVE);
  for (const [reelIndex, reel] of view.reels.entries()) {
    const headingY = 140 + reelIndex * 294;
    context.font = '700 24px monospace';
    context.fillStyle = LIVE;
    context.fillText(reel.label, 30, headingY);
    context.fillStyle = MONEY;
    context.textAlign = 'right';
    context.fillText(`MARKET ×${reel.marketMultiplier}`, canvas.width - 30, headingY);
    context.textAlign = 'left';
    for (const [choiceIndex, choice] of reel.choices.entries()) {
      const y = headingY + 39 + choiceIndex * 79;
      context.fillStyle = choice.selected ? '#1b3727' : PANEL;
      context.fillRect(22, y - 16, canvas.width - 44, 70);
      context.fillStyle = choice.selected ? LIVE : INK;
      context.font = '700 27px monospace';
      context.fillText(choice.label, 38, y + 12);
      for (let token = 0; token < reel.totalTokens; token += 1) {
        context.fillStyle = token < choice.tokens ? (choice.selected ? LIVE : '#d8e3dc') : '#2c3a35';
        context.fillRect(250 + token * 30, y - 4, 18, 18);
      }
      context.fillStyle = MONEY;
      context.textAlign = 'right';
      context.fillText(`${choice.value * reel.marketMultiplier} CASH`, canvas.width - 38, y + 12);
      context.textAlign = 'left';
      const state = choice.changes.at(-1) ?? 'NO MODIFIER';
      context.fillStyle = choice.changes.length ? LIVE : MUTED;
      context.font = '700 17px monospace';
      fitText(context, state.toUpperCase(), 38, y + 40, canvas.width - 76);
    }
  }
}

export function paintParlayLines(canvas: HTMLCanvasElement, view: CombinadaView): void {
  const context = reset(canvas, 'PARLAY LINES', MONEY);
  context.font = '700 20px monospace';
  context.fillStyle = MUTED;
  context.fillText(`PERFECT ONLY   BASE ×3   GLOBAL ×${view.globalParlayMultiplier}`, 30, 142);
  for (const [index, line] of view.parlayLines.entries()) {
    const y = 188 + index * 148;
    context.fillStyle = line.complete ? '#3a3215' : line.progress ? '#172a20' : PANEL;
    context.fillRect(22, y - 25, canvas.width - 44, 122);
    context.fillStyle = line.complete ? MONEY : line.progress ? LIVE : INK;
    context.font = '700 29px monospace';
    context.fillText(line.name, 38, y + 10);
    context.textAlign = 'right';
    context.font = '700 34px monospace';
    context.fillText(`×${line.multiplier}`, canvas.width - 38, y + 10);
    context.textAlign = 'left';
    context.font = '700 19px monospace'; context.fillStyle = MUTED;
    context.fillText(`${line.progress} OF 3`, 38, y + 44);
    const labels = ['RESULT', 'GOALS', 'CARDS'] as const;
    const short: Readonly<Record<string, string>> = { HOME: 'HOME', DRAW: 'DRAW', AWAY: 'AWAY', GOALS_0_1: '0–1', GOALS_2_3: '2–3', GOALS_4_PLUS: '4+', CARDS_0_3: '0–3', CARDS_4_5: '4–5', CARDS_6_PLUS: '6+' };
    labels.forEach((label, part) => {
      const matched = line.matched[label];
      context.fillStyle = matched ? LIVE : '#34433d';
      context.fillRect(38 + part * 205, y + 61, 188, 24);
      context.fillStyle = matched ? BG : INK;
      context.font = '700 12px monospace';
      const requirement = line.requirements[label].map((id) => short[id] ?? id).join('/');
      fitText(context, `${label} ${requirement}`, 46 + part * 205, y + 78, 174);
    });
  }
  const engineY = 946;
  context.fillStyle = '#0d1916';
  context.fillRect(22, engineY - 25, canvas.width - 44, 62);
  context.font = '700 18px monospace';
  context.fillStyle = view.parlayCharmLabels.length ? LIVE : MUTED;
  fitText(context, (view.parlayCharmLabels.at(-1) ?? 'NO PARLAY BONUS').toUpperCase(), 38, engineY + 12, canvas.width - 76);
}

export function paintReserve(canvas: HTMLCanvasElement, view: CombinadaView): void {
  const context = reset(canvas, 'RESERVE', '#73cfe0');
  const rows = [
    ['CASH', view.hud.cash.toLocaleString('en-US')],
    ['LOCKED', view.hud.reserve.toLocaleString('en-US')],
    ['INTEREST', `+${view.reserve.interest}`],
    ['NEXT PLAY', `${view.pullCost}`],
    ['TARGET', view.reserve.targetCovered ? 'COVERED' : 'NOT COVERED'],
  ] as const;
  rows.forEach(([label, value], index) => {
    const y = 175 + index * 115;
    context.fillStyle = PANEL;
    context.fillRect(22, y - 34, canvas.width - 44, 82);
    context.font = '700 22px monospace';
    context.fillStyle = MUTED;
    context.fillText(label, 38, y);
    context.textAlign = 'right';
    context.font = '700 34px monospace';
    context.fillStyle = label === 'TARGET' ? (view.reserve.targetCovered ? LIVE : '#ef665c') : label === 'INTEREST' ? MONEY : INK;
    context.fillText(value, canvas.width - 38, y + 3);
    context.textAlign = 'left';
  });
}
