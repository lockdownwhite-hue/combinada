import { chromium, type Page } from '@playwright/test';

type Strategy = 'favorites' | 'balanced' | 'surprise-greed' | 'cashout' | 'hold';
type FechaNumber = 1 | 2 | 3;
type OutcomeLabel = 'LOCAL' | 'X' | 'VISITANTE';

interface MarketOption {
  readonly fixtureIndex: number;
  readonly fixture: string;
  readonly buttonIndex: number;
  readonly outcome: OutcomeLabel;
  readonly classification: string;
  readonly cuota: number;
  readonly cabalaLabel: string | null;
}

interface AgenciaOffer {
  readonly name: string;
  readonly rarity: string;
  readonly family: string;
}

interface AgenciaRecord {
  readonly visit: 1 | 2;
  readonly offers: readonly AgenciaOffer[];
  readonly chosen: string;
  readonly equippedAfter: readonly string[];
  readonly synergyAfter: string | null;
}

interface FechaRecord {
  readonly fecha: FechaNumber;
  readonly selections: readonly MarketOption[];
  readonly stake: number;
  readonly combinedCuota: number;
  readonly potentialReturn: number;
  readonly result: string;
  readonly cashOutDecision: 'COBRAR' | 'SEGUIR';
  readonly cashOutAmount: number;
  readonly cashOutRatio: number;
  readonly credited: number;
  readonly triggerTexts: readonly string[];
  readonly cabalaInfluencedSelection: boolean;
  readonly synergyTriggerVisible: boolean;
}

interface RunRecord {
  readonly seed: string;
  readonly strategy: Strategy;
  fechas: FechaRecord[];
  agencias: AgenciaRecord[];
  equipped: string[];
  synergyEquipped: string | null;
  synergyTriggerVisible: boolean;
  finalSaldo: number;
  quota: number;
  quotaResult: string;
  restartSuccess: boolean;
  consoleErrors: string[];
  softlock: string | null;
  instantDurationMs: number;
}

const runtimeProcess = (globalThis as unknown as { process?: { env?: Record<string, string | undefined> } }).process;
const BASE_URL = runtimeProcess?.env?.SELFPLAY_URL ?? 'http://127.0.0.1:4174';
const STRATEGIES: readonly Strategy[] = ['favorites', 'balanced', 'surprise-greed', 'cashout', 'hold'];
const RUNS_PER_STRATEGY = 3;
const PARTNERS: Readonly<Record<string, string>> = Object.freeze({
  'TIZA BLANCA': 'BORDE ROJO',
  'BORDE ROJO': 'TIZA BLANCA',
  'LA X MARCADA': 'PULSO FIRME',
  'PULSO FIRME': 'LA X MARCADA',
  'CONTRA LA PIZARRA': 'MONEDA RAYADA',
  'MONEDA RAYADA': 'CONTRA LA PIZARRA',
  'COMPROBANTE SELLADO': 'SAL NEGRA',
  'SAL NEGRA': 'COMPROBANTE SELLADO',
});

function hashSeed(seed: string): number {
  let hash = 2166136261;
  for (const char of seed) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return hash >>> 0;
}

function createChoiceRng(seed: string): () => number {
  let state = hashSeed(seed) || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4_294_967_296;
  };
}

function numberFrom(text: string): number {
  return Number(text.replace(',', '.').match(/-?\d+(?:\.\d+)?/)?.[0] ?? 0);
}

async function marketBoard(page: Page): Promise<MarketOption[][]> {
  return page.getByTestId('fixture').evaluateAll((fixtures) => fixtures.map((fixture, fixtureIndex) => {
    const fixtureName = fixture.getAttribute('aria-label') ?? `fixture-${fixtureIndex + 1}`;
    return [...fixture.querySelectorAll<HTMLButtonElement>('.markets button')].map((button, buttonIndex) => {
      const label = button.getAttribute('aria-label') ?? '';
      return {
        fixtureIndex,
        fixture: fixtureName,
        buttonIndex,
        outcome: (label.match(/: (LOCAL|X|VISITANTE),/)?.[1] ?? 'LOCAL') as OutcomeLabel,
        classification: button.getAttribute('data-market-role') ?? button.querySelector('.market-classification')?.textContent?.trim() ?? '',
        cuota: Number(button.querySelector('.market-cuota')?.textContent?.replace('x', '') ?? 0),
        cabalaLabel: button.querySelector('.cabala-relevance')?.textContent?.trim() ?? null,
      };
    });
  }));
}

