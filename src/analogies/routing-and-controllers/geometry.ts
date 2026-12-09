import {
  boxCorners,
  cylinder,
  fitProjection,
  insetPlan,
  iso,
  joinPaths,
  lineOnTop,
  pathOf,
  planOutline,
  segment,
  sideMatrix,
  sideSeam,
  slabOf,
  topTicks,
  type Flat,
  type Plan,
  type Point3,
} from "@/components/analogy/iso/iso-kit";
import { buildBenchBase } from "@/components/analogy/iso/parts";
import { ROUTES } from "./model";

// World layout in units of ~1 px. x runs left-to-right (reception -> shuttle ->
// department desks -> shared service ledger), y runs back-to-front (directory
// board -> 3 lanes -> 404 return bin), z runs up from the bench top (z = 0).

export const WIDTH = 620;
export const HEIGHT = 350;
const AZIMUTH = 55;

export const BASE: Plan = { x: -186, y: -110, w: 386, d: 214, r: 10 };
const BASE_H = 9;
const FOOT_H = 5;

// Back panel: Route Directory Board
const PANEL: Plan = { x: -170, y: -102, w: 146, d: 9, r: 1.5 };
const PANEL_H = 74;
const PANEL_FACE = PANEL.y + PANEL.d;
export const ROW_Z = [58, 44, 30, 15] as const;

// Left: Reception Intake Chute & Bell Counter
export const DECK = 12; // top surface of chute, shuttle carriage, and lanes
export const HOME_Y = -4; // aligns reception chute with middle lane
const CHUTE_BED: Plan = { x: -170, y: HOME_Y - 13, w: 146, d: 26, r: 2 };
const ARCH_X = -142;
const ARCH_H = 38;

// Center: Pneumatic Switch & Transfer Carriage
export const LANE_Y = [-48, -4, 40] as const;
export const BIN_404_Y = 76;
export const SHUTTLE_X = 0;

// Right: Three Department Lanes + Clerk Desks (Controllers)
const LANE_X = 20;
const LANE_W = 70;
const DESK_X = 90;
const DESK_W = 38;
const DESK_H = 21;

// Far right: Shared Service Ledger & Database Vault
const LEDGER_X = 140;
const LEDGER_W = 46;
const LEDGER_Y = -66;
const LEDGER_D = 124;
const VAULT_H = 16;
const SERVICE_H = 18;

// Front-center-right: 404 Return Bin
const BIN_404_CHUTE_X = 20;
const BIN_404_X = 36;
const BIN_404_W = 32;
const BIN_404_H = 22;

// Capsule waypoints along x
export const CAPSULE_START_X = -156;
export const CAPSULE_DESK_X = DESK_X - 11;
export const CAPSULE_404_X = BIN_404_X + 4;

export const P = fitProjection(
  [
    ...boxCorners(BASE, -BASE_H - FOOT_H, 0),
    ...boxCorners(PANEL, 0, PANEL_H + 4),
    ...boxCorners(
      { x: LEDGER_X, y: LEDGER_Y, w: LEDGER_W, d: LEDGER_D, r: 0 },
      0,
      VAULT_H + SERVICE_H + 8,
    ),
  ],
  WIDTH,
  HEIGHT,
  { pad: 26, azimuth: AZIMUTH },
);

const at = (point: Point3): Flat => iso(point, P);
const solid = (plan: Plan, z: number, h: number, steps = 4, bevel = 0) =>
  slabOf(plan, z, h, P, steps, bevel);

/* Base plinth */

export const BASE_ART = buildBenchBase(BASE, P, {
  baseH: BASE_H,
  footH: FOOT_H,
  labelX: -164,
  labelY: 74,
  labelW: 64,
  labelD: 13,
});

/* Back panel: Route Directory Board + mechanical scanner needle */

const ROW_FROM = PANEL.x + 12;
const ROW_TO = PANEL.x + PANEL.w - 20;
const rowFrame = (z: number) =>
  pathOf(
    [
      at([ROW_FROM, PANEL_FACE, z - 5]),
      at([ROW_TO, PANEL_FACE, z - 5]),
      at([ROW_TO, PANEL_FACE, z + 5]),
      at([ROW_FROM, PANEL_FACE, z + 5]),
    ],
    true,
  );

const SCAN_RAIL_X = PANEL.x - 5;
const SCANNER_HOME_Z = ROW_Z[0];

