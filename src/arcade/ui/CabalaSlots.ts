import Phaser from "phaser";

import { drawCabalaGlyph } from "./proceduralVisuals";
import { COLORS, FONTS, PALETTE } from "./theme";

import type { ArcadeSnapshot } from "../bridge/coreBridge";

export interface CabalaSlotsOptions {
  readonly pulseCabalaId?: string | null;
  readonly selectedCabalaId?: string | null;
  readonly showHint?: boolean;
}

export class CabalaSlots extends Phaser.GameObjects.Container {
  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    snapshot: ArcadeSnapshot,
    options: CabalaSlotsOptions = {}
  ) {
    super(scene, x, y);

    const frame = scene.add
      .rectangle(0, 0, 310, 132, PALETTE.mufaDark, 1)
      .setOrigin(0)
      .setStrokeStyle(3, PALETTE.mufa, 0.72);
    const titlePlate = scene.add
      .rectangle(74, -13, 126, 22, PALETTE.panelDeep, 0.96)
      .setStrokeStyle(1, PALETTE.mufa, 0.74);
    const title = scene.add.text(16, -21, "CÁBALAS", {
      color: COLORS.mufaSoft,
      fontFamily: FONTS.mono,
      fontSize: "13px",
      fontStyle: "900"
    });
    const hoveredIndex = options.showHint
      ? getHoveredSlotIndex(scene, x, y)
      : null;
    const slots = snapshot.cabalaSlots.map((slotView, index) => {
      const cabala = slotView.cabala;
      const isPulsing =
        Boolean(cabala) &&
        (options.pulseCabalaId === cabala?.id ||
          (options.pulseCabalaId === null && snapshot.cabalaActivation));
      const isSelected = options.selectedCabalaId === cabala?.id;
      const alpha =
        isPulsing && cabala ? 0.65 + Math.sin(scene.time.now * 0.02) * 0.3 : 1;
      const slotX = 45 + index * 72;
      const backplate = scene.add
        .rectangle(slotX, 56, 58, 78, cabala ? 0x170c1d : 0x09070a, 1)
        .setStrokeStyle(2, cabala ? slotView.buildColor : PALETTE.muted, 0.62);
      const socket = scene.add
        .circle(slotX, 56, 30, cabala ? 0x1e1324 : 0x09070a, 1)
        .setStrokeStyle(
          isSelected ? 4 : 2,
          cabala ? slotView.rarityColor : PALETTE.muted,
          cabala ? alpha : 0.7
        );
      const slot = scene.add
        .rectangle(slotX, 58, 48, 42, cabala ? 0x120817 : 0x09070a, 0.72)
        .setStrokeStyle(2, cabala ? slotView.buildColor : 0x6b5472, 0.62);
      const diode = scene.add
        .circle(
          slotX,
          46,
          12,
          cabala ? slotView.buildColor : 0x24172a,
          cabala ? alpha : 0.5
        )
        .setStrokeStyle(2, cabala ? slotView.rarityColor : PALETTE.muted);
      const icon = cabala
        ? drawCabalaGlyph(scene, slotX, 46, cabala, slotView.buildColor)
        : scene.add
            .text(slotX, 35, "○", {
              color: "#7d6683",
              fontFamily: FONTS.title,
              fontSize: "17px",
              fontStyle: "900"
            })
            .setOrigin(0.5, 0);
      const text = scene.add.text(
        22 + index * 72,
        68,
        cabala ? slotView.shortTag : "LIBRE",
        {
          color: cabala ? COLORS.text : "#7d6683",
          fontFamily: FONTS.mono,
          fontSize: "9px",
          fontStyle: "900"
        }
      );
      const upgradeMark =
        cabala && slotView.upgraded
          ? scene.add
              .text(slotX + 18, 30, "+", {
                color: "#f0c46d",
                fontFamily: FONTS.title,
                fontSize: "14px",
                fontStyle: "900"
              })
              .setOrigin(0.5)
          : null;
      const charges =
        cabala && slotView.charges
          ? scene.add
              .text(slotX + 22, 74, slotView.charges, {
                color: COLORS.money,
                fontFamily: FONTS.title,
                fontSize: "12px",
                fontStyle: "900"
              })
              .setOrigin(0.5)
          : null;

      return [
        backplate,
        socket,
        slot,
        diode,
        icon,
        text,
        ...(upgradeMark ? [upgradeMark] : []),
        ...(charges ? [charges] : [])
      ];
    });
    const build = drawBuildIdentity(scene, snapshot);
    const hint =
      hoveredIndex !== null
        ? drawSlotHint(scene, snapshot, hoveredIndex)
        : snapshot.cabalaActivation
          ? drawActivationHint(scene, snapshot.cabalaActivation.text)
          : [];

    this.add([frame, titlePlate, title, ...slots.flat(), ...build, ...hint]);
    scene.add.existing(this);
  }
}

