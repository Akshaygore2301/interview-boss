import {
  boxCorners,
  cylinder,
  fitProjection,
  insetPlan,
  iso,
  joinPaths,
  lineOnTop,
  planOutline,
  sideMatrix,
  sideSeam,
  slabOf,
  type Flat,
  type Plan,
  type Point3,
} from "@/components/analogy/iso/iso-kit";
import { buildBenchBase } from "@/components/analogy/iso/parts";

// World layout in ~1 px units: x runs left-to-right along the main conveyor,
// y runs from back (-y) to front (+y), z runs up from the bench deck (z = 0).

export const WIDTH = 620;
export const HEIGHT = 350;
const AZIMUTH = 54;

export const BASE: Plan = { x: -196, y: -62, w: 392, d: 162, r: 10 };
const BASE_H = 9;
const FOOT_H = 5;

export const DECK = 10;
export const BELT_Y = -18;
export const CHUTE_Y = 44;

const BELT: Plan = { x: -180, y: -32, w: 304, d: 28, r: 2 };
const CHUTE: Plan = { x: -96, y: 34, w: 220, d: 20, r: 2 };

// Checkpoint X centers along the main belt.
export const X_CAMERA = -124;
export const X_TURNSTILE = -60;
export const X_SIZER = 4;
export const X_PASSPORT = 68;

// Diversion spur X centers (positioned cleanly ahead of checkpoints 2, 3, 4).
export const SPUR_TURNSTILE_X = -82;
export const SPUR_SIZER_X = -18;
export const SPUR_PASSPORT_X = 46;

// Tray key positions.
export const TRAY_START_X = -164;
export const GATE_BAY_X = 150;
export const HELP_DESK_X = 150;

export const P = fitProjection(
  [
    ...boxCorners(BASE, -BASE_H - FOOT_H, 0),
    ...boxCorners({ x: X_CAMERA - 6, y: -48, w: 12, d: 58, r: 0 }, 0, 58),
    ...boxCorners({ x: X_PASSPORT - 8, y: -48, w: 16, d: 60, r: 0 }, 0, 60),
    ...boxCorners({ x: 124, y: -38, w: 54, d: 98, r: 0 }, 0, 44),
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
  labelX: BASE.x + 18,
  labelY: BASE.y + BASE.d - 22,
  labelW: 62,
  labelD: 12,
});

/* Main conveyor belt */

const RAIL_BACK: Plan = { x: BELT.x, y: BELT.y - 3, w: BELT.w, d: 3, r: 1 };
const FRONT_RAIL_SEGMENTS: Array<[number, number]> = [
  [BELT.x, SPUR_TURNSTILE_X - 9],
  [SPUR_TURNSTILE_X + 9, SPUR_SIZER_X - 9],
  [SPUR_SIZER_X + 9, SPUR_PASSPORT_X - 9],
  [SPUR_PASSPORT_X + 9, BELT.x + BELT.w],
];

const BELT_SLATS = Array.from({ length: 37 }, (_, i) => BELT.x + 8 + i * 8);

export const CONVEYOR_ART = {
  railBack: solid(RAIL_BACK, 0, DECK + 4, 2),
  bed: solid(BELT, 0, DECK, 3, 0.5),
  slats: joinPaths(
    BELT_SLATS.map((x) => lineOnTop([x, BELT.y], [x, BELT.y + BELT.d], DECK, P)),
  ),
  frontRails: FRONT_RAIL_SEGMENTS.map(([x0, x1]) =>
    solid({ x: x0, y: BELT.y + BELT.d, w: x1 - x0, d: 3, r: 0.8 }, 0, DECK + 4, 2),
  ),
  frontScrews: FRONT_RAIL_SEGMENTS.map(([x0, x1]) =>
    at([(x0 + x1) / 2, BELT.y + BELT.d + 1.5, DECK + 4]),
  ),
};

/* Diverter actuators mounted along the back rail opposite each spur */

const SPUR_XS = [SPUR_TURNSTILE_X, SPUR_SIZER_X, SPUR_PASSPORT_X] as const;

export const DIVERTER_ART = SPUR_XS.map((cx) => {
  const housing: Plan = { x: cx - 6, y: BELT.y - 8, w: 12, d: 5, r: 1 };
  const paddle: Plan = { x: cx - 7, y: BELT.y + 0.5, w: 14, d: 3, r: 0.8 };
  return {
    housing: solid(housing, 0, DECK + 5, 3, 0.4),
    paddle: solid(paddle, DECK + 0.5, 5, 2, 0.3),
    screw: at([cx, housing.y + 2.5, DECK + 5]),
  };
});

/* Checkpoint 1: Camera Tower (Logger) */