export const DIRECTORY_ART = {
  brackets: [PANEL.x + 10, PANEL.x + PANEL.w - 16].map((x) =>
    solid({ x, y: PANEL_FACE, w: 6, d: 11, r: 1 }, 0, 15, 3),
  ),
  panel: solid(PANEL, 0, PANEL_H, 3, 0.8),
  cap: solid(
    {
      x: PANEL.x - 2,
      y: PANEL.y - 2,
      w: PANEL.w + 4,
      d: PANEL.d + 5,
      r: 1.5,
    },
    PANEL_H,
    3.5,
    3,
    0.6,
  ),
  scannerRail: solid(
    { x: SCAN_RAIL_X, y: PANEL_FACE - 2, w: 4, d: 4, r: 0.8 },
    6,
    PANEL_H - 10,
    2,
  ),
  railStops: [4, PANEL_H - 4].map((z) =>
    solid(
      { x: SCAN_RAIL_X - 1, y: PANEL_FACE - 3, w: 6, d: 6, r: 1 },
      z,
      3,
      2,
    ),
  ),
  rows: joinPaths(ROW_Z.map(rowFrame)),
  fallbackDivider: segment(
    [PANEL.x, PANEL_FACE, 22.5],
    [PANEL.x + PANEL.w, PANEL_FACE, 22.5],
    P,
  ),
  rowText: ROW_Z.map((z) =>
    sideMatrix([ROW_FROM + 3, PANEL_FACE], z - 2, P, "left"),
  ),
  lamps: ROW_Z.map((z) =>
    solid({ x: ROW_TO + 5, y: PANEL_FACE, w: 8, d: 3.5, r: 1 }, z - 3.5, 7, 3),
  ),
  screws: [
    at([PANEL.x + 4, PANEL_FACE, PANEL_H - 4]),
    at([PANEL.x + PANEL.w - 4, PANEL_FACE, PANEL_H - 4]),
    at([PANEL.x + 4, PANEL_FACE, 6]),
    at([PANEL.x + PANEL.w - 4, PANEL_FACE, 6]),
  ],
  // Scanner carriage & pointer fin built at ROW_Z[0], moved via translateAlong(z)
  scannerCarriage: solid(
    { x: SCAN_RAIL_X - 1.5, y: PANEL_FACE - 1.5, w: 7, d: 6.5, r: 1 },
    SCANNER_HOME_Z - 3,
    6,
    3,
    0.4,
  ),
  scannerPointer: solid(
    { x: PANEL.x + 1, y: PANEL_FACE, w: 10, d: 3, r: 0.8 },
    SCANNER_HOME_Z - 1.6,
    3.2,
    2,
  ),
  scannerScrew: [at([SCAN_RAIL_X + 2, PANEL_FACE + 1.5, SCANNER_HOME_Z + 3])],
};

/* Left: Reception Intake Chute & hotel call bell */

const CHUTE_RAIL_BACK: Plan = {
  x: CHUTE_BED.x,
  y: CHUTE_BED.y - 3,
  w: CHUTE_BED.w,
  d: 3,
  r: 1,
};
const CHUTE_RAIL_FRONT: Plan = {
  x: CHUTE_BED.x,
  y: CHUTE_BED.y + CHUTE_BED.d,
  w: CHUTE_BED.w,
  d: 3,
  r: 1,
};
const CHUTE_SLATS = Array.from(
  { length: 17 },
  (_, i) => CHUTE_BED.x + 8 + i * 8,
);

const BELL_X = -52;
const BELL_Y = CHUTE_RAIL_FRONT.y + 16;