function drawBuildIdentity(
  scene: Phaser.Scene,
  snapshot: ArcadeSnapshot
): Phaser.GameObjects.GameObject[] {
  const identity = snapshot.buildIdentity;
  const label = scene.add.text(14, 104, shortBuildLabel(identity.label), {
    color: identity.tag ? COLORS.textWarm : "#7d6683",
    fontFamily: FONTS.title,
    fontSize: "12px",
    fontStyle: "900"
  });
  const pips = [0, 1, 2].map((index) =>
    scene.add
      .circle(
        210 + index * 20,
        111,
        6,
        index < identity.strength ? identity.color : PALETTE.disabled,
        index < identity.strength ? 0.95 : 0.7
      )
      .setStrokeStyle(1, identity.color, index < identity.strength ? 1 : 0.35)
  );

  return [label, ...pips];
}

function shortBuildLabel(label: string): string {
  return label.length > 20 ? label.slice(0, 20) : label;
}

function drawSlotHint(
  scene: Phaser.Scene,
  snapshot: ArcadeSnapshot,
  hoveredIndex: number
): Phaser.GameObjects.GameObject[] {
  const slot = snapshot.cabalaSlots[hoveredIndex];

  if (!slot?.cabala) {
    return [
      scene.add
        .text(154, 86, "Socket libre", {
          color: "#7d6683",
          fontFamily: FONTS.mono,
          fontSize: "12px",
          fontStyle: "700"
        })
        .setOrigin(0.5)
    ];
  }

  return [
    scene.add
      .rectangle(154, 88, 278, 23, 0x070805, 0.94)
      .setStrokeStyle(1, slot.buildColor, 0.75),
    scene.add
      .text(154, 81, slot.effect, {
        color: COLORS.textWarm,
        fontFamily: FONTS.mono,
        fontSize: "12px",
        fontStyle: "900"
      })
      .setOrigin(0.5, 0)
  ];
}

function drawActivationHint(
  scene: Phaser.Scene,
  text: string
): Phaser.GameObjects.GameObject[] {
  return [
    scene.add
      .rectangle(154, 88, 278, 24, 0x2f1738, 0.94)
      .setStrokeStyle(2, 0xe8cdfa, 0.9),
    scene.add
      .text(154, 81, text.slice(0, 34), {
        color: COLORS.textWarm,
        fontFamily: FONTS.mono,
        fontSize: "12px",
        fontStyle: "900"
      })
      .setOrigin(0.5, 0)
  ];
}

function getHoveredSlotIndex(
  scene: Phaser.Scene,
  x: number,
  y: number
): number | null {
  const pointer = scene.input.activePointer;
  const pointerX = pointer.worldX;
  const pointerY = pointer.worldY;

  for (let index = 0; index < 4; index += 1) {
    const slotX = x + 45 + index * 72;
    const slotY = y + 56;

    if (
      pointerX >= slotX - 32 &&
      pointerX <= slotX + 32 &&
      pointerY >= slotY - 34 &&
      pointerY <= slotY + 34
    ) {
      return index;
    }
  }

  return null;
}
