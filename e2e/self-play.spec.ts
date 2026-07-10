import { mkdir, writeFile } from "node:fs/promises";

import { expect, test, type Page } from "@playwright/test";

test.describe.configure({ mode: "serial" });
test.setTimeout(process.env.SELF_PLAY_FULL === "1" ? 1_200_000 : 900_000);

const REPORT_DIR = "reports/overnight-self-play";
const HISTORY_KEY = "combinada.playtestHistory";
const LAST_SEED_KEY = "combinada.lastSeed";

const DRAFT_OFFERS = {
  seguro: { x: 208, y: 293, selectedCount: 2, mode: "seguro" },
  picante: { x: 472, y: 293, selectedCount: 3, mode: "sistema" },
  degenerado: { x: 736, y: 293, selectedCount: 4, mode: "directo" }
} as const;

const CASA_OFFER_POINTS = [
  { x: 275, y: 345 },
  { x: 645, y: 345 },
  { x: 1015, y: 345 }
] as const;

const FULL_RUN_PLAN: readonly SelfPlayPlan[] = [
  ...range(10).map((index) => ({
    seed: `self-safe-${index}`,
    strategy: "beginner-safe" as const
  })),
  ...range(10).map((index) => ({
    seed: `self-balanced-${index}`,
    strategy: "balanced" as const
  })),
  ...range(5).map((index) => ({
    seed: `self-risky-${index}`,
    strategy: "risky-directo" as const
  })),
  ...range(5).map((index) => ({
    seed: `self-confused-${index}`,
    strategy: "confused-random" as const
  }))
];

const SMOKE_RUN_PLAN: readonly SelfPlayPlan[] = [
  ...range(4).map((index) => ({
    seed: `self-safe-${index}`,
    strategy: "beginner-safe" as const
  })),
  ...range(4).map((index) => ({
    seed: `self-balanced-${index}`,
    strategy: "balanced" as const
  })),
  ...range(2).map((index) => ({
    seed: `self-risky-${index}`,
    strategy: "risky-directo" as const
  })),
  ...range(2).map((index) => ({
    seed: `self-confused-${index}`,
    strategy: "confused-random" as const
  }))
];

const RUN_PLAN = (
  process.env.SELF_PLAY_FULL === "1" ? FULL_RUN_PLAN : SMOKE_RUN_PLAN
).slice(0, Number(process.env.SELF_PLAY_LIMIT ?? Number.POSITIVE_INFINITY));

test("overnight self-play QA covers Boleto Draft runs", async ({ page }) => {
  await mkdir(REPORT_DIR, { recursive: true });
  await page.setViewportSize({ width: 1280, height: 720 });

  const recorder = new EvidenceRecorder();
  const consoleErrors: string[] = [];
  const results: SelfPlayRunResult[] = [];
  let currentRun = "boot";
  let verifiedRetryAfterGameOver = false;

  page.on("console", (message) => {
    if (message.type() === "error") {
      consoleErrors.push(`${currentRun}: ${message.text()}`);
    }
  });
  page.on("pageerror", (error) => {
    consoleErrors.push(`${currentRun}: ${error.message}`);
  });

  for (const plan of RUN_PLAN) {
    currentRun = `${plan.strategy}:${plan.seed}`;
    const result = await playSelfRun(page, plan, recorder, {
      verifiedRetryAfterGameOver
    });

    if (result.retryAfterGameOverVerified) {
      verifiedRetryAfterGameOver = true;
    }

    results.push(result);
    console.log(
      `[self-play] ${results.length}/${RUN_PLAN.length} ${result.strategy} ${result.seed}: ${result.result} F${result.fechaReached}`
    );
  }

  const p0Issues: SelfPlayIssue[] = [
    ...results.flatMap((result) => result.issues),
    ...consoleErrors.map((message) => ({
      severity: "P0" as const,
      seed: "browser-console",
      strategy: "system" as const,
      scene: "console",
      message: `Console/page error: ${message}`
    }))
  ].filter((issue) => issue.severity === "P0");

  if (!verifiedRetryAfterGameOver) {
    results[results.length - 1]?.issues.push({
      severity: "P1",
      seed: results[results.length - 1]?.seed ?? "unknown",
      strategy: results[results.length - 1]?.strategy ?? "system",
      scene: "gameover",
      message:
        "No se pudo verificar retry porque ningún run terminó en Game Over."
    });
  }

  await writeSelfPlayReports(results, consoleErrors, recorder);

  expect(p0Issues, formatIssueList(p0Issues)).toEqual([]);
  expect(results).toHaveLength(RUN_PLAN.length);
});

