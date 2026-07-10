import { mkdir } from "node:fs/promises";

import { expect, test, type Page } from "@playwright/test";

test.describe.configure({ mode: "serial" });
test.setTimeout(60_000);

const DRAFT_OFFERS = {
  seguro: { x: 208, y: 293, selectedCount: 2, mode: "seguro" },
  picante: { x: 472, y: 293, selectedCount: 3, mode: "sistema" },
  degenerado: { x: 736, y: 293, selectedCount: 4, mode: "directo" }
} as const;

test("plays the Phaser arcade vertical slice and captures screenshots", async ({
  page
}) => {
  await mkdir("reports/arcade-rebuild", { recursive: true });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");

  await expect(page.locator("canvas")).toBeVisible();
  await waitForArcadeState(page, { scene: "start" });
  await page.screenshot({
    fullPage: false,
    path: "reports/arcade-rebuild/01-start.png"
  });

  await clickGame(page, 640, 430);
  await waitForArcadeState(page, { scene: "matchday" });
  await waitForArcadeState(page, { ticketMode: "sistema" });
  await expectNoScroll(page);
  await page.waitForTimeout(950);
  await waitForArcadeState(page, { selectedCount: 0, canClose: false });
  await page.screenshot({
    fullPage: false,
    path: "reports/arcade-rebuild/02-empty-boleto.png"
  });

  await clickGame(page, 1072, 582);
  await waitForArcadeState(page, {
    scene: "matchday",
    selectedCount: 0,
    canClose: false,
    lastError: "Elegí 2 patas antes de cerrar."
  });
  await page.screenshot({
    fullPage: false,
    path: "reports/arcade-rebuild/05-close-disabled.png"
  });

  await chooseDraftOffer(page, "picante");
  await waitForArcadeState(page, {
    selectedCount: 3,
    canClose: true,
    ticketMode: "sistema"
  });
  await page.waitForTimeout(450);
  await page.screenshot({
    fullPage: false,
    path: "reports/arcade-rebuild/03-one-leg.png"
  });

  await page.waitForTimeout(450);
  await page.screenshot({
    fullPage: false,
    path: "reports/arcade-rebuild/04-two-legs-ready.png"
  });

  await clickGame(page, 1072, 582);
  await waitForArcadeState(page, { scene: "resolution" });
  await page.waitForFunction(() => {
    const state = window.__COMBINADA_ARCADE_STATE;

    return Boolean(
      state &&
      state.scene === "resolution" &&
      state.currentEventTitle &&
      state.legProgressCount > 0
    );
  });
  await page.screenshot({
    fullPage: false,
    path: "reports/arcade-rebuild/06-resolution.png"
  });

  await clickGame(page, 936, 570);
  await waitForArcadeState(page, { scene: "resolution" });
  await clickGame(page, 1100, 570);
  await waitForArcadeState(page, { resultReady: true });
  await waitForArcadeState(page, {
    resolutionModeLine: "SISTEMA 2/3",
    resolutionHitCounter: "2/3",
    payoutTone: "partial",
    finalRecapLineCount: 4
  });
  await page.waitForFunction(() => {
    const labels = window.__COMBINADA_ARCADE_STATE?.payoutCascadeLabels ?? [];

    return (
      labels[0] === "PATAS PEGADAS" &&
      labels.includes("MODO") &&
      labels.includes("COBRO") &&
      labels.includes("CUOTA / MULT") &&
      labels.includes("COMBO") &&
      labels.includes("CÁBALA") &&
      labels.includes("TOTAL") &&
      labels.includes("SALDO")
    );
  });
  await page.waitForFunction(() => {
    const state = window.__COMBINADA_ARCADE_STATE;

    return Boolean(
      state &&
      state.resultReady &&
      state.payoutStepCount > 0 &&
      state.finalPayout !== null
    );
  });
  await page.waitForTimeout(700);
  await page.screenshot({
    fullPage: false,
    path: "reports/arcade-rebuild/07-result-win.png"
  });

  await clickGame(page, 938, 592);
  await waitForArcadeState(page, { scene: "shop" });
  await page.screenshot({
    fullPage: false,
    path: "reports/arcade-rebuild/09-shop.png"
  });

  await clickGame(page, 140, 176);
  await clickGame(page, 1038, 602);
  await waitForArcadeState(page, { scene: "offer" });
  await page.screenshot({
    fullPage: false,
    path: "reports/arcade-rebuild/10-casa-offer.png"
  });

  await clickGame(page, 150, 190);
  await waitForArcadeState(page, { fecha: 2, scene: "matchday" });
});

