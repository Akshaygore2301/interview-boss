import {
  boxCorners,
  coil,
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
  segment,
  sideMatrix,
  sideSeam,
  slabOf,
  topMatrix,
  type Flat,
  type Plan,
  type Point3,
} from "@/components/analogy/iso/iso-kit";
import { buildBenchBase, buildPuck } from "@/components/analogy/iso/parts";

// World layout (~1 px per unit). x runs left-to-right across the two lock bays,
// y runs from the back of the bench to the front, z runs up. Bench deck is z = 0.

export const WIDTH = 620;
export const HEIGHT = 360;
const AZIMUTH = 54;

export const BASE: Plan = { x: -186, y: -108, w: 372, d: 206, r: 10 };
const BASE_H = 9;
const FOOT_H = 5;

// Left Bay: Front-Desk Ledger Cabinet at the back
const LEDGER: Plan = { x: -172, y: -96, w: 120, d: 34, r: 2 };
const LEDGER_H = 54;
const LEDGER_FACE = LEDGER.y + LEDGER.d;
export const LEDGER_ROW_Z = [40, 27, 14];

// Raised wire conduit from Ledger (y = -62) to Left Session Lock (y = 8)
export const WIRE_X = -114;
export const WIRE_Y_START = 8; // at session lock back terminal
export const WIRE_Y_END = -60; // at ledger front terminal
export const WIRE_Z = 4;

// Left Bay: Cutaway Session Lock Housing
const LEFT_BED: Plan = { x: -170, y: 8, w: 138, d: 56, r: 2 };
const LOCK_FLOOR = 6;
const LOCK_WALL_H = 38;
export const LEFT_BOLT_RETRACT = -17;

// Right Bay: Detached Hotel Seal Reference Tray (no wire to desk)
const SEAL_TRAY: Plan = { x: 46, y: -92, w: 96, d: 30, r: 2 };

// Right Bay: Cutaway Offline Sealed-Card Lock (JWT)
const RIGHT_BED: Plan = { x: 24, y: 8, w: 148, d: 56, r: 2 };
export const RIGHT_BOLT_RETRACT = -17;

// Card slide travel along y (positive = out toward viewer, 0 = seated in slot)
export const CARD_TRAVEL_Y = 24;
export const GATE_LIFT_Z = 7;
export const PRISM_TRIP_Z = 4.5;

export const P = fitProjection(
  [
    ...boxCorners(BASE, -BASE_H - FOOT_H, 0),
    ...boxCorners(LEDGER, 0, LEDGER_H + 5),
    ...boxCorners(LEFT_BED, 0, LOCK_FLOOR + LOCK_WALL_H + 6),
    ...boxCorners(RIGHT_BED, 0, LOCK_FLOOR + LOCK_WALL_H + 6),
    ...boxCorners({ x: -162, y: 58, w: 28, d: 34, r: 0 }, 0, 24),
    ...boxCorners({ x: 32, y: 58, w: 28, d: 34, r: 0 }, 0, 24),
  ],
  WIDTH,
  HEIGHT,
  { pad: 24, azimuth: AZIMUTH },
);

const at = (point: Point3): Flat => iso(point, P);
const solid = (plan: Plan, z: number, h: number, steps = 4, bevel = 0) =>
  slabOf(plan, z, h, P, steps, bevel);

const frontSlotFrame = (
  x0: number,
  x1: number,
  y: number,
  z0: number,
  z1: number,
) =>
  pathOf(
    [at([x0, y, z0]), at([x1, y, z0]), at([x1, y, z1]), at([x0, y, z1])],
    true,
  );

/* Bench Plinth + Bay Divider */

export const BASE_ART = buildBenchBase(BASE, P, {
  baseH: BASE_H,
  footH: FOOT_H,
  labelX: -168,
  labelY: 74,
  labelW: 64,
  labelD: 12,
});

const DIVIDER: Plan = { x: -4, y: -98, w: 4, d: 184, r: 1 };
export const BENCH_DETAILS = {
  divider: solid(DIVIDER, 0, 2.5, 3, 0.4),
  dividerScrews: [-88, -28, 32, 76].map((y) => at([-2, y, 2.5])),
  leftMat: planOutline({ x: -176, y: -100, w: 164, d: 170, r: 4 }, 0, P, 4),
  rightMat: planOutline({ x: 10, y: -100, w: 166, d: 170, r: 4 }, 0, P, 4),
  leftBayText: topMatrix([-164, -14], 0.2, P, "x"),
  rightBayText: topMatrix([22, -14], 0.2, P, "x"),
};

/* Front-Desk Ledger Cabinet (Left Back) */