function optionBy(
  board: MarketOption[][],
  fixtureIndex: number,
  criterion: 'FAVORITO' | 'SORPRESA' | 'X' | 'RANDOM',
  rng: () => number,
): MarketOption {
  const options = board[fixtureIndex]!;
  if (criterion === 'X') return options.find((option) => option.outcome === 'X')!;
  if (criterion === 'FAVORITO') return options.find((option) => option.classification === 'Favorito') ?? options[0]!;
  if (criterion === 'SORPRESA') return options.find((option) => option.classification === 'Sorpresa') ?? options.at(-1)!;
  return options[Math.floor(rng() * options.length)]!;
}

function baseSelections(strategy: Strategy, board: MarketOption[][], rng: () => number): MarketOption[] {
  if (strategy === 'surprise-greed') return [0, 1, 2].map((index) => optionBy(board, index, 'SORPRESA', rng));
  if (strategy === 'balanced') return [optionBy(board, 0, 'FAVORITO', rng), optionBy(board, 1, 'X', rng)];
  if (strategy === 'cashout') return [optionBy(board, 0, 'X', rng), optionBy(board, 1, 'FAVORITO', rng)];
  return [0, 1].map((index) => optionBy(board, index, 'FAVORITO', rng));
}

function buildSelections(
  strategy: Strategy,
  board: MarketOption[][],
  equipped: readonly string[],
  rng: () => number,
): MarketOption[] {
  if (equipped.some((name) => name === 'CONTRA LA PIZARRA' || name === 'MONEDA RAYADA')) {
    return [0, 1, 2].map((index) => optionBy(board, index, 'SORPRESA', rng));
  }
  if (equipped.some((name) => name === 'LA X MARCADA' || name === 'PULSO FIRME')) {
    return [optionBy(board, 0, 'X', rng), optionBy(board, 1, 'FAVORITO', rng)];
  }
  if (equipped.some((name) => name === 'TIZA BLANCA' || name === 'BORDE ROJO')) {
    return [0, 1].map((index) => optionBy(board, index, 'FAVORITO', rng));
  }
  if (equipped.some((name) => name === 'COMPROBANTE SELLADO' || name === 'SAL NEGRA')) {
    return [optionBy(board, 0, 'SORPRESA', rng), optionBy(board, 1, 'FAVORITO', rng)];
  }
  return baseSelections(strategy, board, rng);
}

function desiredStake(strategy: Strategy, rng: () => number): number {
  if (strategy === 'favorites' || strategy === 'hold') return 15;
  if (strategy === 'surprise-greed') return 5;
  if (strategy === 'balanced') return rng() < 0.5 ? 10 : 15;
  return 10;
}

async function setStake(page: Page, desired: number): Promise<number> {
  const currentText = await page.getByTestId('stake-value').innerText();
  let current = numberFrom(currentText);
  const direction = desired >= current ? 5 : -5;
  const button = page.getByRole('button', { name: direction > 0 ? 'Subir apuesta' : 'Bajar apuesta' });
  while (current !== desired && !await button.isDisabled()) {
    await button.click();
    const next = numberFrom(await page.getByTestId('stake-value').innerText());
    if (next === current) break;
    current = next;
    if ((direction > 0 && current > desired) || (direction < 0 && current < desired)) break;
  }
  return current;
}

async function selectMarkets(page: Page, selections: readonly MarketOption[]): Promise<void> {
  for (const selection of selections) {
    await page.getByTestId('fixture').nth(selection.fixtureIndex).locator('.markets button').nth(selection.buttonIndex).click();
  }
}

async function ticketTotals(page: Page): Promise<Record<string, string>> {
  return page.getByTestId('boleto').evaluate((boleto) => Object.fromEntries([...boleto.querySelectorAll('.ticket-totals div')].map((row) => [
    row.querySelector('dt')?.textContent?.trim() ?? '',
    row.querySelector('dd')?.textContent?.trim() ?? '',
  ])));
}

function chooseCashOut(strategy: Strategy, offer: number, full: number, stake: number): boolean {
  if (strategy === 'cashout') return true;
  if (strategy === 'hold' || strategy === 'surprise-greed') return false;
  if (strategy === 'balanced') return offer >= stake * 1.25 || offer / full >= 0.3;
  return offer >= stake;
}