export const RECEPTION_ART = {
  bed: solid(CHUTE_BED, 0, DECK, 3, 0.6),
  slats: joinPaths(
    CHUTE_SLATS.map((x) =>
      lineOnTop([x, CHUTE_BED.y], [x, CHUTE_BED.y + CHUTE_BED.d], DECK, P),
    ),
  ),
  railBack: solid(CHUTE_RAIL_BACK, 0, DECK + 4, 2),
  railFront: solid(CHUTE_RAIL_FRONT, 0, DECK + 4, 2),
  railScrews: [
    CHUTE_BED.x + 10,
    CHUTE_BED.x + CHUTE_BED.w / 2,
    CHUTE_BED.x + CHUTE_BED.w - 10,
  ].map((x) => at([x, CHUTE_RAIL_FRONT.y + 1.5, DECK + 4])),
  postBack: solid(
    { x: ARCH_X, y: CHUTE_BED.y - 9, w: 7, d: 6, r: 1 },
    0,
    ARCH_H,
    3,
    0.5,
  ),
  postFront: solid(
    { x: ARCH_X, y: CHUTE_BED.y + CHUTE_BED.d + 3, w: 7, d: 6, r: 1 },
    0,
    ARCH_H,
    3,
    0.5,
  ),
  beam: solid(
    { x: ARCH_X - 1.5, y: CHUTE_BED.y - 10, w: 10, d: CHUTE_BED.d + 20, r: 1.5 },
    ARCH_H,
    6,
    3,
    0.5,
  ),
  beamScrews: [
    at([ARCH_X + 3.5, CHUTE_BED.y - 6, ARCH_H + 6]),
    at([ARCH_X + 3.5, CHUTE_BED.y + CHUTE_BED.d + 6, ARCH_H + 6]),
  ],
  // Reception desk call bell on a compact plinth beside the intake chute
  bellPlinth: solid(
    { x: BELL_X - 11, y: BELL_Y - 11, w: 22, d: 22, r: 2 },
    0,
    7,
    3,
    0.5,
  ),
  bellRim: cylinder(BELL_X, BELL_Y, 7.5, 7, 2.2, P, 22),
  bellDome: cylinder(BELL_X, BELL_Y, 6, 9.2, 4.2, P, 22, 0.8),
  bellButton: cylinder(BELL_X, BELL_Y, 1.8, 13.4, 1.6, P, 14),
};

/* Center: Pneumatic Switch & Transfer Carriage */

const SHUTTLE_PLAN: Plan = { x: -14, y: -13, w: 28, d: 26, r: 2 };
const RULER_PLAN: Plan = { x: -19, y: -64, w: 4, d: 154, r: 0.6 };
const RULER_TICKS = topTicks(
  -56,
  84,
  8,
  4,
  RULER_PLAN.x,
  2.2,
  [2.2, 3.6],
  P,
  "y",
);

export const SHUTTLE_ART = {
  rails: [-10, 7].map((x) =>
    solid({ x, y: -66, w: 3, d: 158, r: 1 }, 0, 3.5, 2),
  ),
  stops: [-70, 92].map((y) => solid({ x: -13, y, w: 26, d: 4, r: 1 }, 0, 7, 2)),
  ruler: solid(RULER_PLAN, 0, 2.2, 2),
  rulerMinor: RULER_TICKS.minor,
  rulerMajor: RULER_TICKS.major,
  // Carriage built centered at y = 0, translated by [0, shuttleY, 0]
  table: solid(SHUTTLE_PLAN, 3.5, DECK - 3.5, 3, 0.6),
  bumper: solid(
    { x: -12, y: -15, w: 24, d: 3, r: 0.8 },
    3.5,
    DECK - 1.5,
    2,
  ),
  groove: planOutline(insetPlan(SHUTTLE_PLAN, 3), DECK, P),
  wheels: [
    [-9, -9.5],
    [9, -9.5],
    [-9, 9.5],
    [9, 9.5],
  ].map(([x, y]) => at([x, y, DECK])),
};

/* Right: Three Department Lanes + Clerk Desks (Controllers) */

export const LANE_ART = ROUTES.map((route, i) => {
  const c = LANE_Y[i];
  const floor: Plan = { x: LANE_X, y: c - 12, w: LANE_W, d: 24, r: 1.5 };
  const desk: Plan = { x: DESK_X, y: c - 15, w: DESK_W, d: 30, r: 2 };
  const deskCap: Plan = {
    x: desk.x - 1,
    y: desk.y - 1,
    w: desk.w + 2,
    d: desk.d + 2,
    r: 2,
  };
  const lamp: Plan = {
    x: desk.x + desk.w - 10,
    y: desk.y + 4,
    w: 6,
    d: 6,
    r: 1.2,
  };
  const bridge: Plan = {
    x: DESK_X + DESK_W,
    y: c - 5,
    w: LEDGER_X - (DESK_X + DESK_W),
    d: 10,
    r: 1,
  };

  return {
    floor: solid(floor, 0, DECK, 3),
    slats: joinPaths(
      Array.from({ length: 8 }, (_, k) => LANE_X + 6 + k * 8).map((x) =>
        lineOnTop([x, floor.y], [x, floor.y + floor.d], DECK, P),
      ),
    ),
    wallBack: solid(
      { x: LANE_X, y: c - 15, w: LANE_W, d: 3, r: 1 },
      0,
      DECK + 5,
      2,
    ),
    wallFront: solid(
      { x: LANE_X, y: c + 12, w: LANE_W, d: 3, r: 1 },
      0,
      DECK + 5,
      2,
    ),
    deskBody: solid(desk, 0, DESK_H - 3, 4, 0.6),
    deskCap: solid(deskCap, DESK_H - 3, 3, 4, 0.5),
    deskGroove: planOutline(insetPlan(deskCap, 3.5), DESK_H, P, 3),
    deskScrews: [
      at([deskCap.x + 3, deskCap.y + 3, DESK_H]),
      at([deskCap.x + deskCap.w - 3, deskCap.y + deskCap.d - 3, DESK_H]),
    ],
    lamp: solid(lamp, DESK_H, 2.8, 3, 0.4),
    bridge: solid(bridge, 0, 10, 2, 0.4),
    bridgeSeam: lineOnTop([bridge.x, c], [bridge.x + bridge.w, c], 10, P),
    deskText: sideMatrix(
      [desk.x + 5, desk.y + desk.d],
      DESK_H - 11,
      P,
      "left",
    ),
    label: route.deskLabel,
  };
});