const LEDGER_ROW_FROM = LEDGER.x + 8;
const LEDGER_ROW_TO = LEDGER.x + LEDGER.w - 22;

const rowFrame = (z: number) =>
  frontSlotFrame(LEDGER_ROW_FROM, LEDGER_ROW_TO, LEDGER_FACE, z - 4.5, z + 4.5);

export const LEDGER_ART = {
  brackets: [LEDGER.x + 12, LEDGER.x + LEDGER.w - 18].map((x) =>
    solid({ x, y: LEDGER_FACE, w: 6, d: 10, r: 1 }, 0, 10, 3),
  ),
  body: solid(LEDGER, 0, LEDGER_H, 4, 0.8),
  seam: sideSeam(LEDGER, 10, P, 4),
  cap: solid(
    {
      x: LEDGER.x - 2,
      y: LEDGER.y - 2,
      w: LEDGER.w + 4,
      d: LEDGER.d + 5,
      r: 2,
    },
    LEDGER_H,
    3.5,
    4,
    0.6,
  ),
  capGroove: planOutline(insetPlan(LEDGER, 4), LEDGER_H + 3.5, P, 4),
  titleText: topMatrix([LEDGER.x + 14, LEDGER.y + 18], LEDGER_H + 3.6, P, "x"),
  rows: joinPaths(LEDGER_ROW_Z.map(rowFrame)),
  rowText: LEDGER_ROW_Z.map((z) =>
    sideMatrix([LEDGER_ROW_FROM + 3.5, LEDGER_FACE], z - 1.8, P, "left"),
  ),
  lamps: LEDGER_ROW_Z.map((z) =>
    solid(
      { x: LEDGER_ROW_TO + 5, y: LEDGER_FACE, w: 7, d: 3.5, r: 1 },
      z - 3.5,
      7,
      3,
      0.3,
    ),
  ),
  revokeStrike: segment(
    [LEDGER_ROW_FROM, LEDGER_FACE + 0.2, LEDGER_ROW_Z[0]!],
    [LEDGER_ROW_TO, LEDGER_FACE + 0.2, LEDGER_ROW_Z[0]!],
    P,
  ),
  revokeLatch: solid(
    { x: LEDGER.x + 2, y: LEDGER_FACE, w: 4.5, d: 3, r: 0.8 },
    LEDGER_ROW_Z[0]! - 3,
    6,
    3,
  ),
  terminal: solid(
    { x: WIRE_X - 5, y: LEDGER_FACE, w: 10, d: 6, r: 1 },
    0,
    9,
    3,
    0.4,
  ),
  screws: [
    at([LEDGER.x + 4, LEDGER_FACE, LEDGER_H - 4]),
    at([LEDGER.x + LEDGER.w - 4, LEDGER_FACE, LEDGER_H - 4]),
    at([LEDGER.x + 4, LEDGER_FACE, 5]),
    at([LEDGER.x + LEDGER.w - 4, LEDGER_FACE, 5]),
  ],
};

/* Raised Physical Wire Conduit (Left Bay) */

const CONDUIT_RAIL: Plan = {
  x: WIRE_X - 3.5,
  y: WIRE_Y_END,
  w: 7,
  d: WIRE_Y_START - WIRE_Y_END,
  r: 1,
};

export const CONDUIT_ART = {
  rail: solid(CONDUIT_RAIL, 0, WIRE_Z, 3, 0.4),
  clamps: [-48, -28, -8].map((y) =>
    solid({ x: WIRE_X - 6, y: y - 2.5, w: 12, d: 5, r: 1 }, 0, WIRE_Z + 2, 3),
  ),
  wireLine: segment(
    [WIRE_X, WIRE_Y_END, WIRE_Z + 0.4],
    [WIRE_X, WIRE_Y_START, WIRE_Z + 0.4],
    P,
  ),
  wireDots: [
    at([WIRE_X, WIRE_Y_END, WIRE_Z + 0.4]),
    at([WIRE_X, WIRE_Y_START, WIRE_Z + 0.4]),
  ],
  pulse: buildPuck([WIRE_X, WIRE_Y_START, WIRE_Z + 0.5], P, {
    w: 7,
    d: 7,
    h: 5,
    r: 1.5,
  }),
};

/* Left Bay: Cutaway Session Lock Housing */

const LEFT_READER: Plan = { x: -166, y: 16, w: 38, d: 44, r: 1.5 };
const LEFT_BACK_WALL: Plan = { x: -168, y: 10, w: 134, d: 6, r: 1 };
const LEFT_JAMB_X = -44;
const LEFT_BOLT_PLAN: Plan = { x: -72, y: 31, w: 30, d: 12, r: 1 };
const LEFT_SOLENOID = coil(-122, -78, [37, 21], 7.5, 6, "x", P, 14);
const LEFT_CARD_PLAN: Plan = { x: -158, y: 46, w: 22, d: 24, r: 1.2 };