const CAM_H = 44;
const CAM_BEAM: Plan = { x: X_CAMERA - 6, y: -47, w: 12, d: 58, r: 1.5 };
const CAM_BODY: Plan = { x: X_CAMERA - 4, y: BELT_Y - 6, w: 8, d: 12, r: 1 };
const CAM_LAMP: Plan = { x: X_CAMERA - 3.5, y: -12, w: 7, d: 7, r: 1.4 };

export const CAMERA_ART = {
  postBack: solid({ x: X_CAMERA - 4, y: -45, w: 8, d: 8, r: 1 }, 0, CAM_H, 3, 0.5),
  postFront: solid({ x: X_CAMERA - 4, y: 1, w: 8, d: 8, r: 1 }, 0, CAM_H, 3, 0.5),
  beam: solid(CAM_BEAM, CAM_H, 7, 3, 0.6),
  beamSeam: sideSeam(CAM_BEAM, CAM_H + 3.5, P, 3),
  beamScrews: [
    at([X_CAMERA, -42, CAM_H + 7]),
    at([X_CAMERA, 6, CAM_H + 7]),
  ],
  body: solid(CAM_BODY, 33, CAM_H - 33, 3, 0.4),
  lens: cylinder(X_CAMERA, BELT_Y, 3.2, 30, 3, P, 20),
  lamp: solid(CAM_LAMP, CAM_H + 7, 4.5, 3, 0.4),
  label: sideMatrix([X_CAMERA + 6, 8], CAM_H + 2, P, "right"),
};

/* Checkpoint 2: Turnstile Gate (Rate Limiter) */

const TURN_H = 38;
const TURN_BACK: Plan = { x: X_TURNSTILE - 6, y: -46, w: 12, d: 10, r: 1.2 };
const TURN_FRONT: Plan = { x: X_TURNSTILE - 6, y: 1, w: 12, d: 9, r: 1.2 };
const TURN_BEAM: Plan = { x: X_TURNSTILE - 5, y: -46, w: 10, d: 56, r: 1.2 };
const TURN_ARM: Plan = { x: X_TURNSTILE - 2, y: -34, w: 4, d: 34, r: 0.8 };
const TURN_LAMP: Plan = { x: X_TURNSTILE - 3.5, y: -12, w: 7, d: 7, r: 1.4 };

export const TURNSTILE_ART = {
  postBack: solid(TURN_BACK, 0, TURN_H, 3, 0.5),
  postBackSeam: sideSeam(TURN_BACK, 18, P, 3),
  postFront: solid(TURN_FRONT, 0, TURN_H, 3, 0.5),
  postFrontSeam: sideSeam(TURN_FRONT, 18, P, 3),
  beam: solid(TURN_BEAM, TURN_H, 6, 3, 0.5),
  arm: solid(TURN_ARM, DECK + 5, 4.5, 2, 0.3),
  armStripe: lineOnTop(
    [X_TURNSTILE, TURN_ARM.y],
    [X_TURNSTILE, TURN_ARM.y + TURN_ARM.d],
    DECK + 9.5,
    P,
  ),
  lamp: solid(TURN_LAMP, TURN_H + 6, 4.5, 3, 0.4),
  screws: [
    at([X_TURNSTILE, -41, TURN_H + 6]),
    at([X_TURNSTILE, 5, TURN_H + 6]),
  ],
  label: sideMatrix([X_TURNSTILE + 5, 7], TURN_H + 1.5, P, "right"),
};

/* Checkpoint 3: Bag-Sizer Frame (Body Parser) */

const SIZER_H = 40;
const SIZER_BACK: Plan = { x: X_SIZER - 6, y: -46, w: 12, d: 10, r: 1.2 };
const SIZER_FRONT: Plan = { x: X_SIZER - 6, y: 1, w: 12, d: 9, r: 1.2 };
const SIZER_HEADER: Plan = { x: X_SIZER - 7, y: -47, w: 14, d: 58, r: 1.5 };
const SIZER_LAMP: Plan = { x: X_SIZER - 3.5, y: -12, w: 7, d: 7, r: 1.4 };

const SIZER_GAUGE_LINES = [-28, -22, -16, -10].map((y) =>
  lineOnTop([SIZER_HEADER.x, y], [SIZER_HEADER.x + SIZER_HEADER.w, y], SIZER_H + 8, P),
);