test("captures a deterministic first-date loss screenshot", async ({
  page
}) => {
  await mkdir("reports/arcade-rebuild", { recursive: true });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  await waitForArcadeState(page, { scene: "start" });

  await clickGame(page, 640, 430);
  await waitForArcadeState(page, { scene: "matchday" });
  await page.waitForTimeout(950);
  await chooseDraftOffer(page, "degenerado");
  await waitForArcadeState(page, {
    selectedCount: 4,
    canClose: true,
    ticketMode: "directo"
  });
  await clickGame(page, 1072, 582);
  await waitForArcadeState(page, { scene: "resolution" });
  await clickGame(page, 1100, 570);
  await waitForArcadeState(page, { resultReady: true });
  await waitForArcadeState(page, {
    resolutionModeLine: "UNA PATA TIRÓ TODO",
    payoutTone: "loss",
    finalPayout: 0
  });
  await page.waitForFunction(() =>
    window.__COMBINADA_ARCADE_STATE?.payoutCascadeLabels.includes("SIN COBRO")
  );
  await page.screenshot({
    fullPage: false,
    path: "reports/arcade-rebuild/08-result-loss-if-easy-to-force.png"
  });
});

test("captures beta deployment screenshot set", async ({ page }) => {
  const folder = "reports/beta";

  await mkdir(folder, { recursive: true });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  await waitForArcadeState(page, { scene: "start" });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/start.png`
  });

  await clickGame(page, 640, 430);
  await waitForArcadeState(page, { scene: "matchday", fecha: 1 });
  await page.waitForTimeout(950);
  await page.screenshot({
    fullPage: false,
    path: `${folder}/matchday.png`
  });

  await chooseDraftOffer(page, "picante");
  await waitForArcadeState(page, {
    selectedCount: 3,
    canClose: true,
    ticketMode: "sistema"
  });
  await clickGame(page, 1072, 582);
  await waitForArcadeState(page, { scene: "resolution" });
  await page.waitForTimeout(700);
  await page.screenshot({
    fullPage: false,
    path: `${folder}/resolution.png`
  });

  await clickGame(page, 1100, 570);
  await waitForArcadeState(page, { resultReady: true });
  await clickGame(page, 938, 592);
  await waitForArcadeState(page, { scene: "shop" });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/shop.png`
  });

  await reloadToStart(page);
  await clickGame(page, 640, 430);
  await waitForArcadeState(page, { scene: "matchday" });
  await page.waitForTimeout(950);
  await loseOneTicket(page);
  await waitForArcadeState(page, { resultReady: true, attemptsRemaining: 1 });
  await clickGame(page, 1104, 592);
  await waitForArcadeState(page, { scene: "matchday", attemptsRemaining: 1 });
  await loseOneTicket(page);
  await waitForArcadeState(page, { resultReady: true, attemptsRemaining: 0 });
  await clickGame(page, 1104, 592);
  await waitForArcadeState(page, { scene: "gameover" });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/gameover.png`
  });
});

test("captures generated asset integration screenshots", async ({ page }) => {
  const folder = "reports/asset-integration";

  await mkdir(folder, { recursive: true });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  await waitForArcadeState(page, { scene: "start" });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/01-start-logo.png`
  });

  await clickGame(page, 640, 430);
  await waitForArcadeState(page, { scene: "matchday", fecha: 1 });
  await page.waitForTimeout(950);
  await page.screenshot({
    fullPage: false,
    path: `${folder}/02-matchday-badges-icons.png`
  });

  await grantCabala(page, "var-bendito");
  await waitForArcadeState(page, { activeCabalaCount: 1 });
  await page.waitForTimeout(350);
  await page.screenshot({
    fullPage: false,
    path: `${folder}/03-cabala-icons.png`
  });

  await closeWinningFirstTicket(page);
  await waitForArcadeState(page, { resultReady: true });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/04-resolution-stamps.png`
  });

  await reloadToStart(page);
  await clickGame(page, 640, 430);
  await waitForArcadeState(page, { scene: "matchday" });
  await jumpToFecha(page, 3);
  await waitForArcadeState(page, {
    scene: "matchday",
    modifierId: "boss-clasico-barrio"
  });
  await page.waitForTimeout(360);
  await page.screenshot({
    fullPage: false,
    path: `${folder}/05-boss-banner.png`
  });

  await reloadToStart(page);
  await clickGame(page, 640, 430);
  await waitForArcadeState(page, { scene: "matchday" });
  await page.waitForTimeout(950);
  await loseOneTicket(page);
  await waitForArcadeState(page, { resultReady: true, attemptsRemaining: 1 });
  await clickGame(page, 1104, 592);
  await waitForArcadeState(page, { scene: "matchday", attemptsRemaining: 1 });
  await loseOneTicket(page);
  await waitForArcadeState(page, { resultReady: true, attemptsRemaining: 0 });
  await clickGame(page, 1104, 592);
  await waitForArcadeState(page, { scene: "gameover" });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/06-gameover-branded.png`
  });

  await reloadToStart(page);
  await clickGame(page, 640, 430);
  await waitForArcadeState(page, { scene: "matchday" });
  await forceRunWon(page);
  await waitForArcadeState(page, { scene: "runwon" });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/07-runwon-branded.png`
  });
});

test("captures automated asset orchestration QA screenshots", async ({
  page
}) => {
  const folder = "reports/asset-orchestration";

  await mkdir(folder, { recursive: true });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  await waitForArcadeState(page, { scene: "start" });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/01-start.png`
  });

  await clickGame(page, 640, 430);
  await waitForArcadeState(page, { scene: "matchday", fecha: 1 });
  await page.waitForTimeout(950);
  await page.screenshot({
    fullPage: false,
    path: `${folder}/02-matchday-empty.png`
  });

  await chooseDraftOffer(page, "picante");
  await waitForArcadeState(page, {
    selectedCount: 3,
    canClose: true,
    ticketMode: "sistema"
  });
  await page.waitForTimeout(350);
  await page.screenshot({
    fullPage: false,
    path: `${folder}/03-matchday-selected.png`
  });

  await clickGame(page, 1072, 582);
  await waitForArcadeState(page, { scene: "resolution" });
  await page.waitForFunction(() => {
    const state = window.__COMBINADA_ARCADE_STATE;

    return Boolean(state?.currentEventTitle);
  });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/04-resolution.png`
  });

  await clickGame(page, 1100, 570);
  await waitForArcadeState(page, { resultReady: true });
  await page.waitForFunction(() => {
    const state = window.__COMBINADA_ARCADE_STATE;

    return Boolean(state?.payoutStepCount && state.payoutStepCount > 0);
  });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/05-payout.png`
  });

  await clickGame(page, 938, 592);
  await waitForArcadeState(page, { scene: "shop" });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/06-shop.png`
  });

  await reloadToStart(page);
  await clickGame(page, 640, 430);
  await waitForArcadeState(page, { scene: "matchday" });
  await page.waitForTimeout(950);
  await loseOneTicket(page);
  await waitForArcadeState(page, { resultReady: true, attemptsRemaining: 1 });
  await clickGame(page, 1104, 592);
  await waitForArcadeState(page, { scene: "matchday", attemptsRemaining: 1 });
  await loseOneTicket(page);
  await waitForArcadeState(page, { resultReady: true, attemptsRemaining: 0 });
  await clickGame(page, 1104, 592);
  await waitForArcadeState(page, { scene: "gameover" });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/07-gameover.png`
  });
});