export const LEFT_LOCK_ART = {
  bed: solid(LEFT_BED, 0, LOCK_FLOOR, 4, 0.6),
  bedGroove: planOutline(insetPlan(LEFT_BED, 4), LOCK_FLOOR, P, 4),
  backTerminal: solid(
    { x: WIRE_X - 5, y: 4, w: 10, d: 6, r: 1 },
    0,
    9,
    3,
    0.4,
  ),
  backWall: solid(LEFT_BACK_WALL, LOCK_FLOOR, LOCK_WALL_H, 3, 0.6),
  backWallScrews: [-160, -104, -40].map((x) =>
    at([x, LEFT_BACK_WALL.y + LEFT_BACK_WALL.d, LOCK_FLOOR + LOCK_WALL_H - 5]),
  ),
  readerBody: solid(LEFT_READER, LOCK_FLOOR, 28, 3, 0.6),
  readerCap: solid(
    {
      x: LEFT_READER.x - 1,
      y: LEFT_READER.y - 1,
      w: LEFT_READER.w + 2,
      d: LEFT_READER.d + 2,
      r: 1.5,
    },
    LOCK_FLOOR + 28,
    3,
    3,
    0.5,
  ),
  readerSlot: frontSlotFrame(
    LEFT_READER.x + 6,
    LEFT_READER.x + LEFT_READER.w - 6,
    LEFT_READER.y + LEFT_READER.d,
    LOCK_FLOOR + 11,
    LOCK_FLOOR + 15,
  ),
  readerText: topMatrix(
    [LEFT_READER.x + 4, LEFT_READER.y + 18],
    LOCK_FLOOR + 31.2,
    P,
    "x",
  ),
  statusLamp: solid(
    { x: LEFT_READER.x + 25, y: LEFT_READER.y + 30, w: 8, d: 8, r: 1.5 },
    LOCK_FLOOR + 31,
    3,
    3,
    0.4,
  ),
  solenoidMount: solid(
    { x: -124, y: 28, w: 48, d: 18, r: 1.2 },
    LOCK_FLOOR,
    7,
    3,
    0.4,
  ),
  solenoidCore: solid(
    { x: -122, y: 33, w: 44, d: 8, r: 1 },
    LOCK_FLOOR + 11,
    8,
    3,
  ),
  solenoidBack: LEFT_SOLENOID.back,
  solenoidFront: LEFT_SOLENOID.front,
  bolt: solid(LEFT_BOLT_PLAN, LOCK_FLOOR + 10, 10, 3, 0.5),
  boltGroove: planOutline(insetPlan(LEFT_BOLT_PLAN, 2.4), LOCK_FLOOR + 20, P, 3),
  jambBack: solid(
    { x: LEFT_JAMB_X, y: 16, w: 10, d: 14, r: 1 },
    LOCK_FLOOR,
    LOCK_WALL_H,
    3,
    0.5,
  ),
  jambFront: solid(
    { x: LEFT_JAMB_X, y: 44, w: 10, d: 16, r: 1 },
    LOCK_FLOOR,
    LOCK_WALL_H,
    3,
    0.5,
  ),
  jambLintel: solid(
    { x: LEFT_JAMB_X, y: 28, w: 10, d: 18, r: 1 },
    LOCK_FLOOR + 24,
    LOCK_WALL_H - 24,
    3,
    0.5,
  ),
  jambText: sideMatrix([LEFT_JAMB_X + 10, 44], LOCK_FLOOR + 20, P, "right"),
  card: solid(LEFT_CARD_PLAN, LOCK_FLOOR + 11.5, 2.2, 3, 0.3),
  cardStripe: lineOnTop(
    [LEFT_CARD_PLAN.x, LEFT_CARD_PLAN.y + 6],
    [LEFT_CARD_PLAN.x + LEFT_CARD_PLAN.w, LEFT_CARD_PLAN.y + 6],
    LOCK_FLOOR + 13.7,
    P,
  ),
  cardRules: joinPaths(
    [12, 16, 20].map((dy) =>
      lineOnTop(
        [LEFT_CARD_PLAN.x + 4, LEFT_CARD_PLAN.y + dy],
        [
          LEFT_CARD_PLAN.x + (dy === 16 ? 14 : 18),
          LEFT_CARD_PLAN.y + dy,
        ],
        LOCK_FLOOR + 13.7,
        P,
      ),
    ),
  ),
};