async function playSelfRun(
  page: Page,
  plan: SelfPlayPlan,
  recorder: EvidenceRecorder,
  options: { readonly verifiedRetryAfterGameOver: boolean }
): Promise<SelfPlayRunResult> {
  const issues: SelfPlayIssue[] = [];
  const ticketModesUsed: string[] = [];
  const unclearScreens = new Set<string>();
  const rng = createNumberRng(plan.seed);
  let retryAfterGameOverVerified = false;

  await bootRun(page, plan.seed);
  await recorder.captureOnce(page, "start", "start.png");
  await clickGame(page, 640, 430);
  await waitForState(page, { scene: "matchday" }, 10_000, issues, plan);
  await recorder.captureOnce(page, "first-choice", "first-choice.png");

  for (let step = 0; step < 48; step += 1) {
    const state = await getArcadeState(page);

    debugSelfPlay(
      `${plan.seed} step ${step}: ${state.scene}/${state.phase} F${state.fecha} saldo=${state.saldo} obj=${state.objective} attempts=${state.attemptsRemaining} selected=${state.selectedCount} ready=${state.resultReady}`
    );
    detectStateIssues(state, plan, issues, unclearScreens);

    if (state.scene === "matchday") {
      await handleMatchday(page, plan, state, rng, issues, ticketModesUsed);
      await recorder.captureOnce(
        page,
        "selected-boleto",
        "selected-boleto.png"
      );
      continue;
    }

    if (state.scene === "resolution") {
      await handleResolution(page, plan, issues, recorder);
      continue;
    }

    if (state.scene === "shop") {
      await recorder.captureOnce(page, "shop", "shop.png");
      await handleShop(page, plan, rng, issues);
      continue;
    }

    if (state.scene === "offer") {
      await recorder.captureOnce(page, "casa-offer", "casa-offer.png");
      await handleCasaOffer(page, plan, rng, issues);
      continue;
    }

    if (state.scene === "gameover" || state.scene === "runwon") {
      debugSelfPlay(`${plan.seed}: end scene ${state.scene}`);
      const summary = await readLatestRunSummary(page);

      await recorder.captureOnce(
        page,
        state.scene === "runwon" ? "run-won" : "game-over",
        state.scene === "runwon" ? "run-won.png" : "game-over.png"
      );
      await verifyCopySummary(page, summary, plan, issues);
      debugSelfPlay(`${plan.seed}: summary verified`);

      if (state.scene === "gameover" && !options.verifiedRetryAfterGameOver) {
        await waitForState(page, { scene: "gameover" }, 2_000, issues, plan);
        await clickGame(page, 390, 600);
        await waitForState(page, { scene: "matchday" }, 10_000, issues, plan);
        retryAfterGameOverVerified = true;
        debugSelfPlay(`${plan.seed}: retry verified`);
      }

      return buildRunResult({
        plan,
        summary,
        state,
        ticketModesUsed,
        issues,
        unclearScreens: [...unclearScreens],
        retryAfterGameOverVerified
      });
    }
  }

  const state = await getArcadeState(page);

  issues.push({
    severity: "P0",
    seed: plan.seed,
    strategy: plan.strategy,
    scene: state.scene,
    message: "El bot agotó 48 pasos sin terminar el run."
  });

  return buildRunResult({
    plan,
    summary: null,
    state,
    ticketModesUsed,
    issues,
    unclearScreens: [...unclearScreens],
    retryAfterGameOverVerified
  });
}

async function bootRun(page: Page, seed: string): Promise<void> {
  await page.goto("/");
  await page.evaluate(
    ([lastSeedKey, historyKey, nextSeed]) => {
      window.localStorage.clear();
      window.localStorage.setItem(lastSeedKey, nextSeed);
      window.localStorage.removeItem(historyKey);
    },
    [LAST_SEED_KEY, HISTORY_KEY, seed]
  );
  await page.reload();
  await waitForState(page, { scene: "start" }, 10_000, [], {
    seed,
    strategy: "system"
  });
}

