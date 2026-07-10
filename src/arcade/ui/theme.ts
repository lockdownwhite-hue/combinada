export const PALETTE = {
  void: 0x050403,
  arcadeBlack: 0x080604,
  cabinetBrown: 0x17110c,
  cabinetTrim: 0x533c24,
  cabinetEdge: 0x2e2116,
  machineGreen: 0x0b2b16,
  machineGreenDark: 0x07120a,
  crtGreen: 0x7ce2a1,
  crtText: 0xecffe9,
  paper: 0xe8dcc0,
  paperFiber: 0xc9b993,
  paperInk: 0x21180f,
  money: 0xf0c46d,
  moneyDeep: 0x8f7250,
  warning: 0xd35f4d,
  warningDark: 0x4b1712,
  success: 0x66dd8f,
  successDark: 0x174e27,
  failure: 0xa73d32,
  mufa: 0xb789d8,
  mufaDark: 0x2f1738,
  muted: 0x7d6683,
  disabled: 0x3a3026,
  panel: 0x1a120f,
  panelDeep: 0x0b0907,
  blue: 0x78a9d8,
  orange: 0xe89754,
  text: 0xf4eddd,
  textWarm: 0xfff7de,
  textDim: 0x8f826f
} as const;

export const COLORS = {
  void: "#050403",
  text: "#f4eddd",
  textWarm: "#fff7de",
  textDim: "#8f826f",
  crt: "#7ce2a1",
  crtText: "#ecffe9",
  paperInk: "#21180f",
  money: "#f0c46d",
  warning: "#d35f4d",
  warningSoft: "#ffb2a6",
  success: "#66dd8f",
  successSoft: "#d9ffe2",
  mufa: "#b789d8",
  mufaSoft: "#e8cdfa"
} as const;

export const FONTS = {
  title: "Arial Black, Impact, Arial",
  mono: "Courier New, ui-monospace, monospace",
  ui: "Arial, Helvetica, sans-serif"
} as const;

export const RISK_COLORS = {
  favorable: PALETTE.success,
  picante: PALETTE.money,
  riesgosa: PALETTE.orange,
  "muy-dificil": PALETTE.warning,
  mufada: PALETTE.mufa
} as const;