/* Right Bay: Detached Hotel Seal Reference Tray (Back-Right, Unwired) */

export const SEAL_TRAY_ART = {
  tray: solid(SEAL_TRAY, 0, 5, 4, 0.5),
  trayGroove: planOutline(insetPlan(SEAL_TRAY, 3), 5, P, 4),
  sealBase: cylinder(SEAL_TRAY.x + 22, SEAL_TRAY.y + 15, 9, 5, 4.5, P, 24, 0.4),
  sealStem: cylinder(SEAL_TRAY.x + 22, SEAL_TRAY.y + 15, 3.8, 9.5, 9, P, 18),
  sealKnob: cylinder(SEAL_TRAY.x + 22, SEAL_TRAY.y + 15, 6.2, 18.5, 4, P, 20, 0.4),
  keyPlate: solid(
    { x: SEAL_TRAY.x + 38, y: SEAL_TRAY.y + 6, w: 50, d: 18, r: 1.5 },
    5,
    2,
    3,
  ),
  keyPlateText: topMatrix(
    [SEAL_TRAY.x + 43, SEAL_TRAY.y + 17],
    7.2,
    P,
    "x",
  ),
  blankCaps: [-44, -14].map((y) => cylinder(96, y, 4.2, 0, 2.5, P, 16, 0.3)),
  blankRings: joinPaths([-44, -14].map((y) => ring(96, y, 6.2, 0, P, 20))),
};

/* Right Bay: Cutaway Offline Sealed-Card Lock (JWT) */

const RIGHT_READER: Plan = { x: 28, y: 16, w: 36, d: 44, r: 1.5 };
const RIGHT_BACK_WALL: Plan = { x: 26, y: 10, w: 144, d: 6, r: 1 };
const PRISM_BASE: Plan = { x: 70, y: 24, w: 24, d: 24, r: 2 };
const PRISM_BODY: Plan = { x: 74, y: 28, w: 16, d: 16, r: 1.5 };
const TUMBLER_CX = 114;
const TUMBLER_CY = 36;
const ROLE_GATE: Plan = { x: 104, y: 31, w: 22, d: 10, r: 1 };
const RIGHT_JAMB_X = 160;
const RIGHT_BOLT_PLAN: Plan = { x: 132, y: 31, w: 30, d: 12, r: 1 };
const RIGHT_CARD_PLAN: Plan = { x: 35, y: 46, w: 22, d: 24, r: 1.2 };