test("captures animation orchestration screenshots and reduced motion smoke", async ({
  page
}) => {
  const folder = "reports/animation-orchestration";

  await mkdir(folder, { recursive: true });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  await waitForArcadeState(page, { scene: "start" });
  await clickGame(page, 640, 430);
  await waitForArcadeState(page, { scene: "matchday", fecha: 1 });
  await page.waitForTimeout(950);

  await chooseDraftOffer(page, "picante");
  await waitForArcadeState(page, {
    selectedCount: 3,
    canClose: true,
    ticketMode: "sistema"
  });
  await page.waitForTimeout(70);
  await page.screenshot({
    fullPage: false,
    path: `${folder}/01-market-select.png`
  });

  await reloadToStart(page);
  await clickGame(page, 640, 430);
  await waitForArcadeState(page, { scene: "matchday", fecha: 1 });
  await page.waitForTimeout(950);
  await clickGame(page, 1072, 582);
  await waitForArcadeState(page, { canClose: false });
  await page.waitForTimeout(70);
  await page.screenshot({
    fullPage: false,
    path: `${folder}/02-invalid-market.png`
  });

  await chooseDraftOffer(page, "picante");
  await waitForArcadeState(page, {
    selectedCount: 3,
    canClose: true,
    ticketMode: "sistema"
  });
  await clickGame(page, 1072, 582);
  await page.waitForTimeout(130);
  await page.screenshot({
    fullPage: false,
    path: `${folder}/03-close-boleto.png`
  });

  await waitForArcadeState(page, { scene: "resolution" });
  await page.waitForFunction(() => {
    const state = window.__COMBINADA_ARCADE_STATE;

    return Boolean(state?.currentEventTitle);
  });
  await page.waitForTimeout(120);
  await page.screenshot({
    fullPage: false,
    path: `${folder}/04-jugada-reveal.png`
  });

  await clickGame(page, 1100, 570);
  await waitForArcadeState(page, { resultReady: true });
  await page.waitForFunction(() => {
    const state = window.__COMBINADA_ARCADE_STATE;

    return Boolean(state?.payoutStepCount && state.payoutStepCount > 0);
  });
  await page.waitForTimeout(120);
  await page.screenshot({
    fullPage: false,
    path: `${folder}/07-payout-cascade.png`
  });

  await page.goto("/?fxlab=1");
  await expect(page.locator("canvas")).toBeVisible();
  await page.waitForTimeout(300);
  await clickGame(page, 190, 320);
  await page.waitForTimeout(90);
  await page.screenshot({
    fullPage: false,
    path: `${folder}/05-stamp-pego.png`
  });
  await clickGame(page, 440, 320);
  await page.waitForTimeout(90);
  await page.screenshot({
    fullPage: false,
    path: `${folder}/06-stamp-cayo.png`
  });
  await clickGame(page, 190, 460);
  await page.waitForTimeout(90);
  await page.screenshot({
    fullPage: false,
    path: `${folder}/08-cabala-activation.png`
  });
  await clickGame(page, 1220, 686);
  await expect
    .poll(async () =>
      page.evaluate(() =>
        window.localStorage.getItem("combinada.accessibility")
      )
    )
    .toContain("true");

  await page.goto("/");
  await waitForArcadeState(page, { scene: "start" });
  await clickGame(page, 640, 430);
  await waitForArcadeState(page, { scene: "matchday" });
  await jumpToFecha(page, 3);
  await waitForArcadeState(page, { scene: "matchday", fecha: 3 });
  await page.waitForTimeout(180);
  await page.screenshot({
    fullPage: false,
    path: `${folder}/09-boss-intro.png`
  });

  await reloadToStart(page);
  await clickGame(page, 640, 430);
  await waitForArcadeState(page, { scene: "matchday" });
  await page.waitForTimeout(950);
  await loseOneTicket(page);
  await waitForArcadeState(page, { resultReady: true, attemptsRemaining: 1 });
  await clickGame(page, 1104, 592);
  await waitForArcadeState(page, { scene: "matchday", attemptsRemaining: 1 });
  await loseOneTicket(page);
  await waitForArcadeState(page, { resultReady: true, attemptsRemaining: 0 });
  await clickGame(page, 1104, 592);
  await waitForArcadeState(page, { scene: "gameover" });
  await page.waitForTimeout(180);
  await page.screenshot({
    fullPage: false,
    path: `${folder}/10-gameover.png`
  });

  await reloadToStart(page);
  await clickGame(page, 640, 430);
  await waitForArcadeState(page, { scene: "matchday" });
  await forceRunWon(page);
  await waitForArcadeState(page, { scene: "runwon" });
  await page.waitForTimeout(180);
  await page.screenshot({
    fullPage: false,
    path: `${folder}/11-runwon.png`
  });
});

