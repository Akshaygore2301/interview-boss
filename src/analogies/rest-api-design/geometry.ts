import {
  boxCorners,
  cylinder,
  fitProjection,
  insetPlan,
  iso,
  joinPaths,
  knurl,
  lineOnTop,
  pathOf,
  planOutline,
  ring,
  sideMatrix,
  sideSeam,
  slabOf,
  topTicks,
  type Flat,
  type Plan,
  type Point3,
} from "@/components/analogy/iso/iso-kit";
import { buildBenchBase } from "@/components/analogy/iso/parts";

// World layout in ~1 px units: x runs left-to-right along the kitchen pass,
// y runs back-to-front, z runs up. The bench top sits at z = 0.

export const WIDTH = 600;
export const HEIGHT = 340;
const AZIMUTH = 52;

export const BASE: Plan = { x: -182, y: -102, w: 374, d: 184, r: 10 };
const BASE_H = 9;
const FOOT_H = 5;

// Back-left menu board
const MENU: Plan = { x: -170, y: -92, w: 160, d: 8, r: 1.5 };
const MENU_H = 60;
const MENU_FACE = MENU.y + MENU.d;
export const MENU_ROW_Z = [45, 31, 17] as const;

// Back-right status semaphore tower
const TOWER: Plan = { x: 102, y: -88, w: 62, d: 28, r: 2 };
const TOWER_H = 62;
const TOWER_FACE = TOWER.y + TOWER.d;
export const STATUS_ROW_Z = [50, 37, 24, 11] as const;

// Pass counter bed along center-left to kitchen window
const BED: Plan = { x: -164, y: -15, w: 232, d: 30, r: 2 };
export const DECK = 10;

// Left station: 4 standard HTTP method stamp plungers
export const STAMP_X = [-130, -108, -86, -64] as const;
const BRIDGE_Z = 41;
const BRIDGE_H = 6;
export const STAMP_STROKE = 7;

// Kitchen window arch at the right end of the pass counter
const WINDOW_X = 56;
const WINDOW_H = 44;

// Ticket carriage travel coordinates
export const CARRIAGE_HOME_X = -146;
export const CARRIAGE_WINDOW_X = 50;

// Right-front serving tray and bowl coordinates
const TRAY: Plan = { x: 86, y: -12, w: 84, d: 68, r: 4 };
const TRAY_H = 8;
export const BOWL_CENTERS: readonly [number, number][] = [
  [110, 18],
  [146, 26],
];

export const P = fitProjection(
  [
    ...boxCorners(BASE, -BASE_H - FOOT_H, 0),
    ...boxCorners(MENU, 0, MENU_H + 4),
    ...boxCorners(TOWER, 0, TOWER_H + 5),
    ...boxCorners({ x: -150, y: -27, w: 104, d: 54, r: 0 }, 0, 64),
    ...boxCorners(
      { x: WINDOW_X - 2, y: -27, w: 14, d: 54, r: 0 },
      0,
      WINDOW_H + 14,
    ),
  ],
  WIDTH,
  HEIGHT,
  { pad: 28, azimuth: AZIMUTH },
);

const at = (point: Point3): Flat => iso(point, P);
const solid = (plan: Plan, z: number, h: number, steps = 4, bevel = 0) =>
  slabOf(plan, z, h, P, steps, bevel);

/* Base plinth */

export const BASE_ART = buildBenchBase(BASE, P, {
  baseH: BASE_H,
  footH: FOOT_H,
  labelX: -164,
  labelY: 58,
  labelW: 64,
  labelD: 12,
});

/* Back board: The Menu Board */

const MENU_ROW_FROM = MENU.x + 10;
const MENU_ROW_TO = MENU.x + MENU.w - 24;
const menuRowFrame = (z: number) =>
  pathOf(
    [
      at([MENU_ROW_FROM, MENU_FACE, z - 5]),
      at([MENU_ROW_TO, MENU_FACE, z - 5]),
      at([MENU_ROW_TO, MENU_FACE, z + 5]),
      at([MENU_ROW_FROM, MENU_FACE, z + 5]),
    ],
    true,
  );