function cabalaPreference(strategy: Strategy): readonly string[] {
  if (strategy === 'favorites' || strategy === 'hold') return ['TIZA BLANCA', 'BORDE ROJO', 'COMPROBANTE SELLADO', 'SAL NEGRA'];
  if (strategy === 'surprise-greed') return ['CONTRA LA PIZARRA', 'MONEDA RAYADA', 'TIZA BLANCA'];
  if (strategy === 'cashout') return ['LA X MARCADA', 'PULSO FIRME', 'COMPROBANTE SELLADO'];
  return ['COMPROBANTE SELLADO', 'SAL NEGRA', 'LA X MARCADA', 'PULSO FIRME'];
}

function chooseCabala(strategy: Strategy, offers: readonly AgenciaOffer[], equipped: readonly string[]): string {
  const names = offers.map((offer) => offer.name);
  const complement = equipped.length === 1 ? PARTNERS[equipped[0]!] : undefined;
  if (complement !== undefined && names.includes(complement)) return complement;
  const preference = cabalaPreference(strategy);
  return [...names].sort((a, b) => {
    const ai = preference.indexOf(a);
    const bi = preference.indexOf(b);
    return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi);
  })[0]!;
}

async function currentEquipped(page: Page): Promise<string[]> {
  return page.locator('.marquee [data-testid="cabala-slot"].filled strong').allTextContents()
    .then((names) => names.map((name) => name.trim()));
}

async function currentSynergy(page: Page): Promise<string | null> {
  const synergy = page.locator('.marquee [data-testid="active-synergy"]');
  return await synergy.count() === 0 ? null : (await synergy.first().innerText()).trim();
}

async function chooseAtAgencia(
  page: Page,
  strategy: Strategy,
  visit: 1 | 2,
  equipped: readonly string[],
): Promise<AgenciaRecord> {
  const agencia = page.getByTestId('agencia');
  await agencia.waitFor({ state: 'visible' });
  const offers = await agencia.getByTestId('agencia-offer').evaluateAll((cards) => cards.map((card) => ({
    name: card.querySelector('h3')?.textContent?.trim() ?? '',
    rarity: card.getAttribute('data-rarity') ?? '',
    family: card.getAttribute('data-family') ?? '',
  })));
  const chosen = chooseCabala(strategy, offers, equipped);
  await agencia.getByRole('button', { name: `EQUIPAR ${chosen}` }).click();
  await page.getByRole('heading', { name: 'CARTELERA' }).waitFor({ state: 'visible' });
  return {
    visit,
    offers,
    chosen,
    equippedAfter: await currentEquipped(page),
    synergyAfter: await currentSynergy(page),
  };
}

async function playFecha(
  page: Page,
  strategy: Strategy,
  fecha: FechaNumber,
  equipped: readonly string[],
  synergyName: string | null,
  rng: () => number,
): Promise<FechaRecord> {
  const board = await marketBoard(page);
  const selections = equipped.length === 0 ? baseSelections(strategy, board, rng) : buildSelections(strategy, board, equipped, rng);
  const stake = await setStake(page, desiredStake(strategy, rng));
  await selectMarkets(page, selections);
  const totals = await ticketTotals(page);
  const combinedCuota = numberFrom(totals['CUOTA COMBINADA'] ?? '0');
  const potentialReturn = numberFrom(totals['POSIBLE COBRO'] ?? '0');
  await page.getByRole('button', { name: 'IMPRIMIR BOLETO' }).click();
  await page.getByRole('button', { name: 'ENCENDER LA TELE' }).click();

  const cashPanel = page.getByTestId('cash-out');
  await cashPanel.waitFor({ state: 'visible' });
  const cashButton = cashPanel.locator('.cash-accept');
  const cashOutAmount = numberFrom(await cashButton.innerText());
  const accept = chooseCashOut(strategy, cashOutAmount, potentialReturn, stake);
  const offerTriggers = await page.getByTestId('cabala-trigger').allTextContents();
  const impact = page.getByTestId('cashout-cabala-impact');
  if (await impact.count() > 0) offerTriggers.push((await impact.innerText()).trim());
  await (accept ? cashButton : cashPanel.getByRole('button', { name: 'SEGUIR' })).click();

  const settlement = page.getByTestId('settlement');
  await settlement.waitFor({ state: 'visible' });
  const cascade = page.getByTestId('payout-cascade');
  await cascade.waitFor({ state: 'visible' });
  const payoutTriggers = await cascade.locator('[data-step="CABALA"]').allTextContents();
  const triggerTexts = [...new Set([...offerTriggers, ...payoutTriggers].map((text) => text.trim()).filter(Boolean))];
  const result = (await page.getByTestId('overall-result').innerText()).trim();
  const credited = numberFrom(await page.getByTestId('credited-amount').innerText());
  return {
    fecha,
    selections,
    stake,
    combinedCuota,
    potentialReturn,
    result,
    cashOutDecision: accept ? 'COBRAR' : 'SEGUIR',
    cashOutAmount,
    cashOutRatio: potentialReturn > 0 ? cashOutAmount / potentialReturn : 0,
    credited,
    triggerTexts,
    cabalaInfluencedSelection: selections.some((selection) => selection.cabalaLabel !== null),
    synergyTriggerVisible: synergyName !== null && triggerTexts.some((text) => text.includes(synergyName)),
  };
}