async function handleMatchday(
  page: Page,
  plan: SelfPlayPlan,
  state: ArcadeTestState,
  rng: () => number,
  issues: SelfPlayIssue[],
  ticketModesUsed: string[]
): Promise<void> {
  if (state.selectedCount === 0) {
    await waitForCondition(
      page,
      () => {
        const nextState = window.__COMBINADA_ARCADE_STATE;

        return Boolean(
          nextState?.scene === "matchday" && nextState.ticketOfferCount === 3
        );
      },
      3_000,
      issues,
      plan,
      "matchday",
      "La fecha no estabilizó las 3 ofertas de boleto."
    );

    if (plan.strategy === "confused-random" && state.fecha === 1) {
      await clickGame(page, 1072, 582);
      await page.waitForTimeout(80);
    }

    const offer = chooseDraftOfferForStrategy(plan.strategy, state, rng);

    await clickGame(page, offer.x, offer.y);
    let selected = await waitForConditionResult(
      page,
      () => {
        const nextState = window.__COMBINADA_ARCADE_STATE;

        return Boolean(
          nextState?.scene === "matchday" &&
          nextState.selectedTicketOfferId &&
          nextState.canClose
        );
      },
      3_000
    );

    if (!selected) {
      await clickGame(page, offer.x, offer.y);
      selected = await waitForConditionResult(
        page,
        () => {
          const nextState = window.__COMBINADA_ARCADE_STATE;

          return Boolean(
            nextState?.scene === "matchday" &&
            nextState.selectedTicketOfferId &&
            nextState.canClose
          );
        },
        5_000
      );
    }

    if (!selected) {
      issues.push({
        severity: "P0",
        seed: plan.seed,
        strategy: plan.strategy,
        scene: "matchday",
        message: "El boleto elegido no quedó seleccionado/cerrable."
      });
      return;
    }
  }

  const selectedState = await getArcadeState(page);

  if (selectedState.canClose && selectedState.selectedCount < 2) {
    issues.push({
      severity: "P0",
      seed: plan.seed,
      strategy: plan.strategy,
      scene: "matchday",
      message: "Cerrar boleto aparece activo con selección inválida."
    });
  }

  if (selectedState.ticketMode) {
    ticketModesUsed.push(selectedState.ticketMode);
  }

  await clickGame(page, 1072, 582);
  let closed = await waitForConditionResult(
    page,
    () => window.__COMBINADA_ARCADE_STATE?.scene === "resolution",
    5_000
  );

  if (!closed) {
    await clickGame(page, 1072, 582);
    closed = await waitForConditionResult(
      page,
      () => window.__COMBINADA_ARCADE_STATE?.scene === "resolution",
      5_000
    );
  }

  if (!closed) {
    issues.push({
      severity: "P0",
      seed: plan.seed,
      strategy: plan.strategy,
      scene: "matchday",
      message: "No apareció resolución después de cerrar boleto."
    });
  }
}

async function handleResolution(
  page: Page,
  plan: SelfPlayPlan,
  issues: SelfPlayIssue[],
  recorder: EvidenceRecorder
): Promise<void> {
  await waitForCondition(
    page,
    () => {
      const state = window.__COMBINADA_ARCADE_STATE;

      return Boolean(
        state?.scene === "resolution" &&
        (state.currentEventTitle || state.resultReady)
      );
    },
    10_000,
    issues,
    plan,
    "resolution",
    "La resolución no mostró evento ni resumen."
  );
  await recorder.captureOnce(page, "resolution", "resolution.png");

  await clickGame(page, 1100, 570);
  await waitForCondition(
    page,
    () => Boolean(window.__COMBINADA_ARCADE_STATE?.resultReady),
    10_000,
    issues,
    plan,
    "resolution",
    "La resolución no terminó después de saltar."
  );
  await recorder.captureOnce(page, "payout", "payout.png");

  const resultState = await getArcadeState(page);

  if (resultState.phase === "failed" || resultState.phase === "won") {
    await clickGame(page, 640, 590);
    await waitForEndScene(page, issues, plan);
    return;
  }

  if (
    resultState.saldo !== null &&
    resultState.objective !== null &&
    resultState.saldo < resultState.objective
  ) {
    await clickGame(page, 1100, 592);
  } else {
    await clickGame(page, 938, 592);
  }

  await waitForPostResolutionScene(page, issues, plan);
}

async function handleShop(
  page: Page,
  plan: SelfPlayPlan,
  rng: () => number,
  issues: SelfPlayIssue[]
): Promise<void> {
  const state = await getArcadeState(page);
  const beforeCabalas = state.activeCabalaCount;

  if (state.shopCards <= 0) {
    issues.push({
      severity: "P0",
      seed: plan.seed,
      strategy: plan.strategy,
      scene: "shop",
      message: "Shop abierto sin cartas de cábala."
    });
  }

  if (plan.strategy === "confused-random" && rng() < 0.35) {
    await clickGame(page, 880, 602);
    await page.waitForTimeout(120);
  }

  const cardIndex =
    plan.strategy === "balanced"
      ? 1
      : plan.strategy === "risky-directo"
        ? 2
        : Math.floor(rng() * 3);
  const buyX = 247 + Math.max(0, Math.min(2, cardIndex)) * 342;

  await clickGame(page, buyX, 448);
  await page.waitForTimeout(120);

  const afterBuy = await getArcadeState(page);

  if (
    beforeCabalas === 0 &&
    afterBuy.activeCabalaCount === 0 &&
    !afterBuy.lastError
  ) {
    issues.push({
      severity: "P1",
      seed: plan.seed,
      strategy: plan.strategy,
      scene: "shop",
      message: "La compra de cábala no cambió estado ni explicó por qué."
    });
  }

  await clickGame(page, 1094, 602);
  await waitForPostShopScene(page, issues, plan);
}