test("captures visual reset QA screenshots", async ({ page }) => {
  const folder = "reports/visual-reset";

  await mkdir(folder, { recursive: true });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  await waitForArcadeState(page, { scene: "start" });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/01-start.png`
  });

  await clickGame(page, 640, 430);
  await waitForArcadeState(page, { scene: "matchday", selectedCount: 0 });
  await page.waitForTimeout(950);
  await page.screenshot({
    fullPage: false,
    path: `${folder}/02-matchday-empty.png`
  });

  await chooseDraftOffer(page, "picante");
  await waitForArcadeState(page, {
    selectedCount: 3,
    canClose: true,
    ticketMode: "sistema"
  });
  await page.waitForTimeout(350);
  await page.screenshot({
    fullPage: false,
    path: `${folder}/03-matchday-two-legs.png`
  });

  await clickGame(page, 1072, 582);
  await waitForArcadeState(page, { scene: "resolution" });
  await page.waitForTimeout(700);
  await page.screenshot({
    fullPage: false,
    path: `${folder}/04-resolution.png`
  });

  await clickGame(page, 1100, 570);
  await waitForArcadeState(page, { resultReady: true });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/05-result.png`
  });

  await clickGame(page, 938, 592);
  await waitForArcadeState(page, { scene: "shop" });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/06-shop.png`
  });

  await clickGame(page, 247, 434);
  await clickGame(page, 1094, 602);
  await waitForArcadeState(page, { scene: "offer" });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/07-casa-offer.png`
  });

  await reloadToStart(page);
  await clickGame(page, 640, 430);
  await waitForArcadeState(page, { scene: "matchday" });
  await page.waitForTimeout(950);
  await loseOneTicket(page);
  await waitForArcadeState(page, { resultReady: true, attemptsRemaining: 1 });
  await clickGame(page, 1104, 592);
  await waitForArcadeState(page, { scene: "matchday", attemptsRemaining: 1 });
  await loseOneTicket(page);
  await waitForArcadeState(page, { resultReady: true, attemptsRemaining: 0 });
  await clickGame(page, 1104, 592);
  await waitForArcadeState(page, { scene: "gameover" });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/08-game-over.png`
  });
});

test("captures prompt 6.5 no-timer boss and dopamine screenshots", async ({
  page
}) => {
  const folder = "reports/arcade-rebuild/prompt-6-5";

  await mkdir(folder, { recursive: true });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  await waitForArcadeState(page, { scene: "start" });
  await clickGame(page, 640, 430);
  await waitForArcadeState(page, { scene: "matchday", attemptsRemaining: 2 });
  await page.waitForTimeout(950);
  await page.screenshot({
    fullPage: false,
    path: `${folder}/01-matchday-no-timer.png`
  });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/02-two-tickets-left.png`
  });

  await jumpToFecha(page, 3);
  await waitForArcadeState(page, {
    scene: "matchday",
    modifierId: "boss-clasico-barrio"
  });
  await page.waitForTimeout(360);
  await page.screenshot({
    fullPage: false,
    path: `${folder}/03-boss-date-intro.png`
  });

  await reloadToStart(page);
  await clickGame(page, 640, 430);
  await waitForArcadeState(page, { scene: "matchday" });
  await page.waitForTimeout(950);
  await chooseDraftOffer(page, "picante");
  await waitForArcadeState(page, {
    selectedCount: 3,
    canClose: true,
    ticketMode: "sistema"
  });
  await clickGame(page, 1072, 582);
  await waitForArcadeState(page, { scene: "resolution" });
  await page.waitForTimeout(650);
  await page.screenshot({
    fullPage: false,
    path: `${folder}/04-resolution-live-event.png`
  });
  await clickGame(page, 936, 570);
  await page.waitForTimeout(900);
  await page.screenshot({
    fullPage: false,
    path: `${folder}/05-var-suspense.png`
  });
  await clickGame(page, 1100, 570);
  await waitForArcadeState(page, { resultReady: true });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/06-payout-breakdown.png`
  });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/07-combo-callout.png`
  });

  await reloadToStart(page);
  await clickGame(page, 640, 430);
  await waitForArcadeState(page, { scene: "matchday" });
  await jumpToFecha(page, 5);
  await waitForArcadeState(page, {
    scene: "matchday",
    modifierId: "boss-cierre-final"
  });
  await page.waitForTimeout(360);
  await page.screenshot({
    fullPage: false,
    path: `${folder}/08-final-boss.png`
  });

  await reloadToStart(page);
  await clickGame(page, 640, 430);
  await waitForArcadeState(page, { scene: "matchday" });
  await page.waitForTimeout(950);
  await loseOneTicket(page);
  await waitForArcadeState(page, { resultReady: true, attemptsRemaining: 1 });
  await clickGame(page, 1104, 592);
  await waitForArcadeState(page, { scene: "matchday", attemptsRemaining: 1 });
  await loseOneTicket(page);
  await waitForArcadeState(page, { resultReady: true, attemptsRemaining: 0 });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/09-loss-no-tickets.png`
  });
});

test("captures Liga de Cierre badge and rivalry screenshots", async ({
  page
}) => {
  const folder = "reports/arcade-rebuild/league-content";

  await mkdir(folder, { recursive: true });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  await waitForArcadeState(page, { scene: "start" });
  await clickGame(page, 640, 430);
  await waitForArcadeState(page, { scene: "matchday" });
  await page.waitForTimeout(950);
  await page.screenshot({
    fullPage: false,
    path: `${folder}/matchday-with-badges.png`
  });

  await jumpToRivalry(page);
  await waitForArcadeState(page, { scene: "matchday", hasRivalry: true });
  await page.waitForTimeout(450);
  await page.screenshot({
    fullPage: false,
    path: `${folder}/rivalry-match.png`
  });
});

test("captures cabala slots, shop drawer, build, and activation screenshots", async ({
  page
}) => {
  const folder = "reports/arcade-rebuild/cabalas";

  await mkdir(folder, { recursive: true });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  await waitForArcadeState(page, { scene: "start" });
  await clickGame(page, 640, 430);
  await waitForArcadeState(page, { scene: "matchday", activeCabalaCount: 0 });
  await page.waitForTimeout(950);
  await page.screenshot({
    fullPage: false,
    path: `${folder}/empty-slots.png`
  });

  await closeWinningFirstTicket(page);
  await waitForArcadeState(page, { resultReady: true });
  await clickGame(page, 938, 592);
  await waitForArcadeState(page, { scene: "shop" });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/shop-drawer.png`
  });

  await clickGame(page, 247, 434);
  await waitForArcadeState(page, { activeCabalaCount: 1 });
  await page.waitForTimeout(450);
  await page.screenshot({
    fullPage: false,
    path: `${folder}/cabala-bought.png`
  });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/build-active.png`
  });

  await reloadToStart(page);
  await clickGame(page, 640, 430);
  await waitForArcadeState(page, { scene: "matchday" });
  await grantCabala(page, "radio-am");
  await waitForArcadeState(page, { activeCabalaCount: 1 });
  await page.waitForFunction(() => {
    const state = window.__COMBINADA_ARCADE_STATE;

    return Boolean(
      state &&
      state.buildLabel === "RUMBO: MUFA" &&
      state.cabalaChargeLabels.includes("∞")
    );
  });
  await page.waitForTimeout(950);
  await closeWinningFirstTicket(page);
  await waitForArcadeState(page, {
    resultReady: true,
    cabalaActivationText: "Radio AM subió el cobro",
    cabalaModifierShown: true
  });
  await page.waitForFunction(() =>
    window.__COMBINADA_ARCADE_STATE?.payoutCascadeLabels.includes(
      "CÁBALA ACTIVADA"
    )
  );
  await page.screenshot({
    fullPage: false,
    path: `${folder}/cabala-activated.png`
  });
});

test("captures the full five-date run loop surfaces", async ({ page }) => {
  const folder = "reports/arcade-rebuild/full-loop";

  await mkdir(folder, { recursive: true });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  await waitForArcadeState(page, { scene: "start" });
  await clickGame(page, 640, 430);
  await waitForArcadeState(page, {
    scene: "matchday",
    fecha: 1,
    objective: 165
  });
  await page.waitForTimeout(950);
  await page.screenshot({
    fullPage: false,
    path: `${folder}/date-start.png`
  });

  await closeWinningFirstTicket(page);
  await waitForArcadeState(page, { resultReady: true });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/objective-success.png`
  });

  await clickGame(page, 938, 592);
  await waitForArcadeState(page, { scene: "shop" });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/shop.png`
  });

  await clickGame(page, 247, 434);
  await clickGame(page, 1038, 602);
  await waitForArcadeState(page, { scene: "offer", pendingOffers: 3 });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/casa-offer.png`
  });

  await clickGame(page, 150, 190);
  await waitForArcadeState(page, { scene: "matchday", fecha: 2 });
  await page.waitForTimeout(450);
  await page.screenshot({
    fullPage: false,
    path: `${folder}/next-date.png`
  });

  await reloadToStart(page);
  await clickGame(page, 640, 430);
  await waitForArcadeState(page, { scene: "matchday", fecha: 1 });
  await page.waitForTimeout(950);
  await loseOneTicket(page);
  await waitForArcadeState(page, { resultReady: true, attemptsRemaining: 1 });
  await clickGame(page, 1104, 592);
  await waitForArcadeState(page, { scene: "matchday", attemptsRemaining: 1 });
  await loseOneTicket(page);
  await waitForArcadeState(page, { resultReady: true, attemptsRemaining: 0 });
  await clickGame(page, 1104, 592);
  await waitForArcadeState(page, { scene: "gameover", phase: "failed" });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/game-over.png`
  });

  await reloadToStart(page);
  await clickGame(page, 640, 430);
  await waitForArcadeState(page, { scene: "matchday" });
  await forceRunWon(page);
  await waitForArcadeState(page, { scene: "runwon", phase: "won" });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/run-won.png`
  });
});