async function playRun(strategy: Strategy, index: number): Promise<RunRecord> {
  const seed = `evolution-${strategy}-${index}`;
  const rng = createChoiceRng(seed);
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: index % 2 === 0 ? { width: 1280, height: 720 } : { width: 960, height: 540 } });
  page.setDefaultTimeout(10_000);
  const consoleErrors: string[] = [];
  page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  page.on('pageerror', (error) => consoleErrors.push(error.message));
  const record: RunRecord = {
    seed,
    strategy,
    fechas: [],
    agencias: [],
    equipped: [],
    synergyEquipped: null,
    synergyTriggerVisible: false,
    finalSaldo: 0,
    quota: 0,
    quotaResult: 'SOFTLOCK',
    restartSuccess: false,
    consoleErrors,
    softlock: null,
    instantDurationMs: 0,
  };
  const started = Date.now();
  try {
    await page.goto(`${BASE_URL}/?mode=classic&clock=instant&seed=${encodeURIComponent(seed)}`);
    await page.getByRole('button', { name: 'Movimiento reducido' }).click();

    record.fechas.push(await playFecha(page, strategy, 1, [], null, rng));
    await page.getByRole('button', { name: 'IR A LA AGENCIA' }).click();
    const firstAgencia = await chooseAtAgencia(page, strategy, 1, []);
    record.agencias.push(firstAgencia);
    record.equipped = [...firstAgencia.equippedAfter];

    record.fechas.push(await playFecha(page, strategy, 2, record.equipped, null, rng));
    await page.getByRole('button', { name: 'IR A LA AGENCIA' }).click();
    const secondAgencia = await chooseAtAgencia(page, strategy, 2, record.equipped);
    record.agencias.push(secondAgencia);
    record.equipped = [...secondAgencia.equippedAfter];
    record.synergyEquipped = secondAgencia.synergyAfter;

    record.fechas.push(await playFecha(page, strategy, 3, record.equipped, record.synergyEquipped, rng));
    record.synergyTriggerVisible = record.fechas.some((fecha) => fecha.synergyTriggerVisible);
    await page.getByRole('button', { name: 'VER CUOTA FINAL' }).click();

    const final = page.getByTestId('run-final');
    await final.waitFor({ state: 'visible' });
    record.quotaResult = (await final.locator('h2').innerText()).trim();
    const receipt = await final.locator('.quota-receipt').evaluate((node) => Object.fromEntries([...node.querySelectorAll('dl div')].map((row) => [
      row.querySelector('dt')?.textContent?.trim() ?? '',
      row.querySelector('dd')?.textContent?.trim() ?? '',
    ])));
    record.finalSaldo = numberFrom(receipt['SALDO FINAL'] ?? '0');
    record.quota = numberFrom(receipt['CUOTA EXIGIDA'] ?? '0');
    await page.getByRole('button', { name: 'OTRA CORRIDA' }).click();
    record.restartSuccess = await page.getByTestId('boleto').getByText('BOLETO VACÍO').isVisible()
      && await page.getByRole('button', { name: 'IMPRIMIR BOLETO' }).isDisabled();
  } catch (error) {
    record.softlock = error instanceof Error ? error.message.slice(0, 400) : String(error);
  } finally {
    record.instantDurationMs = Date.now() - started;
    await browser.close();
  }
  return record;
}

function rate(count: number, total: number): number {
  return total === 0 ? 0 : Math.round((count / total) * 10_000) / 100;
}