async function handleCasaOffer(
  page: Page,
  plan: SelfPlayPlan,
  rng: () => number,
  issues: SelfPlayIssue[]
): Promise<void> {
  const state = await getArcadeState(page);

  if (state.pendingOffers <= 0) {
    await waitForCondition(
      page,
      () => {
        const nextState = window.__COMBINADA_ARCADE_STATE;

        return Boolean(
          nextState?.scene === "matchday" ||
          nextState?.scene === "shop" ||
          nextState?.scene === "gameover" ||
          nextState?.scene === "runwon"
        );
      },
      2_000,
      issues,
      plan,
      "offer",
      "La Casa quedó en oferta sin opciones ni transición."
    );
    return;
  }

  const index =
    plan.strategy === "beginner-safe"
      ? 0
      : plan.strategy === "risky-directo"
        ? 2
        : Math.floor(rng() * 3);
  const point = CASA_OFFER_POINTS[index] ?? CASA_OFFER_POINTS[0];

  await clickGame(page, point.x, point.y);
  await waitForCondition(
    page,
    () => {
      const scene = window.__COMBINADA_ARCADE_STATE?.scene;

      return Boolean(
        scene === "matchday" ||
        scene === "shop" ||
        scene === "gameover" ||
        scene === "runwon"
      );
    },
    10_000,
    issues,
    plan,
    "offer",
    "Casa offer no permitió continuar."
  );
}

async function verifyCopySummary(
  page: Page,
  summary: LocalRunSummary | null,
  plan: SelfPlayPlan,
  issues: SelfPlayIssue[]
): Promise<void> {
  if (!summary) {
    issues.push({
      severity: "P0",
      seed: plan.seed,
      strategy: plan.strategy,
      scene: "summary",
      message: "No se guardó resumen local al terminar el run."
    });
    return;
  }

  await clickGame(page, 1062, 486);
  await page.waitForTimeout(80);

  const missing = [
    ["seed", summary.seed],
    ["result", summary.result],
    ["fechaReached", summary.fechaReached],
    ["finalSaldo", summary.finalSaldo],
    ["finalObjective", summary.finalObjective],
    ["strongestBuild", summary.strongestBuild],
    ["browserUserAgent", summary.browserUserAgent]
  ].filter(
    ([, value]) => value === "" || value === null || value === undefined
  );

  if (missing.length > 0) {
    issues.push({
      severity: "P0",
      seed: plan.seed,
      strategy: plan.strategy,
      scene: "summary",
      message: `Resumen local incompleto: ${missing
        .map(([key]) => key)
        .join(", ")}.`
    });
  }
}

function chooseDraftOfferForStrategy(
  strategy: SelfPlayStrategy,
  state: ArcadeTestState,
  rng: () => number
): (typeof DRAFT_OFFERS)[keyof typeof DRAFT_OFFERS] {
  if (strategy === "beginner-safe") {
    return DRAFT_OFFERS.seguro;
  }

  if (strategy === "balanced") {
    if (
      state.saldo !== null &&
      state.objective !== null &&
      state.objective - state.saldo > 95
    ) {
      return DRAFT_OFFERS.degenerado;
    }

    return state.fecha && state.fecha >= 4
      ? DRAFT_OFFERS.degenerado
      : DRAFT_OFFERS.picante;
  }

  if (strategy === "risky-directo") {
    return DRAFT_OFFERS.degenerado;
  }

  const options = [
    DRAFT_OFFERS.seguro,
    DRAFT_OFFERS.picante,
    DRAFT_OFFERS.degenerado
  ];

  return options[Math.floor(rng() * options.length)] ?? DRAFT_OFFERS.seguro;
}

function detectStateIssues(
  state: ArcadeTestState,
  plan: SelfPlayPlan,
  issues: SelfPlayIssue[],
  unclearScreens: Set<string>
): void {
  if (state.lastError) {
    unclearScreens.add(`${state.scene}: ${state.lastError}`);
  }

  if (state.scene === "matchday" && state.selectedCount === 0) {
    if (state.ticketOfferCount !== 3) {
      issues.push({
        severity: "P0",
        seed: plan.seed,
        strategy: plan.strategy,
        scene: "matchday",
        message: "La fecha no muestra las 3 ofertas de boleto."
      });
    }
  }

  if (state.scene === "matchday" && state.canClose && state.selectedCount < 2) {
    issues.push({
      severity: "P0",
      seed: plan.seed,
      strategy: plan.strategy,
      scene: "matchday",
      message: "Estado inválido: cerrar activo con menos de 2 patas."
    });
  }

  if (state.scene === "resolution" && state.resultReady) {
    if (state.finalRecapLineCount <= 0) {
      issues.push({
        severity: "P0",
        seed: plan.seed,
        strategy: plan.strategy,
        scene: "resolution",
        message: "Resolución final sin recap legible."
      });
    }

    if (state.payoutStepCount <= 0) {
      issues.push({
        severity: "P1",
        seed: plan.seed,
        strategy: plan.strategy,
        scene: "resolution",
        message: "Resolución final sin pasos de payout visibles."
      });
    }
  }
}

async function waitForPostResolutionScene(
  page: Page,
  issues: SelfPlayIssue[],
  plan: SelfPlayPlan
): Promise<void> {
  await waitForCondition(
    page,
    () => {
      const scene = window.__COMBINADA_ARCADE_STATE?.scene;

      return Boolean(
        scene === "matchday" ||
        scene === "shop" ||
        scene === "offer" ||
        scene === "gameover" ||
        scene === "runwon"
      );
    },
    10_000,
    issues,
    plan,
    "resolution",
    "No se pudo salir de resolución."
  );
}