export const MENU_ART = {
  brackets: [MENU.x + 12, MENU.x + MENU.w - 18].map((x) =>
    solid({ x, y: MENU_FACE, w: 6, d: 12, r: 1 }, 0, 14),
  ),
  panel: solid(MENU, 0, MENU_H, 3, 0.8),
  seam: sideSeam(MENU, 54, P, 3),
  cap: solid(
    { x: MENU.x - 2, y: MENU.y - 2, w: MENU.w + 4, d: MENU.d + 5, r: 1.5 },
    MENU_H,
    3.5,
    3,
    0.6,
  ),
  rows: joinPaths(MENU_ROW_Z.map(menuRowFrame)),
  rowText: MENU_ROW_Z.map((z) =>
    sideMatrix([MENU_ROW_FROM + 5, MENU_FACE], z - 2.2, P, "left"),
  ),
  lamps: MENU_ROW_Z.map((z) =>
    solid(
      { x: MENU_ROW_TO + 6, y: MENU_FACE, w: 8, d: 3.5, r: 1 },
      z - 3.5,
      7,
      3,
    ),
  ),
  screws: [
    at([MENU.x + 4.5, MENU_FACE, MENU_H - 4]),
    at([MENU.x + MENU.w - 4.5, MENU_FACE, MENU_H - 4]),
    at([MENU.x + 4.5, MENU_FACE, 5]),
    at([MENU.x + MENU.w - 4.5, MENU_FACE, 5]),
  ],
};

/* Back-right: Kitchen Status Semaphore Tower */

const TOWER_ROW_FROM = TOWER.x + 7;
const TOWER_ROW_TO = TOWER.x + TOWER.w - 20;
const towerRowFrame = (z: number) =>
  pathOf(
    [
      at([TOWER_ROW_FROM, TOWER_FACE, z - 4.5]),
      at([TOWER_ROW_TO, TOWER_FACE, z - 4.5]),
      at([TOWER_ROW_TO, TOWER_FACE, z + 4.5]),
      at([TOWER_ROW_FROM, TOWER_FACE, z + 4.5]),
    ],
    true,
  );

export const TOWER_ART = {
  plinth: solid(
    { x: TOWER.x - 3, y: TOWER.y - 3, w: TOWER.w + 6, d: TOWER.d + 6, r: 2 },
    0,
    5,
    4,
    0.6,
  ),
  body: solid(TOWER, 5, TOWER_H - 5, 4, 0.8),
  seam: sideSeam(TOWER, 32, P, 4),
  cap: solid(
    { x: TOWER.x - 2, y: TOWER.y - 2, w: TOWER.w + 4, d: TOWER.d + 4, r: 2 },
    TOWER_H,
    4,
    4,
    0.6,
  ),
  capGroove: planOutline(insetPlan(TOWER, 4), TOWER_H + 4, P, 4),
  capScrews: [
    at([TOWER.x + 3.5, TOWER.y + 3.5, TOWER_H + 4]),
    at([TOWER.x + TOWER.w - 3.5, TOWER.y + 3.5, TOWER_H + 4]),
    at([TOWER.x + 3.5, TOWER.y + TOWER.d - 3.5, TOWER_H + 4]),
    at([TOWER.x + TOWER.w - 3.5, TOWER.y + TOWER.d - 3.5, TOWER_H + 4]),
  ],
  rows: joinPaths(STATUS_ROW_Z.map(towerRowFrame)),
  rowText: STATUS_ROW_Z.map((z) =>
    sideMatrix([TOWER_ROW_FROM + 4.5, TOWER_FACE], z - 2.4, P, "left"),
  ),
  lamps: STATUS_ROW_Z.map((z) =>
    solid(
      { x: TOWER_ROW_TO + 5, y: TOWER_FACE, w: 8.5, d: 4, r: 1 },
      z - 3.5,
      7,
      3,
      0.4,
    ),
  ),
  faceScrews: [
    at([TOWER.x + 3.5, TOWER_FACE, TOWER_H - 4]),
    at([TOWER.x + TOWER.w - 3.5, TOWER_FACE, TOWER_H - 4]),
  ],
};

/* Center: Sliding Pass Counter & Rail */

const RAIL_BACK: Plan = { x: BED.x, y: BED.y - 3, w: BED.w, d: 3, r: 1 };
const RAIL_FRONT: Plan = { x: BED.x, y: BED.y + BED.d, w: BED.w, d: 3, r: 1 };
const SLOT_PLAN: Plan = { x: BED.x + 8, y: -4.5, w: BED.w - 16, d: 9, r: 2 };
const SLAT_XS = Array.from({ length: 24 }, (_, i) => BED.x + 12 + i * 9);
const PASS_TICKS = topTicks(
  BED.x + 12,
  BED.x + BED.w - 14,
  6,
  5,
  BED.y + BED.d,
  DECK,
  [2, 3.8],
  P,
  "x",
);