function average(values: readonly number[]): number {
  return values.length === 0 ? 0 : Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 100) / 100;
}

function aggregate(records: readonly RunRecord[]): Record<string, unknown> {
  const completed = records.filter((record) => record.softlock === null && record.fechas.length === 3 && record.agencias.length === 2);
  const fechas = completed.flatMap((record) => record.fechas);
  const held = fechas.filter((fecha) => fecha.cashOutDecision === 'SEGUIR');
  return {
    completed: `${completed.length}/${records.length}`,
    quotaSuccessPct: rate(completed.filter((record) => record.quotaResult === 'NIVEL SUPERADO').length, completed.length),
    cashOutAcceptancePct: rate(fechas.filter((fecha) => fecha.cashOutDecision === 'COBRAR').length, fechas.length),
    holdHitPct: rate(held.filter((fecha) => fecha.result === 'PEGÓ').length, held.length),
    averageCashOutAmount: average(fechas.map((fecha) => fecha.cashOutAmount)),
    averageCashOutToFullPct: average(fechas.map((fecha) => fecha.cashOutRatio * 100)),
    averageFinalSaldo: average(completed.map((record) => record.finalSaldo)),
    twoAgenciasPct: rate(completed.filter((record) => record.agencias.length === 2).length, completed.length),
    twoCabalasEquippedPct: rate(completed.filter((record) => record.equipped.length === 2).length, completed.length),
    synergyEquippedPct: rate(completed.filter((record) => record.synergyEquipped !== null).length, completed.length),
    synergyTriggerVisiblePct: rate(completed.filter((record) => record.synergyTriggerVisible).length, completed.length),
    anyCabalaTriggerPct: rate(completed.filter((record) => record.fechas.some((fecha) => fecha.triggerTexts.length > 0)).length, completed.length),
    restartSuccessPct: rate(completed.filter((record) => record.restartSuccess).length, completed.length),
    averageInstantMs: average(completed.map((record) => record.instantDurationMs)),
    consoleErrors: records.reduce((sum, record) => sum + record.consoleErrors.length, 0),
    softlocks: records.filter((record) => record.softlock !== null).length,
    byStrategy: Object.fromEntries(STRATEGIES.map((strategy) => {
      const subset = completed.filter((record) => record.strategy === strategy);
      return [strategy, {
        runs: subset.length,
        quotaSuccessPct: rate(subset.filter((record) => record.quotaResult === 'NIVEL SUPERADO').length, subset.length),
        synergyTriggerVisiblePct: rate(subset.filter((record) => record.synergyTriggerVisible).length, subset.length),
      }];
    })),
  };
}

function representative(record: RunRecord): Record<string, unknown> {
  return {
    seed: record.seed,
    strategy: record.strategy,
    cabalas: record.equipped,
    synergy: record.synergyEquipped,
    fechas: record.fechas.map((fecha) => ({
      picks: fecha.selections.map((selection) => `${selection.fixtureIndex + 1}:${selection.outcome}`),
      stake: fecha.stake,
      cuota: fecha.combinedCuota,
      decision: fecha.cashOutDecision,
      offer: fecha.cashOutAmount,
      result: fecha.result,
      credited: fecha.credited,
    })),
    finalSaldo: record.finalSaldo,
    quotaResult: record.quotaResult,
    synergyTriggerVisible: record.synergyTriggerVisible,
    restartSuccess: record.restartSuccess,
  };
}

const records: RunRecord[] = [];
for (const strategy of STRATEGIES) {
  for (let index = 0; index < RUNS_PER_STRATEGY; index += 1) {
    const record = await playRun(strategy, index);
    records.push(record);
    console.log(`SELFPLAY ${records.length}/${STRATEGIES.length * RUNS_PER_STRATEGY} ${strategy} ${record.quotaResult} softlock=${record.softlock !== null}`);
  }
}

const representatives = STRATEGIES.map((strategy) => records.find((record) => record.strategy === strategy && record.softlock === null) ?? records.find((record) => record.strategy === strategy)!).map(representative);
const failures = records.filter((record) => record.softlock !== null || record.consoleErrors.length > 0).map((record) => ({
  seed: record.seed,
  softlock: record.softlock,
  consoleErrors: record.consoleErrors,
}));
console.log(`SELFPLAY_RESULT ${JSON.stringify({ runCount: records.length, metrics: aggregate(records), representatives, failures })}`);