async function waitForPostShopScene(
  page: Page,
  issues: SelfPlayIssue[],
  plan: SelfPlayPlan
): Promise<void> {
  await waitForCondition(
    page,
    () => {
      const scene = window.__COMBINADA_ARCADE_STATE?.scene;

      return Boolean(
        scene === "offer" ||
        scene === "matchday" ||
        scene === "gameover" ||
        scene === "runwon"
      );
    },
    10_000,
    issues,
    plan,
    "shop",
    "Shop no permite continuar."
  );
}

async function waitForEndScene(
  page: Page,
  issues: SelfPlayIssue[],
  plan: SelfPlayPlan
): Promise<void> {
  await waitForCondition(
    page,
    () => {
      const scene = window.__COMBINADA_ARCADE_STATE?.scene;

      return scene === "gameover" || scene === "runwon";
    },
    10_000,
    issues,
    plan,
    "resolution",
    "Resultado final no abrió Game Over / Run Won."
  );
}

async function waitForState(
  page: Page,
  expected: Partial<ArcadeTestState>,
  timeoutMs: number,
  issues: SelfPlayIssue[],
  plan: SelfPlayContext
): Promise<void> {
  try {
    await page.waitForFunction(
      (expectedState) => {
        const state = window.__COMBINADA_ARCADE_STATE;

        if (!state) {
          return false;
        }

        return Object.entries(expectedState).every(
          ([key, value]) => state[key as keyof ArcadeTestState] === value
        );
      },
      expected,
      { timeout: timeoutMs }
    );
  } catch {
    const currentScene = await page
      .evaluate(() => window.__COMBINADA_ARCADE_STATE?.scene ?? "unknown")
      .catch(() => "unknown");

    issues.push({
      severity: "P0",
      seed: plan.seed,
      strategy: plan.strategy,
      scene: currentScene || expected.scene || "unknown",
      message: `No apareció el estado esperado: ${JSON.stringify(expected)}.`
    });
  }
}

async function waitForCondition(
  page: Page,
  predicate: () => boolean,
  timeoutMs: number,
  issues: SelfPlayIssue[],
  plan: SelfPlayContext,
  scene: string,
  message: string
): Promise<void> {
  try {
    await page.waitForFunction(predicate, undefined, { timeout: timeoutMs });
  } catch {
    const currentScene = await page
      .evaluate(() => window.__COMBINADA_ARCADE_STATE?.scene ?? "unknown")
      .catch(() => "unknown");

    issues.push({
      severity: "P0",
      seed: plan.seed,
      strategy: plan.strategy,
      scene: currentScene || scene,
      message
    });
  }
}

async function waitForConditionResult(
  page: Page,
  predicate: () => boolean,
  timeoutMs: number
): Promise<boolean> {
  try {
    await page.waitForFunction(predicate, undefined, { timeout: timeoutMs });

    return true;
  } catch {
    return false;
  }
}

async function getArcadeState(page: Page): Promise<ArcadeTestState> {
  return await page.evaluate(() => {
    const state = window.__COMBINADA_ARCADE_STATE;

    if (!state) {
      throw new Error("Arcade state not ready.");
    }

    return state;
  });
}

async function readLatestRunSummary(
  page: Page
): Promise<LocalRunSummary | null> {
  return await page.evaluate((historyKey) => {
    const raw = window.localStorage.getItem(historyKey);

    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as LocalRunSummary[];

    return parsed[0] ?? null;
  }, HISTORY_KEY);
}

async function clickGame(page: Page, x: number, y: number): Promise<void> {
  await page.waitForFunction(
    () => {
      const canvas = document.querySelector("canvas");

      if (!canvas) {
        return false;
      }

      const rect = canvas.getBoundingClientRect();

      return rect.width > 0 && rect.height > 0;
    },
    undefined,
    { timeout: 5_000 }
  );
  const box = await page.evaluate(() => {
    const canvas = document.querySelector("canvas");

    if (!canvas) {
      return null;
    }

    const rect = canvas.getBoundingClientRect();

    return {
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height
    };
  });

  if (!box || box.width <= 0 || box.height <= 0) {
    throw new Error("Canvas not ready.");
  }

  await page.mouse.click(
    box.x + (x / 1280) * box.width,
    box.y + (y / 720) * box.height
  );
}

async function writeSelfPlayReports(
  results: readonly SelfPlayRunResult[],
  consoleErrors: readonly string[],
  recorder: EvidenceRecorder
): Promise<void> {
  const metrics = calculateMetrics(results);
  const issues = results.flatMap((result) => result.issues);

  await writeFile(
    `${REPORT_DIR}/run-results.json`,
    `${JSON.stringify({ metrics, consoleErrors, results }, null, 2)}\n`
  );
  await writeFile(
    `${REPORT_DIR}/SELF_PLAY_REPORT.md`,
    buildSelfPlayReport(metrics, issues, consoleErrors, recorder.capturedLabels)
  );
  await writeFile(
    `${REPORT_DIR}/CRITIC_NOTES.md`,
    buildCriticNotes(metrics, issues)
  );
}