export const PASS_ART = {
  stop: solid(
    { x: BED.x - 4, y: BED.y - 1, w: 4, d: BED.d + 2, r: 1 },
    0,
    DECK + 5,
    2,
  ),
  railBack: solid(RAIL_BACK, 0, DECK + 4, 2),
  bed: solid(BED, 0, DECK, 3, 0.6),
  slot: planOutline(SLOT_PLAN, DECK, P, 3),
  slats: joinPaths(
    SLAT_XS.map((x) =>
      joinPaths([
        lineOnTop([x, BED.y], [x, SLOT_PLAN.y], DECK, P),
        lineOnTop(
          [x, SLOT_PLAN.y + SLOT_PLAN.d],
          [x, BED.y + BED.d],
          DECK,
          P,
        ),
      ]),
    ),
  ),
  minorTicks: PASS_TICKS.minor,
  majorTicks: PASS_TICKS.major,
  railFront: solid(RAIL_FRONT, 0, DECK + 4, 2),
  railScrews: [BED.x + 12, BED.x + 76, BED.x + 148, BED.x + BED.w - 12].map(
    (x) => at([x, RAIL_FRONT.y + 1.5, DECK + 4]),
  ),
};

/* Left station: Standard Method Stamp Rack (4 plungers on a bridge) */

const YOKE_XS = [-148, -54] as const;

export const STAMP_ART = {
  backPosts: YOKE_XS.map((x) =>
    solid({ x, y: -25, w: 7, d: 7, r: 1 }, 0, BRIDGE_Z, 3, 0.5),
  ),
  frontPosts: YOKE_XS.map((x) =>
    solid({ x, y: 18, w: 7, d: 7, r: 1 }, 0, BRIDGE_Z, 3, 0.5),
  ),
  yokes: YOKE_XS.map((x) =>
    solid(
      { x: x - 1, y: -27, w: 9, d: 54, r: 1.5 },
      BRIDGE_Z,
      BRIDGE_H,
      3,
      0.5,
    ),
  ),
  bridge: solid(
    { x: -147, y: -9, w: 100, d: 18, r: 1.5 },
    BRIDGE_Z,
    BRIDGE_H,
    3,
    0.6,
  ),
  bridgeGroove: planOutline(
    { x: -144, y: -6.5, w: 94, d: 13, r: 1 },
    BRIDGE_Z + BRIDGE_H,
    P,
    3,
  ),
  bridgeScrews: [
    at([-144.5, -22, BRIDGE_Z + BRIDGE_H]),
    at([-144.5, 22, BRIDGE_Z + BRIDGE_H]),
    at([-50.5, -22, BRIDGE_Z + BRIDGE_H]),
    at([-50.5, 22, BRIDGE_Z + BRIDGE_H]),
  ],
  bushings: STAMP_X.map((x) =>
    cylinder(x, 0, 4.6, BRIDGE_Z + BRIDGE_H, 3, P, 20, 0.4),
  ),
  labels: STAMP_X.map((x) => sideMatrix([x, 9], BRIDGE_Z + 1.4, P, "left")),
  plungers: STAMP_X.map((x) => ({
    // Stamp head bottom sits at z = 29; full stroke (7) contacts ticket top at z = 22.
    head: solid({ x: x - 6, y: -6, w: 12, d: 12, r: 1.4 }, 29, 4.5, 3, 0.4),
    lowerRod: cylinder(x, 0, 2.2, 33.5, BRIDGE_Z - 33.5, P, 16),
    upperRod: cylinder(x, 0, 2.2, BRIDGE_Z + BRIDGE_H + 3, 8, P, 16),
    cap: cylinder(x, 0, 5.2, BRIDGE_Z + BRIDGE_H + 11, 5, P, 20, 0.6),
    capKnurl: knurl(
      x,
      0,
      5.2,
      BRIDGE_Z + BRIDGE_H + 11.4,
      BRIDGE_Z + BRIDGE_H + 15.6,
      14,
      P,
    ),
    capRing: ring(x, 0, 3.2, BRIDGE_Z + BRIDGE_H + 16, P, 18),
  })),
};

/* Kitchen Pass Window Arch & Call Bell */