/* Far right: Shared Service Ledger & Database Vault */

const VAULT_PLAN: Plan = {
  x: LEDGER_X,
  y: LEDGER_Y,
  w: LEDGER_W,
  d: LEDGER_D,
  r: 2.5,
};
const SERVICE_PLAN: Plan = {
  x: LEDGER_X + 3,
  y: LEDGER_Y + 4,
  w: LEDGER_W - 6,
  d: LEDGER_D - 8,
  r: 2,
};
const SERVICE_CAP: Plan = {
  x: SERVICE_PLAN.x - 1,
  y: SERVICE_PLAN.y - 1,
  w: SERVICE_PLAN.w + 2,
  d: SERVICE_PLAN.d + 2,
  r: 2,
};
const SERVICE_TOP_Z = VAULT_H + SERVICE_H;
const SERVICE_GROOVE_PLAN = insetPlan(SERVICE_CAP, 4);
const SERVICE_LAMP_PLAN: Plan = {
  x: SERVICE_CAP.x + SERVICE_CAP.w - 11,
  y: SERVICE_CAP.y + SERVICE_CAP.d - 11,
  w: 7,
  d: 7,
  r: 1.5,
};
const BOOK_PLAN: Plan = {
  x: SERVICE_CAP.x + 8,
  y: SERVICE_CAP.y + 14,
  w: 22,
  d: 32,
  r: 1.5,
};

const DRAWER_YS = [-54, -18, 18] as const;
const drawerFrame = (y0: number) =>
  pathOf(
    [
      at([VAULT_PLAN.x + VAULT_PLAN.w, y0, 3]),
      at([VAULT_PLAN.x + VAULT_PLAN.w, y0 + 28, 3]),
      at([VAULT_PLAN.x + VAULT_PLAN.w, y0 + 28, VAULT_H - 3]),
      at([VAULT_PLAN.x + VAULT_PLAN.w, y0, VAULT_H - 3]),
    ],
    true,
  );

export const LEDGER_ART = {
  vault: solid(VAULT_PLAN, 0, VAULT_H, 4, 0.8),
  vaultSeam: sideSeam(VAULT_PLAN, VAULT_H * 0.5, P, 4),
  drawers: joinPaths(DRAWER_YS.map(drawerFrame)),
  drawerPulls: DRAWER_YS.map((y0) =>
    at([VAULT_PLAN.x + VAULT_PLAN.w, y0 + 14, VAULT_H * 0.5]),
  ),
  serviceBody: solid(SERVICE_PLAN, VAULT_H, SERVICE_H - 3, 4, 0.7),
  serviceCap: solid(SERVICE_CAP, SERVICE_TOP_Z - 3, 3, 4, 0.5),
  serviceGroove: planOutline(SERVICE_GROOVE_PLAN, SERVICE_TOP_Z, P, 4),
  // Vents run edge-to-edge across the top inset groove so every line terminates on a stroke
  serviceVents: joinPaths(
    [0, 1, 2, 3, 4].map((k) => {
      const y = SERVICE_GROOVE_PLAN.y + 62 + k * 7;
      return lineOnTop(
        [SERVICE_GROOVE_PLAN.x, y],
        [SERVICE_GROOVE_PLAN.x + SERVICE_GROOVE_PLAN.w, y],
        SERVICE_TOP_Z,
        P,
      );
    }),
  ),
  serviceScrews: [
    at([SERVICE_CAP.x + 3.5, SERVICE_CAP.y + 3.5, SERVICE_TOP_Z]),
    at([
      SERVICE_CAP.x + SERVICE_CAP.w - 3.5,
      SERVICE_CAP.y + 3.5,
      SERVICE_TOP_Z,
    ]),
    at([
      SERVICE_CAP.x + 3.5,
      SERVICE_CAP.y + SERVICE_CAP.d - 3.5,
      SERVICE_TOP_Z,
    ]),
    at([
      SERVICE_CAP.x + SERVICE_CAP.w - 3.5,
      SERVICE_CAP.y + SERVICE_CAP.d - 3.5,
      SERVICE_TOP_Z,
    ]),
  ],
  serviceLamp: solid(SERVICE_LAMP_PLAN, SERVICE_TOP_Z, 3, 3, 0.4),
  // Rule-book / ledger sitting on top of the service housing
  bookBody: solid(BOOK_PLAN, SERVICE_TOP_Z, 5.5, 3, 0.4),
  bookSpine: solid(
    { x: BOOK_PLAN.x, y: BOOK_PLAN.y, w: 4, d: BOOK_PLAN.d, r: 0.8 },
    SERVICE_TOP_Z,
    6.2,
    2,
  ),
  bookInset: planOutline(insetPlan(BOOK_PLAN, 3), SERVICE_TOP_Z + 5.5, P, 2),
  ledgerText: sideMatrix(
    [SERVICE_PLAN.x + SERVICE_PLAN.w, SERVICE_PLAN.y + 74],
    VAULT_H + 6,
    P,
    "right",
  ),
};