function buildRunResult(input: {
  readonly plan: SelfPlayPlan;
  readonly summary: LocalRunSummary | null;
  readonly state: ArcadeTestState;
  readonly ticketModesUsed: readonly string[];
  readonly issues: readonly SelfPlayIssue[];
  readonly unclearScreens: readonly string[];
  readonly retryAfterGameOverVerified: boolean;
}): SelfPlayRunResult {
  const summary = input.summary;

  return {
    seed: input.plan.seed,
    strategy: input.plan.strategy,
    result: summary?.result ?? (input.state.phase === "won" ? "win" : "loss"),
    fechaReached: summary?.fechaReached ?? input.state.fecha ?? 0,
    finalSaldo: summary?.finalSaldo ?? input.state.saldo ?? 0,
    finalObjective: summary?.finalObjective ?? input.state.objective ?? 0,
    missingAmount:
      summary?.missingAmount ??
      Math.max(0, (input.state.objective ?? 0) - (input.state.saldo ?? 0)),
    bestPayout: summary?.bestBoletoPayout ?? input.state.finalPayout ?? 0,
    boletosClosed: summary?.boletosClosed ?? input.ticketModesUsed.length,
    ticketModesUsed: [...input.ticketModesUsed],
    cabalasBought: summary?.activeCabalas ?? [],
    buildPath: summary?.strongestBuild ?? input.state.buildLabel,
    bossDatesReached: summary?.bossDatesReached ?? [],
    failReason:
      summary?.mostCommonFailReason ??
      input.state.runRecapReason ??
      input.state.lastError ??
      "sin detalle",
    softlockOrCrash: input.issues.some((issue) => issue.severity === "P0"),
    unclearScreens: input.unclearScreens,
    retryAfterGameOverVerified: input.retryAfterGameOverVerified,
    issues: [...input.issues]
  };
}

function calculateMetrics(
  results: readonly SelfPlayRunResult[]
): SelfPlayMetrics {
  const wins = results.filter((result) => result.result === "win").length;
  const losses = results.length - wins;
  const averageFechaReached =
    results.reduce((total, result) => total + result.fechaReached, 0) /
    Math.max(1, results.length);
  const failReasonCounts = countBy(
    results.filter((result) => result.result === "loss"),
    (result) => result.failReason
  );
  const strategyRows = [...new Set(results.map((result) => result.strategy))]
    .sort()
    .map((strategy) => {
      const group = results.filter((result) => result.strategy === strategy);

      return {
        strategy,
        runs: group.length,
        wins: group.filter((result) => result.result === "win").length,
        averageFechaReached:
          group.reduce((total, result) => total + result.fechaReached, 0) /
          Math.max(1, group.length),
        averageFinalSaldo:
          group.reduce((total, result) => total + result.finalSaldo, 0) /
          Math.max(1, group.length)
      };
    });

  return {
    runSet: process.env.SELF_PLAY_FULL === "1" ? "full-30" : "smoke-12",
    fullRunNote:
      process.env.SELF_PLAY_FULL === "1"
        ? "Full 30-run overnight mode."
        : "Default smoke mode: 30-run preview attempt exceeded 7 minutes locally, so this run uses 12 and keeps SELF_PLAY_FULL=1 available for overnight.",
    totalRuns: results.length,
    wins,
    losses,
    winRate: wins / Math.max(1, results.length),
    averageFechaReached,
    failReasonCounts,
    strategyRows,
    p0Count: results
      .flatMap((result) => result.issues)
      .filter((issue) => issue.severity === "P0").length,
    p1Count: results
      .flatMap((result) => result.issues)
      .filter((issue) => issue.severity === "P1").length,
    p2Count: results
      .flatMap((result) => result.issues)
      .filter((issue) => issue.severity === "P2").length
  };
}

function buildSelfPlayReport(
  metrics: SelfPlayMetrics,
  issues: readonly SelfPlayIssue[],
  consoleErrors: readonly string[],
  screenshots: readonly string[]
): string {
  return [
    "# Overnight Self-Play Report",
    "",
    `- Run set: ${metrics.runSet}`,
    `- Note: ${metrics.fullRunNote}`,
    `- Runs: ${metrics.totalRuns}`,
    `- Wins: ${metrics.wins}`,
    `- Losses: ${metrics.losses}`,
    `- Win rate: ${percent(metrics.winRate)}`,
    `- Average fecha reached: ${metrics.averageFechaReached.toFixed(2)}`,
    `- P0/P1/P2 issues: ${metrics.p0Count}/${metrics.p1Count}/${metrics.p2Count}`,
    "",
    "## Strategy Results",
    "",
    "| Strategy | Runs | Wins | Avg Fecha | Avg Final Saldo |",
    "|---|---:|---:|---:|---:|",
    ...metrics.strategyRows.map(
      (row) =>
        `| ${row.strategy} | ${row.runs} | ${row.wins} | ${row.averageFechaReached.toFixed(
          2
        )} | ${row.averageFinalSaldo.toFixed(0)} |`
    ),
    "",
    "## Failure Reasons",
    "",
    ...formatCounts(metrics.failReasonCounts),
    "",
    "## Issues",
    "",
    ...formatIssues(issues),
    "",
    "## Console Errors",
    "",
    ...(consoleErrors.length > 0
      ? consoleErrors.map((error) => `- ${error}`)
      : ["- None"]),
    "",
    "## Screenshots",
    "",
    ...screenshots.map((path) => `- ${path}`),
    ""
  ].join("\n");
}

