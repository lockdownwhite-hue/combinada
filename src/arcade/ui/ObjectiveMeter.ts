import Phaser from "phaser";

import { drawCoin } from "./proceduralVisuals";
import { COLORS, FONTS, PALETTE } from "./theme";

import type { ArcadeSnapshot } from "../bridge/coreBridge";

export class ObjectiveMeter extends Phaser.GameObjects.Container {
  constructor(scene: Phaser.Scene, snapshot: ArcadeSnapshot) {
    super(scene, 60, 26);

    const run = snapshot.run;
    const width = 1160;
    const target = run?.closure.targetGuita ?? 1;
    const displayMax = Math.max(
      target,
      snapshot.ticket.balanceIfWon,
      run?.guita ?? 0,
      1
    );
    const progress = run ? Phaser.Math.Clamp(run.guita / displayMax, 0, 1) : 0;
    const targetProgress = Phaser.Math.Clamp(target / displayMax, 0, 1);
    const attemptRatio =
      snapshot.attempts.max > 0
        ? snapshot.attempts.remaining / snapshot.attempts.max
        : 0;
    const hasTicket = snapshot.ticket.legs.length > 0;
    const hopeful = hasTicket && snapshot.ticket.reachesTarget;
    const warning = hasTicket && !snapshot.ticket.reachesTarget;
    const belowTarget = Boolean(run && run.guita < target);
    const pulse = belowTarget
      ? 0.72 + Math.sin(scene.time.now * 0.014) * 0.2
      : 1;
    const meterColor = hopeful
      ? PALETTE.success
      : warning || belowTarget
        ? PALETTE.warning
        : PALETTE.money;
    const frame = scene.add
      .rectangle(0, 0, width, 72, PALETTE.panelDeep, 1)
      .setOrigin(0)
      .setStrokeStyle(3, meterColor, pulse);
    const hotBack = scene.add
      .rectangle(8, 8, width - 16, 24, PALETTE.cabinetBrown, 1)
      .setOrigin(0)
      .setStrokeStyle(1, PALETTE.cabinetTrim, 0.7);
    const fill = scene.add
      .rectangle(
        14,
        44,
        Math.max(6, (width - 28) * progress),
        13,
        meterColor,
        1
      )
      .setOrigin(0);
    const targetLineX = 14 + (width - 28) * targetProgress;
    const targetLine = scene.add
      .rectangle(targetLineX, 34, 6, 32, PALETTE.warning, 1)
      .setOrigin(0.5, 0);
    const attemptsBar = scene.add
      .rectangle(
        14,
        60,
        Math.max(4, (width - 28) * attemptRatio),
        5,
        snapshot.attempts.remaining <= 1 ? PALETTE.warning : PALETTE.money,
        1
      )
      .setOrigin(0);
    const title = scene.add.text(16, 8, `FECHA ${run?.fecha ?? "-"}`, {
      color: COLORS.money,
      fontFamily: FONTS.mono,
      fontSize: "18px",
      fontStyle: "900"
    });
    const coin = drawCoin(scene, 138, 20, 0.85);
    const saldo = scene.add.text(154, 8, `SALDO: ${money(run?.guita ?? 0)}`, {
      color: COLORS.textWarm,
      fontFamily: FONTS.mono,
      fontSize: "20px",
      fontStyle: "900"
    });
    const objetivo = scene.add.text(342, 8, `OBJETIVO: ${target}`, {
      color: COLORS.warningSoft,
      fontFamily: FONTS.mono,
      fontSize: "20px",
      fontStyle: "900"
    });
    const faltan = scene.add.text(
      584,
      8,
      `FALTAN: ${money(snapshot.ticket.missingNow)}`,
      {
        color:
          snapshot.ticket.missingNow > 0 ? COLORS.warningSoft : COLORS.success,
        fontFamily: FONTS.mono,
        fontSize: "20px",
        fontStyle: "900"
      }
    );
    const modifier = run?.currentMatchday.modifier;
    const boss = modifier?.boss;
    const modifierLabel = modifier
      ? scene.add.text(
          778,
          8,
          shortModifierLabel(modifier.stamp ?? modifier.name),
          {
            color: boss
              ? boss.kind === "final"
                ? COLORS.warningSoft
                : COLORS.mufaSoft
              : COLORS.money,
            fontFamily: FONTS.title,
            fontSize: boss ? "16px" : "14px",
            fontStyle: "900"
          }
        )
      : null;
    const attempts = scene.add.text(
      928,
      8,
      `BOLETOS: ${snapshot.attempts.remaining}/${snapshot.attempts.max}`,
      {
        color:
          snapshot.attempts.remaining <= 1 ? COLORS.warningSoft : COLORS.money,
        fontFamily: FONTS.mono,
        fontSize: "25px",
        fontStyle: "900"
      }
    );
    const objectiveThump =
      belowTarget && snapshot.attempts.remaining <= 1
        ? scene.add.circle(
            targetLineX,
            24,
            8 + Math.sin(scene.time.now * 0.018) * 2,
            PALETTE.warning,
            0.55
          )
        : null;

    this.add([
      frame,
      hotBack,
      fill,
      targetLine,
      attemptsBar,
      title,
      coin,
      saldo,
      objetivo,
      faltan,
      attempts
    ]);

    if (modifierLabel) {
      this.add(modifierLabel);
    }

    if (objectiveThump) {
      this.add(objectiveThump);
    }

    scene.add.existing(this);
  }
}

function money(value: number): string {
  return value.toFixed(0);
}

function shortModifierLabel(label: string): string {
  return label.length > 16 ? label.slice(0, 16) : label;
}