/* Front-center-right: Side 404 Return Chute & Bin */

const BIN_404_FLOOR: Plan = {
  x: BIN_404_CHUTE_X,
  y: BIN_404_Y - 9,
  w: BIN_404_X - BIN_404_CHUTE_X,
  d: 18,
  r: 1,
};
const BIN_404_PLAN: Plan = {
  x: BIN_404_X,
  y: BIN_404_Y - 13,
  w: BIN_404_W,
  d: 26,
  r: 2,
};
const BIN_404_LAMP: Plan = {
  x: BIN_404_PLAN.x + BIN_404_PLAN.w - 9,
  y: BIN_404_PLAN.y + 4,
  w: 5.5,
  d: 5.5,
  r: 1,
};

export const BIN_404_ART = {
  floor: solid(BIN_404_FLOOR, 0, DECK, 2),
  wallBack: solid(
    {
      x: BIN_404_CHUTE_X,
      y: BIN_404_Y - 12,
      w: BIN_404_FLOOR.w,
      d: 3,
      r: 0.8,
    },
    0,
    DECK + 4,
    2,
  ),
  wallFront: solid(
    {
      x: BIN_404_CHUTE_X,
      y: BIN_404_Y + 9,
      w: BIN_404_FLOOR.w,
      d: 3,
      r: 0.8,
    },
    0,
    DECK + 4,
    2,
  ),
  bin: solid(BIN_404_PLAN, 0, BIN_404_H, 4, 0.8),
  binLid: planOutline(insetPlan(BIN_404_PLAN, 3), BIN_404_H, P, 3),
  binScrews: [
    at([BIN_404_PLAN.x + 3, BIN_404_PLAN.y + 3, BIN_404_H]),
    at([
      BIN_404_PLAN.x + BIN_404_PLAN.w - 3,
      BIN_404_PLAN.y + BIN_404_PLAN.d - 3,
      BIN_404_H,
    ]),
  ],
  lamp: solid(BIN_404_LAMP, BIN_404_H, 2.6, 3, 0.4),
  text: sideMatrix(
    [BIN_404_PLAN.x + BIN_404_PLAN.w, BIN_404_Y + 5],
    10,
    P,
    "right",
  ),
};

/* Subject: Guest request capsule, built at the origin and moved as a whole */

const CAPSULE: Plan = { x: -9.5, y: -8.5, w: 19, d: 17, r: 2.2 };
const CAPSULE_H = 12;

export const CAPSULE_ART = {
  halo: solid(CAPSULE, DECK, CAPSULE_H, 4).fill,
  box: solid(CAPSULE, DECK, CAPSULE_H, 4, 0.6),
  band: lineOnTop(
    [0, CAPSULE.y],
    [0, CAPSULE.y + CAPSULE.d],
    DECK + CAPSULE_H,
    P,
  ),
  label: planOutline(
    { x: -7, y: -5.2, w: 5.5, d: 10.4, r: 0.6 },
    DECK + CAPSULE_H,
    P,
    2,
  ),
  labelRule: joinPaths(
    [-2.4, 0, 2.4].map((y) =>
      lineOnTop([-5.2, y], [-2.8, y], DECK + CAPSULE_H, P),
    ),
  ),
};