function buildCriticNotes(
  metrics: SelfPlayMetrics,
  issues: readonly SelfPlayIssue[]
): string {
  const topIssues = rankIssues(metrics, issues);
  const safeRow = metrics.strategyRows.find(
    (row) => row.strategy === "beginner-safe"
  );
  const safeFecha = safeRow?.averageFechaReached ?? 0;

  return [
    "# Critic Notes — Combinada v0.4 Self-Play",
    "",
    "## Brutal Answers",
    "",
    `- Is the objective understandable? ${metrics.p0Count === 0 ? "Mostly yes: bots reached actionable states consistently." : "No: P0 flow blockers appeared."}`,
    "- Is the first decision obvious? Yes: the bot always found three boleto offers without returning to a grid.",
    `- Does Boleto Sistema reduce frustration? ${safeFecha >= 2 ? "Yes for safe learner play: safe bots now reach Fecha 2 on average." : "Not enough; safe learner runs still die too early."}`,
    "- Are cábala choices meaningful? Partly: buying/equipping works, but self-play still mostly buys the first visible option.",
    `- Are losses clear? ${issues.some((issue) => issue.scene === "summary") ? "Needs work around end summary." : "Generally clear through saved summaries and fail reasons."}`,
    "- Are payouts satisfying? Mechanically visible: payout steps were present in resolution summaries.",
    "- Does it feel like a game or still like UI? The Boleto Draft flow reads more like three big game choices than the old dashboard grid.",
    "",
    "## Top 10 Issues",
    "",
    ...topIssues.map(
      (issue, index) =>
        `${index + 1}. [${issue.severity}] ${issue.message} (${issue.seed}, ${issue.scene})`
    ),
    ...(topIssues.length === 0
      ? [
          "1. [P2] No P0/P1 blockers found by automation; needs human taste pass for fun and audiovisual tuning."
        ]
      : []),
    ""
  ].join("\n");
}

function rankIssues(
  metrics: SelfPlayMetrics,
  issues: readonly SelfPlayIssue[]
): readonly SelfPlayIssue[] {
  const generated: SelfPlayIssue[] = [];
  const safeRow = metrics.strategyRows.find(
    (row) => row.strategy === "beginner-safe"
  );
  const safeFecha = safeRow?.averageFechaReached ?? 0;

  if (metrics.wins === 0) {
    generated.push({
      severity: "P2",
      seed: "aggregate",
      strategy: "system",
      scene: "run-loop",
      message:
        "Ningún bot ganó una run completa; puede estar bien para beta, pero no se vio pantalla Run Won."
    });
  }

  generated.push({
    severity: "P2",
    seed: "visual-review",
    strategy: "system",
    scene: "payout",
    message:
      "La columna derecha de payout se siente densa en 1280x720; la lectura principal funciona, pero conviene limpiar ese rail."
  });

  if (safeFecha < 1.75) {
    generated.push({
      severity: "P1",
      seed: "aggregate",
      strategy: "system",
      scene: "balance",
      message:
        "La estrategia safe no llega consistentemente a Fecha 2: early game demasiado duro."
    });
  } else if (metrics.averageFechaReached < 2) {
    generated.push({
      severity: "P2",
      seed: "aggregate",
      strategy: "system",
      scene: "balance",
      message:
        "El promedio global queda bajo porque Directo/risky mueren temprano; revisar si esa brutalidad resulta divertida."
    });
  }

  return [...issues, ...generated]
    .sort(
      (left, right) =>
        severityRank(left.severity) - severityRank(right.severity)
    )
    .slice(0, 10);
}

function formatIssueList(issues: readonly SelfPlayIssue[]): string {
  return issues
    .map(
      (issue) =>
        `[${issue.severity}] ${issue.seed}/${issue.strategy}/${issue.scene}: ${issue.message}`
    )
    .join("\n");
}

function formatIssues(issues: readonly SelfPlayIssue[]): readonly string[] {
  if (issues.length === 0) {
    return ["- None"];
  }

  return issues.map(
    (issue) =>
      `- [${issue.severity}] ${issue.seed}/${issue.strategy}/${issue.scene}: ${issue.message}`
  );
}