export const SIZER_ART = {
  postBack: solid(SIZER_BACK, 0, SIZER_H, 3, 0.5),
  guideBack: solid({ x: X_SIZER - 3, y: -36, w: 6, d: 3, r: 0.6 }, DECK, SIZER_H - DECK, 2),
  postFront: solid(SIZER_FRONT, 0, SIZER_H, 3, 0.5),
  guideFront: solid({ x: X_SIZER - 3, y: -2, w: 6, d: 3, r: 0.6 }, DECK, SIZER_H - DECK, 2),
  header: solid(SIZER_HEADER, SIZER_H, 8, 3, 0.6),
  headerSeam: sideSeam(SIZER_HEADER, SIZER_H + 4, P, 3),
  gaugeTicks: joinPaths(SIZER_GAUGE_LINES),
  lamp: solid(SIZER_LAMP, SIZER_H + 8, 4.5, 3, 0.4),
  screws: [
    at([X_SIZER, -42, SIZER_H + 8]),
    at([X_SIZER, 6, SIZER_H + 8]),
  ],
  label: sideMatrix([X_SIZER + 7, 7], SIZER_H + 2.5, P, "right"),
};

/* Checkpoint 4: Passport Booth (Auth) */

const PASS_H = 44;
const PASS_BACK: Plan = { x: X_PASSPORT - 6.5, y: -47, w: 13, d: 11, r: 1.4 };
const PASS_FRONT: Plan = { x: X_PASSPORT - 6.5, y: 1, w: 13, d: 9, r: 1.4 };
const PASS_ARCH: Plan = { x: X_PASSPORT - 8, y: -48, w: 16, d: 59, r: 1.6 };
const PASS_LAMP: Plan = { x: X_PASSPORT - 3.5, y: -12, w: 7, d: 7, r: 1.4 };
const STAMP_ROD: Plan = { x: X_PASSPORT - 2.5, y: BELT_Y - 2.5, w: 5, d: 5, r: 1 };
const STAMP_HEAD: Plan = { x: X_PASSPORT - 4.5, y: BELT_Y - 5, w: 9, d: 10, r: 1 };

export const PASSPORT_ART = {
  postBack: solid(PASS_BACK, 0, PASS_H, 3, 0.5),
  postBackSeam: sideSeam(PASS_BACK, 22, P, 3),
  postFront: solid(PASS_FRONT, 0, PASS_H, 3, 0.5),
  postFrontSeam: sideSeam(PASS_FRONT, 22, P, 3),
  arch: solid(PASS_ARCH, PASS_H, 8, 3, 0.6),
  archSeam: sideSeam(PASS_ARCH, PASS_H + 4, P, 3),
  stampRod: solid(STAMP_ROD, 35, PASS_H - 35, 3),
  stampHead: solid(STAMP_HEAD, 31, 4.5, 3, 0.4),
  lamp: solid(PASS_LAMP, PASS_H + 8, 4.5, 3, 0.4),
  screws: [
    at([X_PASSPORT, -43, PASS_H + 8]),
    at([X_PASSPORT, 6, PASS_H + 8]),
  ],
  label: sideMatrix([X_PASSPORT + 8, 7], PASS_H + 2.5, P, "right"),
};

/* Cross-transfer spurs from main belt to front side chute */

export const SPUR_ART = SPUR_XS.map((cx) => {
  const bed: Plan = {
    x: cx - 8.5,
    y: BELT.y + BELT.d,
    w: 17,
    d: CHUTE.y - (BELT.y + BELT.d),
    r: 1,
  };
  const curbRight: Plan = { x: cx + 8.5, y: bed.y, w: 2.5, d: bed.d, r: 0.6 };
  const slats = Array.from({ length: 4 }, (_, i) => bed.y + 6 + i * 8);
  return {
    bed: solid(bed, 0, DECK, 2),
    slats: joinPaths(
      slats.map((y) => lineOnTop([bed.x, y], [bed.x + bed.w, y], DECK, P)),
    ),
    curbRight: solid(curbRight, 0, DECK + 3, 2),
  };
});

/* Front side chute (shared rejection channel) */

const CHUTE_BACK_SEGMENTS: Array<[number, number]> = [
  [CHUTE.x, SPUR_TURNSTILE_X - 8.5],
  [SPUR_TURNSTILE_X + 8.5, SPUR_SIZER_X - 8.5],
  [SPUR_SIZER_X + 8.5, SPUR_PASSPORT_X - 8.5],
  [SPUR_PASSPORT_X + 8.5, CHUTE.x + CHUTE.w],
];
const CHUTE_SLATS = Array.from({ length: 26 }, (_, i) => CHUTE.x + 8 + i * 8);

export const CHUTE_ART = {
  backRails: CHUTE_BACK_SEGMENTS.map(([x0, x1]) =>
    solid({ x: x0, y: CHUTE.y - 3, w: x1 - x0, d: 3, r: 0.8 }, 0, DECK + 3.5, 2),
  ),
  bed: solid(CHUTE, 0, DECK, 3, 0.4),
  slats: joinPaths(
    CHUTE_SLATS.map((x) => lineOnTop([x, CHUTE.y], [x, CHUTE.y + CHUTE.d], DECK, P)),
  ),
  frontRail: solid(
    { x: CHUTE.x, y: CHUTE.y + CHUTE.d, w: CHUTE.w, d: 3, r: 0.8 },
    0,
    DECK + 4,
    2,
  ),
  frontScrews: [CHUTE.x + 14, 14, CHUTE.x + CHUTE.w - 14].map((x) =>
    at([x, CHUTE.y + CHUTE.d + 1.5, DECK + 4]),
  ),
};