test("captures visual polish v2 screenshots", async ({ page }) => {
  const folder = "reports/arcade-rebuild/polish-v2";

  await mkdir(folder, { recursive: true });
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/");
  await waitForArcadeState(page, { scene: "start" });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/start.png`
  });

  await clickGame(page, 640, 430);
  await waitForArcadeState(page, { scene: "matchday", fecha: 1 });
  await page.waitForTimeout(950);
  await page.screenshot({
    fullPage: false,
    path: `${folder}/matchday.png`
  });

  await chooseDraftOffer(page, "picante");
  await waitForArcadeState(page, {
    selectedCount: 3,
    canClose: true,
    ticketMode: "sistema"
  });
  await page.waitForTimeout(300);
  await page.screenshot({
    fullPage: false,
    path: `${folder}/selected.png`
  });

  await clickGame(page, 1072, 582);
  await waitForArcadeState(page, { scene: "resolution" });
  await page.waitForTimeout(700);
  await page.screenshot({
    fullPage: false,
    path: `${folder}/resolution.png`
  });

  await clickGame(page, 1100, 570);
  await waitForArcadeState(page, { resultReady: true });
  await clickGame(page, 938, 592);
  await waitForArcadeState(page, { scene: "shop" });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/shop.png`
  });

  await clickGame(page, 247, 434);
  await clickGame(page, 1038, 602);
  await waitForArcadeState(page, { scene: "offer" });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/casa-offer.png`
  });

  await reloadToStart(page);
  await clickGame(page, 640, 430);
  await waitForArcadeState(page, { scene: "matchday" });
  await page.waitForTimeout(950);
  await loseOneTicket(page);
  await waitForArcadeState(page, { resultReady: true, attemptsRemaining: 1 });
  await clickGame(page, 1104, 592);
  await waitForArcadeState(page, { scene: "matchday", attemptsRemaining: 1 });
  await loseOneTicket(page);
  await waitForArcadeState(page, { resultReady: true, attemptsRemaining: 0 });
  await clickGame(page, 1104, 592);
  await waitForArcadeState(page, { scene: "gameover" });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/game-over.png`
  });

  await reloadToStart(page);
  await clickGame(page, 640, 430);
  await waitForArcadeState(page, { scene: "matchday" });
  await forceRunWon(page);
  await waitForArcadeState(page, { scene: "runwon" });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/run-won.png`
  });
});

test("pre-beta QA smoke path covers core run interactions", async ({
  page
}) => {
  const folder = "reports/pre-beta";

  await mkdir(folder, { recursive: true });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  await waitForArcadeState(page, { scene: "start" });
  await clickGame(page, 640, 430);
  await waitForArcadeState(page, { scene: "matchday", fecha: 1 });
  await page.waitForTimeout(1200);
  await waitForArcadeState(page, {
    scene: "matchday",
    phase: "ticket_open"
  });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/01-smoke-matchday.png`
  });

  await chooseDraftOffer(page, "seguro");
  await waitForArcadeState(page, {
    selectedCount: 2,
    canClose: true,
    ticketMode: "seguro"
  });
  await chooseDraftOffer(page, "picante");
  await waitForArcadeState(page, {
    selectedCount: 3,
    canClose: true,
    ticketMode: "sistema"
  });
  await clickGame(page, 1072, 582);
  await waitForArcadeState(page, { scene: "resolution" });
  await clickGame(page, 936, 570);
  await waitForArcadeState(page, { scene: "resolution" });
  await clickGame(page, 1100, 570);
  await waitForArcadeState(page, { resultReady: true });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/02-smoke-result.png`
  });

  await page.evaluate(() => {
    window.localStorage.setItem("combinada.lastSeed", "qa-conflict-1");
  });
  await reloadToStart(page);
  await clickGame(page, 640, 430);
  await waitForArcadeState(page, {
    scene: "matchday",
    seed: "qa-conflict-1"
  });
  await page.waitForTimeout(950);
  await forceConflictAttempt(page);
  await waitForArcadeState(page, {
    selectedCount: 1,
    lastError: "Eso se pisa con otra pata del mismo partido."
  });

  await page.evaluate(() => {
    window.localStorage.setItem("combinada.lastSeed", "cierre");
  });
  await reloadToStart(page);
  await clickGame(page, 640, 430);
  await waitForArcadeState(page, { scene: "matchday", seed: "cierre" });
  await page.waitForTimeout(950);
  await closeWinningFirstTicket(page);
  await waitForArcadeState(page, { resultReady: true });
  await clickGame(page, 938, 592);
  await waitForArcadeState(page, { scene: "shop" });
  await clickGame(page, 247, 434);
  await waitForArcadeState(page, { activeCabalaCount: 1 });
  await clickGame(page, 880, 602);
  await waitForArcadeState(page, { scene: "shop", shopCards: 3 });
  await page.screenshot({
    fullPage: false,
    path: `${folder}/03-smoke-shop.png`
  });
  await clickGame(page, 1094, 602);
  await waitForArcadeState(page, { scene: "offer", pendingOffers: 3 });
  await clickGame(page, 150, 190);
  await waitForArcadeState(page, { scene: "matchday", fecha: 2 });

  await reloadToStart(page);
  await clickGame(page, 640, 430);
  await waitForArcadeState(page, { scene: "matchday" });
  await page.waitForTimeout(950);
  await loseOneTicket(page);
  await waitForArcadeState(page, { resultReady: true, attemptsRemaining: 1 });
  await clickGame(page, 1104, 592);
  await waitForArcadeState(page, { scene: "matchday", attemptsRemaining: 1 });
  await loseOneTicket(page);
  await waitForArcadeState(page, { resultReady: true, attemptsRemaining: 0 });
  await clickGame(page, 1104, 592);
  await waitForArcadeState(page, { scene: "gameover" });
  const failedSeed = (await getArcadeState(page)).seed;

  await page.screenshot({
    fullPage: false,
    path: `${folder}/04-smoke-gameover.png`
  });
  await clickGame(page, 656, 598);
  await waitForArcadeState(page, { scene: "matchday", seed: failedSeed });
});

test("pre-beta shell handles mobile portrait and Phaser crash fallback", async ({
  page
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator(".rotate-device-notice")).toBeVisible();
  await expect(page.locator(".rotate-device-notice")).toContainText(
    "Girá el teléfono"
  );

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.evaluate(() => {
    window.dispatchEvent(
      new ErrorEvent("error", { error: new Error("qa forced crash") })
    );
  });
  await expect(page.getByRole("alert")).toContainText("La máquina se trabó");
  await expect(page.getByRole("button", { name: "Recargar" })).toBeVisible();
});

test("the arcade presentation is canvas-first with no dashboard scroll", async ({
  page
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  await expect(page.locator("canvas")).toHaveCount(1);
  await expect(page.locator(".cabina-layout")).toHaveCount(0);
  await waitForArcadeState(page, { scene: "start" });
  await clickGame(page, 640, 430);
  await waitForArcadeState(page, {
    scene: "matchday",
    ticketOfferCount: 3,
    manualMarketGridVisible: false
  });
  await expectNoScroll(page);
});

test("cábalas change Boleto Draft offers visibly", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  await waitForArcadeState(page, { scene: "start" });
  await clickGame(page, 640, 430);
  await waitForArcadeState(page, {
    scene: "matchday",
    ticketOfferCount: 3
  });

  await grantCabala(page, "silbato-torcido");
  await waitForArcadeState(page, {
    activeCabalaCount: 1,
    buildLabel: "RUMBO: TARJETAS"
  });
  await page.waitForFunction(() =>
    window.__COMBINADA_ARCADE_STATE?.ticketOfferInfluenceLabels.includes(
      "Silbato metió tarjetas"
    )
  );
});

async function clickGame(page: Page, x: number, y: number): Promise<void> {
  const canvas = page.locator("canvas");
  const box = await canvas.boundingBox();

  if (!box) {
    throw new Error("Canvas not ready.");
  }

  await page.mouse.click(
    box.x + (x / 1280) * box.width,
    box.y + (y / 720) * box.height
  );
}

async function reloadToStart(page: Page): Promise<void> {
  await page.reload();
  await waitForArcadeState(page, { scene: "start" });
}

async function jumpToFecha(page: Page, fecha: number): Promise<void> {
  await page.evaluate((targetFecha) => {
    window.__COMBINADA_ARCADE_DEV?.jumpToFecha(targetFecha);
  }, fecha);
}

async function jumpToRivalry(page: Page): Promise<void> {
  await page.evaluate(() => {
    window.__COMBINADA_ARCADE_DEV?.jumpToRivalry();
  });
}

async function grantCabala(page: Page, cabalaId: string): Promise<void> {
  await page.evaluate((id) => {
    window.__COMBINADA_ARCADE_DEV?.grantCabala(id);
  }, cabalaId);
}

async function forceConflictAttempt(page: Page): Promise<void> {
  await page.evaluate(() => {
    window.__COMBINADA_ARCADE_DEV?.forceConflictAttempt();
  });
}

async function forceRunWon(page: Page): Promise<void> {
  await page.evaluate(() => {
    window.__COMBINADA_ARCADE_DEV?.forceRunWon();
  });
}

async function chooseDraftOffer(
  page: Page,
  offer: keyof typeof DRAFT_OFFERS
): Promise<void> {
  const target = DRAFT_OFFERS[offer];

  await clickGame(page, target.x, target.y);
  await waitForArcadeState(page, {
    selectedCount: target.selectedCount,
    canClose: true,
    ticketMode: target.mode
  });
}

async function loseOneTicket(page: Page): Promise<void> {
  await chooseDraftOffer(page, "degenerado");
  await clickGame(page, 1072, 582);
  await waitForArcadeState(page, { scene: "resolution" });
  await clickGame(page, 1100, 570);
}

async function closeWinningFirstTicket(page: Page): Promise<void> {
  await chooseDraftOffer(page, "picante");
  await clickGame(page, 1072, 582);
  await waitForArcadeState(page, { scene: "resolution" });
  await clickGame(page, 1100, 570);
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
  readonly modifierId: string | null;
  readonly modifierStamp: string | null;
  readonly hasRivalry: boolean;
  readonly activeCabalaCount: number;
  readonly buildLabel: string;
  readonly buildStrength: number;
  readonly cabalaActivationText: string | null;
  readonly cabalaChargeLabels: readonly string[];
  readonly resultReady: boolean;
  readonly pendingOffers: number;
  readonly shopCards: number;
  readonly lastEvent: string | null;
  readonly lastError: string | null;
  readonly runRecapReason: string | null;
  readonly ticketMode: "sistema" | "directo" | "seguro" | null;
  readonly ticketTierCount: number;
  readonly ticketOfferCount: number;
  readonly selectedTicketOfferId: string | null;
  readonly ticketOfferInfluenceLabels: readonly string[];
  readonly manualMarketGridVisible: boolean;
  readonly currentEventTitle: string | null;
  readonly legProgressCount: number;
  readonly resolutionModeLine: string | null;
  readonly resolutionHitCounter: string | null;
  readonly resolutionProtectionLine: string | null;
  readonly rescuedLegCount: number;
  readonly finalRecapLineCount: number;
  readonly payoutTone: string | null;
  readonly payoutCascadeLabels: readonly string[];
  readonly cabalaModifierShown: boolean;
  readonly payoutStepCount: number;
  readonly finalPayout: number | null;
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

async function waitForArcadeState(
  page: Page,
  expected: Partial<ArcadeTestState>
): Promise<void> {
  await page.waitForFunction((expectedState) => {
    const state = window.__COMBINADA_ARCADE_STATE;

    if (!state) {
      return false;
    }

    return Object.entries(expectedState).every(
      ([key, value]) => state[key as keyof ArcadeTestState] === value
    );
  }, expected);
}

async function expectNoScroll(page: Page): Promise<void> {
  const hasScroll = await page.evaluate(() => {
    const root = document.scrollingElement;

    return root ? root.scrollHeight > window.innerHeight + 2 : false;
  });

  expect(hasScroll).toBe(false);
}