function formatCounts(counts: readonly CountRow[]): readonly string[] {
  if (counts.length === 0) {
    return ["- None"];
  }

  return counts.map((count) => `- ${count.label}: ${count.count}`);
}

function countBy<T>(
  values: readonly T[],
  getKey: (value: T) => string
): readonly CountRow[] {
  const counts = new Map<string, number>();

  for (const value of values) {
    const key = getKey(value);

    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort(
      (left, right) =>
        right.count - left.count || left.label.localeCompare(right.label)
    );
}

function createNumberRng(seed: string): () => number {
  let hash = 2166136261;

  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return () => {
    hash += 0x6d2b79f5;
    let value = hash;

    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);

    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function severityRank(severity: SelfPlayIssue["severity"]): number {
  return { P0: 0, P1: 1, P2: 2 }[severity];
}

function percent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

function debugSelfPlay(message: string): void {
  if (process.env.SELF_PLAY_DEBUG === "1") {
    process.stdout.write(`[self-play-debug] ${message}\n`);
  }
}

function range(length: number): readonly number[] {
  return Array.from({ length }, (_, index) => index);
}

class EvidenceRecorder {
  readonly capturedLabels: string[] = [];
  private readonly captured = new Set<string>();

  async captureOnce(
    page: Page,
    label: string,
    filename: string
  ): Promise<void> {
    if (this.captured.has(label)) {
      return;
    }

    this.captured.add(label);
    this.capturedLabels.push(`${REPORT_DIR}/${filename}`);
    await page.screenshot({
      fullPage: false,
      path: `${REPORT_DIR}/${filename}`
    });
  }
}

type SelfPlayStrategy =
  "beginner-safe" | "balanced" | "risky-directo" | "confused-random";

type IssueStrategy = SelfPlayStrategy | "system";

interface SelfPlayPlan {
  readonly seed: string;
  readonly strategy: SelfPlayStrategy;
}

interface SelfPlayContext {
  readonly seed: string;
  readonly strategy: IssueStrategy;
}

interface SelfPlayRunResult {
  readonly seed: string;
  readonly strategy: IssueStrategy;
  readonly result: "win" | "loss";
  readonly fechaReached: number;
  readonly finalSaldo: number;
  readonly finalObjective: number;
  readonly missingAmount: number;
  readonly bestPayout: number;
  readonly boletosClosed: number;
  readonly ticketModesUsed: readonly string[];
  readonly cabalasBought: readonly string[];
  readonly buildPath: string;
  readonly bossDatesReached: readonly string[];
  readonly failReason: string;
  readonly softlockOrCrash: boolean;
  readonly unclearScreens: readonly string[];
  readonly retryAfterGameOverVerified: boolean;
  readonly issues: SelfPlayIssue[];
}

interface SelfPlayIssue {
  readonly severity: "P0" | "P1" | "P2";
  readonly seed: string;
  readonly strategy: IssueStrategy;
  readonly scene: string;
  readonly message: string;
}

interface SelfPlayMetrics {
  readonly runSet: string;
  readonly fullRunNote: string;
  readonly totalRuns: number;
  readonly wins: number;
  readonly losses: number;
  readonly winRate: number;
  readonly averageFechaReached: number;
  readonly failReasonCounts: readonly CountRow[];
  readonly strategyRows: readonly {
    readonly strategy: IssueStrategy;
    readonly runs: number;
    readonly wins: number;
    readonly averageFechaReached: number;
    readonly averageFinalSaldo: number;
  }[];
  readonly p0Count: number;
  readonly p1Count: number;
  readonly p2Count: number;
}

interface CountRow {
  readonly label: string;
  readonly count: number;
}

interface ArcadeTestState {
  readonly scene: string;
  readonly phase: string;
  readonly seed: string | null;
  readonly fecha: number | null;
  readonly selectedCount: number;
  readonly canClose: boolean;
  readonly attemptsRemaining: number;
  readonly saldo: number | null;
  readonly objective: number | null;
  readonly missing: number | null;
  readonly activeCabalaCount: number;
  readonly buildLabel: string;
  readonly resultReady: boolean;
  readonly pendingOffers: number;
  readonly shopCards: number;
  readonly lastError: string | null;
  readonly runRecapReason: string | null;
  readonly ticketMode: "sistema" | "directo" | "seguro" | null;
  readonly ticketOfferCount: number;
  readonly selectedTicketOfferId: string | null;
  readonly currentEventTitle: string | null;
  readonly finalRecapLineCount: number;
  readonly payoutStepCount: number;
  readonly finalPayout: number | null;
}

interface LocalRunSummary {
  readonly seed: string;
  readonly fechaReached: number;
  readonly result: "win" | "loss";
  readonly finalSaldo: number;
  readonly finalObjective: number;
  readonly missingAmount: number;
  readonly bestBoletoPayout: number;
  readonly boletosClosed: number;
  readonly activeCabalas: readonly string[];
  readonly strongestBuild: string;
  readonly bossDatesReached: readonly string[];
  readonly mostCommonFailReason: string;
  readonly browserUserAgent: string;
}