export const RIGHT_LOCK_ART = {
  bed: solid(RIGHT_BED, 0, LOCK_FLOOR, 4, 0.6),
  bedGroove: planOutline(insetPlan(RIGHT_BED, 4), LOCK_FLOOR, P, 4),
  backWall: solid(RIGHT_BACK_WALL, LOCK_FLOOR, LOCK_WALL_H, 3, 0.6),
  backWallScrews: [36, 98, 162].map((x) =>
    at([
      x,
      RIGHT_BACK_WALL.y + RIGHT_BACK_WALL.d,
      LOCK_FLOOR + LOCK_WALL_H - 5,
    ]),
  ),
  readerBody: solid(RIGHT_READER, LOCK_FLOOR, 28, 3, 0.6),
  readerCap: solid(
    {
      x: RIGHT_READER.x - 1,
      y: RIGHT_READER.y - 1,
      w: RIGHT_READER.w + 2,
      d: RIGHT_READER.d + 2,
      r: 1.5,
    },
    LOCK_FLOOR + 28,
    3,
    3,
    0.5,
  ),
  readerSlot: frontSlotFrame(
    RIGHT_READER.x + 6,
    RIGHT_READER.x + RIGHT_READER.w - 6,
    RIGHT_READER.y + RIGHT_READER.d,
    LOCK_FLOOR + 11,
    LOCK_FLOOR + 15,
  ),
  readerText: topMatrix(
    [RIGHT_READER.x + 4, RIGHT_READER.y + 18],
    LOCK_FLOOR + 31.2,
    P,
    "x",
  ),
  statusLamp: solid(
    { x: RIGHT_READER.x + 23, y: RIGHT_READER.y + 30, w: 8, d: 8, r: 1.5 },
    LOCK_FLOOR + 31,
    3,
    3,
    0.4,
  ),
  prismBase: solid(PRISM_BASE, LOCK_FLOOR, 6, 4, 0.4),
  prismBody: solid(PRISM_BODY, LOCK_FLOOR + 6, 15, 4, 0.6),
  prismCap: cylinder(
    PRISM_BODY.x + PRISM_BODY.w / 2,
    PRISM_BODY.y + PRISM_BODY.d / 2,
    5.5,
    LOCK_FLOOR + 21,
    3,
    P,
    20,
    0.4,
  ),
  prismBeam: segment(
    [RIGHT_READER.x + RIGHT_READER.w, 36, LOCK_FLOOR + 14],
    [PRISM_BODY.x, 36, LOCK_FLOOR + 14],
    P,
  ),
  prismFlag: solid(
    { x: PRISM_BODY.x + 5, y: PRISM_BODY.y + 5, w: 6, d: 6, r: 1 },
    LOCK_FLOOR + 21,
    5,
    3,
    0.3,
  ),
  tumblerBase: cylinder(TUMBLER_CX, TUMBLER_CY, 12, LOCK_FLOOR, 5, P, 24, 0.4),
  tumblerDrum: cylinder(
    TUMBLER_CX,
    TUMBLER_CY,
    9.5,
    LOCK_FLOOR + 5,
    18,
    P,
    24,
    0.5,
  ),
  tumblerKnurl: knurl(
    TUMBLER_CX,
    TUMBLER_CY,
    9.5,
    LOCK_FLOOR + 6,
    LOCK_FLOOR + 22,
    24,
    P,
  ),
  tumblerPin: cylinder(
    TUMBLER_CX,
    TUMBLER_CY,
    3.4,
    LOCK_FLOOR + 23,
    4,
    P,
    16,
    0.3,
  ),
  roleGate: solid(ROLE_GATE, LOCK_FLOOR + 10, 9, 3, 0.4),
  roleLink: segment(
    [PRISM_BODY.x + PRISM_BODY.w, 36, LOCK_FLOOR + 14],
    [TUMBLER_CX - 9.5, 36, LOCK_FLOOR + 14],
    P,
  ),
  bolt: solid(RIGHT_BOLT_PLAN, LOCK_FLOOR + 10, 10, 3, 0.5),
  boltGroove: planOutline(
    insetPlan(RIGHT_BOLT_PLAN, 2.4),
    LOCK_FLOOR + 20,
    P,
    3,
  ),
  jambBack: solid(
    { x: RIGHT_JAMB_X, y: 16, w: 10, d: 14, r: 1 },
    LOCK_FLOOR,
    LOCK_WALL_H,
    3,
    0.5,
  ),
  jambFront: solid(
    { x: RIGHT_JAMB_X, y: 44, w: 10, d: 16, r: 1 },
    LOCK_FLOOR,
    LOCK_WALL_H,
    3,
    0.5,
  ),
  jambLintel: solid(
    { x: RIGHT_JAMB_X, y: 28, w: 10, d: 18, r: 1 },
    LOCK_FLOOR + 24,
    LOCK_WALL_H - 24,
    3,
    0.5,
  ),
  doorLampRoom: solid(
    { x: RIGHT_JAMB_X + 2, y: 20, w: 6, d: 8, r: 1 },
    LOCK_FLOOR + LOCK_WALL_H,
    3,
    3,
    0.3,
  ),
  doorLampStaff: solid(
    { x: RIGHT_JAMB_X + 2, y: 46, w: 6, d: 8, r: 1 },
    LOCK_FLOOR + LOCK_WALL_H,
    3,
    3,
    0.3,
  ),
  jambTextRoom: sideMatrix([RIGHT_JAMB_X + 10, 26], LOCK_FLOOR + 34, P, "right"),
  jambTextStaff: sideMatrix(
    [RIGHT_JAMB_X + 10, 52],
    LOCK_FLOOR + 34,
    P,
    "right",
  ),
  card: solid(RIGHT_CARD_PLAN, LOCK_FLOOR + 11.5, 2.2, 3, 0.3),
  cardSeal: cylinder(
    RIGHT_CARD_PLAN.x + 15,
    RIGHT_CARD_PLAN.y + 8,
    3.5,
    LOCK_FLOOR + 13.7,
    1.8,
    P,
    16,
    0.3,
  ),
  cardTamper: solid(
    { x: RIGHT_CARD_PLAN.x + 3, y: RIGHT_CARD_PLAN.y + 13, w: 14, d: 7, r: 0.8 },
    LOCK_FLOOR + 13.7,
    1.2,
    3,
  ),
  cardRules: joinPaths(
    [15, 19].map((dy) =>
      lineOnTop(
        [RIGHT_CARD_PLAN.x + 4, RIGHT_CARD_PLAN.y + dy],
        [RIGHT_CARD_PLAN.x + (dy === 15 ? 16 : 12), RIGHT_CARD_PLAN.y + dy],
        LOCK_FLOOR + 13.7,
        P,
      ),
    ),
  ),
};