/* Right End: Boarding Gate (Controller) */

const GATE_FLOOR: Plan = { x: 124, y: -36, w: 54, d: 36, r: 2 };
const GATE_BACK_WALL: Plan = { x: 124, y: -42, w: 54, d: 6, r: 1.2 };
const GATE_END_WALL: Plan = { x: 172, y: -36, w: 6, d: 36, r: 1.2 };
const GATE_FRONT_POST: Plan = { x: 124, y: 0, w: 10, d: 6, r: 1 };
const GATE_CANOPY: Plan = { x: 122, y: -43, w: 58, d: 50, r: 2 };
const GATE_LAMP: Plan = { x: 145, y: -22, w: 10, d: 10, r: 2 };
const GATE_H = 34;

export const GATE_ART = {
  floor: solid(GATE_FLOOR, 0, DECK, 3, 0.5),
  floorGroove: planOutline(insetPlan(GATE_FLOOR, 4), DECK, P, 3),
  backWall: solid(GATE_BACK_WALL, 0, GATE_H, 3, 0.5),
  endWall: solid(GATE_END_WALL, 0, GATE_H, 3, 0.5),
  frontPost: solid(GATE_FRONT_POST, 0, GATE_H, 3, 0.4),
  canopy: solid(GATE_CANOPY, GATE_H, 6, 3, 0.6),
  canopySeam: sideSeam(GATE_CANOPY, GATE_H + 3, P, 3),
  canopyGroove: planOutline(insetPlan(GATE_CANOPY, 4), GATE_H + 6, P, 3),
  lamp: solid(GATE_LAMP, GATE_H + 6, 5, 3, 0.5),
  screws: [
    at([128, -38, GATE_H + 6]),
    at([174, -38, GATE_H + 6]),
    at([128, 2, GATE_H + 6]),
    at([174, 2, GATE_H + 6]),
  ],
  sign: sideMatrix([178, -14], 20, P, "right"),
};

/* Front Right: Help Desk (Error Handler) */

const HELP_FLOOR: Plan = { x: 124, y: 28, w: 54, d: 30, r: 2 };
const HELP_BACK: Plan = { x: 124, y: 24, w: 54, d: 4, r: 1 };
const HELP_END: Plan = { x: 172, y: 28, w: 6, d: 30, r: 1 };
const HELP_COUNTER: Plan = { x: 124, y: 58, w: 54, d: 6, r: 1.2 };
const HELP_LAMP: Plan = { x: 146, y: 58.5, w: 9, d: 5, r: 1.2 };
const HELP_H = 22;

export const HELP_ART = {
  floor: solid(HELP_FLOOR, 0, DECK, 3, 0.4),
  floorGroove: planOutline(insetPlan(HELP_FLOOR, 3.5), DECK, P, 3),
  backWall: solid(HELP_BACK, 0, HELP_H, 3, 0.4),
  endWall: solid(HELP_END, 0, HELP_H, 3, 0.4),
  counter: solid(HELP_COUNTER, 0, HELP_H, 3, 0.5),
  counterSeam: sideSeam(HELP_COUNTER, 11, P, 3),
  lamp: solid(HELP_LAMP, HELP_H, 4.5, 3, 0.4),
  screws: [
    at([128, 61, HELP_H]),
    at([174, 61, HELP_H]),
  ],
  sign: sideMatrix([178, 48], 12, P, "right"),
};

/* Traveler tray puck (req), built at origin (0, 0, DECK) and moved via translateAlong */

const TRAY_BASE: Plan = { x: -8, y: -7, w: 16, d: 14, r: 1.6 };
const TRAY_BAG: Plan = { x: -5.5, y: -4.5, w: 11, d: 9, r: 1.2 };
const TRAY_H = 3.5;
const BAG_H = 6.5;

export const TRAY_ART = {
  halo: solid(TRAY_BASE, DECK - 0.5, 0.8).fill,
  base: solid(TRAY_BASE, DECK, TRAY_H, 3, 0.4),
  bag: solid(TRAY_BAG, DECK + TRAY_H, BAG_H, 3, 0.5),
  strap: lineOnTop(
    [0, TRAY_BAG.y],
    [0, TRAY_BAG.y + TRAY_BAG.d],
    DECK + TRAY_H + BAG_H,
    P,
  ),
  stampMark: planOutline(
    { x: -3.5, y: -2.5, w: 4, d: 5, r: 0.6 },
    DECK + TRAY_H + BAG_H,
    P,
    2,
  ),
};