export const WINDOW_ART = {
  postBack: solid(
    { x: WINDOW_X, y: -25, w: 8, d: 7, r: 1 },
    0,
    WINDOW_H,
    3,
    0.5,
  ),
  postFront: solid(
    { x: WINDOW_X, y: 18, w: 8, d: 7, r: 1 },
    0,
    WINDOW_H,
    3,
    0.5,
  ),
  lintel: solid(
    { x: WINDOW_X - 2, y: -27, w: 12, d: 54, r: 1.5 },
    WINDOW_H,
    7,
    3,
    0.6,
  ),
  lintelScrews: [
    at([WINDOW_X + 4, -22, WINDOW_H + 7]),
    at([WINDOW_X + 4, 22, WINDOW_H + 7]),
  ],
  bellBase: cylinder(WINDOW_X + 4, 0, 5.5, WINDOW_H + 7, 2, P, 20, 0.3),
  bellDome: cylinder(WINDOW_X + 4, 0, 4.2, WINDOW_H + 9, 4, P, 20, 0.8),
  bellButton: at([WINDOW_X + 4, 0, WINDOW_H + 13]),
};

/* Moving Ticket Carriage & Order Puck (built at origin, moved via translateAlong) */

const SLED: Plan = { x: -12, y: -11, w: 24, d: 22, r: 2 };
const TICKET: Plan = { x: -8, y: -7, w: 16, d: 14, r: 1.2 };

export const CARRIAGE_ART = {
  halo: solid(SLED, DECK, 3, 3).fill,
  sled: solid(SLED, DECK, 3, 3, 0.4),
  wheels: [
    [-8, -8],
    [8, -8],
    [-8, 8],
    [8, 8],
  ].map(([x, y]) => at([x, y, DECK + 3])),
  ticket: solid(TICKET, DECK + 3, 9, 3, 0.5),
  ticketFrame: planOutline(insetPlan(TICKET, 2), DECK + 12, P, 3),
  ticketRules: joinPaths(
    [-3, 0, 3].map((y) =>
      lineOnTop([-4.5, y], [y === 0 ? 2.5 : 4.5, y], DECK + 12, P),
    ),
  ),
};

/* Right-front: Serving Dish Tray & Bowls */

export const TRAY_ART = {
  base: solid(TRAY, 0, TRAY_H, 4, 0.8),
  mat: planOutline(insetPlan(TRAY, 5), TRAY_H, P, 4),
  coasters: joinPaths(
    BOWL_CENTERS.map(([cx, cy]) => ring(cx, cy, 13.5, TRAY_H, P, 28)),
  ),
  screws: [
    at([TRAY.x + 3.5, TRAY.y + 3.5, TRAY_H]),
    at([TRAY.x + TRAY.w - 3.5, TRAY.y + 3.5, TRAY_H]),
    at([TRAY.x + 3.5, TRAY.y + TRAY.d - 3.5, TRAY_H]),
    at([TRAY.x + TRAY.w - 3.5, TRAY.y + TRAY.d - 3.5, TRAY_H]),
  ],
  rimBack: solid(
    { x: TRAY.x + 3, y: TRAY.y, w: TRAY.w - 6, d: 3, r: 1 },
    TRAY_H,
    3,
    2,
    0.4,
  ),
  rimFront: solid(
    { x: TRAY.x + 3, y: TRAY.y + TRAY.d - 3, w: TRAY.w - 6, d: 3, r: 1 },
    TRAY_H,
    3,
    2,
    0.4,
  ),
  handleLeft: solid(
    { x: TRAY.x - 3.5, y: TRAY.y + 22, w: 3.5, d: 24, r: 1 },
    5,
    5,
    2,
    0.4,
  ),
  handleRight: solid(
    { x: TRAY.x + TRAY.w, y: TRAY.y + 22, w: 3.5, d: 24, r: 1 },
    5,
    5,
    2,
    0.4,
  ),
};

export const BOWLS_ART = BOWL_CENTERS.map(([cx, cy]) => ({
  halo: cylinder(cx, cy, 12.5, TRAY_H - 0.3, 1, P, 24).fill,
  foot: cylinder(cx, cy, 8.5, TRAY_H, 2.2, P, 24, 0.3),
  body: cylinder(cx, cy, 12.2, TRAY_H + 2.2, 8.5, P, 28, 0.8),
  broth: cylinder(cx, cy, 9.6, TRAY_H + 10.7, 1.6, P, 24, 0.4),
  rim: ring(cx, cy, 10.8, TRAY_H + 10.7, P, 24),
}));
