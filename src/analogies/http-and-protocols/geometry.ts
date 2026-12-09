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
  segment,
  sideMatrix,
  sideSeam,
  slabOf,
  topTicks,
  type Flat,
  type Plan,
  type Point3,
} from "@/components/analogy/iso/iso-kit";
import { buildBenchBase, buildDialGauge } from "@/components/analogy/iso/parts";

// World layout (approx 1 px = 1 unit). x runs left-to-right across the three
// bays (TCP switchboard -> TLS seal press -> HTTP chutes), y runs back-to-front,
// z runs up. The plinth top sits at z = 0.

export const WIDTH = 600;
export const HEIGHT = 330;
const AZIMUTH = 55;

export const BASE: Plan = { x: -184, y: -96, w: 368, d: 192, r: 10 };
const BASE_H = 9;
const FOOT_H = 5;

export const DECK = 10;

// Bay 1: TCP Handshake Switchboard
const CONSOLE: Plan = { x: -168, y: -76, w: 96, d: 104, r: 3 };
const BACKPLANE: Plan = { x: -168, y: -76, w: 96, d: 28, r: 2 };
const BACKPLANE_FACE = BACKPLANE.y + BACKPLANE.d; // -48
export const LATCH_XS = [-148, -120, -92] as const;

// Bay 2: TLS Wax-Seal Press
const TRACK: Plan = { x: -54, y: -22, w: 92, d: 26, r: 1.5 };
export const TRACK_Y = -9;
export const PRESS_X = -9;
export const SLIP_START_X = -46;
export const SLIP_EXIT_X = 42;
export const RAM_STROKE = 17; // die bottom 34 -> 17 (top of slip puck)

// Bay 3: HTTP Pneumatic Chutes & Receiving Bin
export const LANE_Y = [-42, -9, 24] as const;
export const LANE_START_X = 62;
export const LANE_END_X = 148;
const LANE_X = 56;
const LANE_W = 86;
const BIN: Plan = { x: 142, y: -58, w: 26, d: 98, r: 2.5 };

// Front-right corner: UDP Open-Chute / Megaphone Bypass
export const UDP_Y = 69;
export const UDP_START_X = 60;
export const UDP_END_X = 154;

export const P = fitProjection(
  [
    ...boxCorners(BASE, -BASE_H - FOOT_H, 0),
    ...boxCorners(BACKPLANE, 0, 40),
    ...boxCorners({ x: PRESS_X - 12, y: -42, w: 24, d: 66, r: 0 }, 0, 76),
    ...boxCorners(BIN, 0, 24),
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
  labelX: -166,
  labelY: 66,
  labelW: 62,
  labelD: 12,
});

/* Bay 1: TCP Handshake Switchboard */

const BACKPLANE_CAP: Plan = {
  x: BACKPLANE.x - 1.5,
  y: BACKPLANE.y - 1.5,
  w: BACKPLANE.w + 3,
  d: BACKPLANE.d + 3,
  r: 2,
};

const BUS_BRIDGE: Plan = { x: -72, y: -16, w: 18, d: 14, r: 1 };

export const TCP_ART = {
  console: solid(CONSOLE, 0, DECK, 4, 0.8),
  consoleSeam: sideSeam(CONSOLE, 5, P, 4),
  consoleGroove: planOutline(insetPlan(CONSOLE, 3), DECK, P, 4),
  consoleScrews: [
    at([CONSOLE.x + 5, CONSOLE.y + CONSOLE.d - 5, DECK]),
    at([CONSOLE.x + CONSOLE.w - 5, CONSOLE.y + CONSOLE.d - 5, DECK]),
  ],
  backplane: solid(BACKPLANE, DECK, 24, 3, 0.6),
  cap: solid(BACKPLANE_CAP, DECK + 24, 3, 3, 0.5),
  capScrews: [
    at([BACKPLANE_CAP.x + 5, BACKPLANE_CAP.y + 5, DECK + 27]),
    at([BACKPLANE_CAP.x + BACKPLANE_CAP.w - 5, BACKPLANE_CAP.y + 5, DECK + 27]),
    at([BACKPLANE_CAP.x + 5, BACKPLANE_CAP.y + BACKPLANE_CAP.d - 5, DECK + 27]),
    at([
      BACKPLANE_CAP.x + BACKPLANE_CAP.w - 5,
      BACKPLANE_CAP.y + BACKPLANE_CAP.d - 5,
      DECK + 27,
    ]),
  ],
  labelFrames: joinPaths(
    LATCH_XS.map((cx) =>
      pathOf(
        [
          at([cx - 11, BACKPLANE_FACE, DECK + 2.5]),
          at([cx + 11, BACKPLANE_FACE, DECK + 2.5]),
          at([cx + 11, BACKPLANE_FACE, DECK + 10.5]),
          at([cx - 11, BACKPLANE_FACE, DECK + 10.5]),
        ],
        true,
      ),
    ),
  ),
  labelTexts: LATCH_XS.map((cx) =>
    sideMatrix([cx, BACKPLANE_FACE], DECK + 5, P, "left"),
  ),
  switches: LATCH_XS.map((cx) => {
    const plate: Plan = { x: cx - 9, y: -42, w: 18, d: 58, r: 1.5 };
    const fulcrum: Plan = { x: cx - 5.5, y: -40, w: 11, d: 10, r: 1.2 };
    const detent: Plan = { x: cx - 7, y: 8, w: 14, d: 8, r: 1.2 };
    const leverArm: Plan = { x: cx - 3.2, y: -35, w: 6.4, d: 42, r: 1 };
    const handle: Plan = { x: cx - 7.5, y: 3, w: 15, d: 8, r: 1.6 };
    const lampBezel: Plan = { x: cx - 5, y: BACKPLANE_FACE, w: 10, d: 2.2, r: 1 };
    const lampCap: Plan = {
      x: cx - 3.6,
      y: BACKPLANE_FACE + 2.2,
      w: 7.2,
      d: 2.2,
      r: 0.8,
    };
    const ticks = topTicks(-30, 4, 6, 3, plate.x, DECK + 1.8, [2.2, 3.6], P, "y");
    return {
      lampBezel: solid(lampBezel, DECK + 13.5, 7, 3),
      lampCap: solid(lampCap, DECK + 14.5, 5, 3),
      plate: solid(plate, DECK, 1.8, 3),
      slot: planOutline(
        { x: cx - 4, y: -36, w: 8, d: 44, r: 1 },
        DECK + 1.8,
        P,
        3,
      ),
      ticksMinor: ticks.minor,
      ticksMajor: ticks.major,
      fulcrum: solid(fulcrum, DECK + 1.8, 7.2, 3, 0.4),
      fulcrumPin: at([cx, -35, DECK + 9]),
      leverArm: solid(leverArm, DECK + 9, 4, 3, 0.4),
      handle: solid(handle, DECK + 10.5, 5.5, 3, 0.5),
      handleGroove: lineOnTop(
        [handle.x, handle.y + handle.d / 2],
        [handle.x + handle.w, handle.y + handle.d / 2],
        DECK + 16,
        P,
      ),
      detent: solid(detent, DECK + 1.8, 5, 3, 0.4),
    };
  }),
  bus: solid(BUS_BRIDGE, 0, DECK, 2, 0.5),
  busTrack: joinPaths([
    lineOnTop([BUS_BRIDGE.x, -12], [BUS_BRIDGE.x + BUS_BRIDGE.w, -12], DECK, P),
    lineOnTop([BUS_BRIDGE.x, -6], [BUS_BRIDGE.x + BUS_BRIDGE.w, -6], DECK, P),
  ]),
  busLamp: solid({ x: -66, y: -23, w: 6, d: 6, r: 1.2 }, 0, DECK + 3, 3, 0.4),
};

/* Bay 2: TLS Wax-Seal Press */

const PEDESTAL: Plan = { x: -30, y: -78, w: 42, d: 30, r: 2.5 };
const RAIL_BACK: Plan = { x: TRACK.x, y: TRACK.y - 3, w: TRACK.w, d: 3, r: 0.8 };
const RAIL_FRONT: Plan = {
  x: TRACK.x,
  y: TRACK.y + TRACK.d,
  w: TRACK.w,
  d: 3,
  r: 0.8,
};
const ANVIL: Plan = { x: PRESS_X - 13, y: TRACK_Y - 10, w: 26, d: 20, r: 1.5 };
const CROWN: Plan = { x: PRESS_X - 10, y: -41, w: 20, d: 64, r: 2 };
const DIE_PLATEN: Plan = { x: PRESS_X - 8, y: TRACK_Y - 8, w: 16, d: 16, r: 1.5 };

export const TLS_ART = {
  pedestal: solid(PEDESTAL, 0, 14, 4, 0.7),
  pedestalSeam: sideSeam(PEDESTAL, 7, P, 4),
  pedestalGroove: planOutline(insetPlan(PEDESTAL, 2.5), 14, P, 4),
  gauge: buildDialGauge(-14, -63, 14, 9.5, P),
  gaugeNeedleRest: segment([-14, -63, 16.5], [-19.5, -57.5, 16.5], P),
  gaugeNeedleLit: segment([-14, -63, 16.5], [-8.5, -68.5, 16.5], P),
  tlsLamp: solid({ x: 1, y: -66, w: 7, d: 7, r: 1.4 }, 14, 4, 3, 0.4),

  postBackFlange: cylinder(PRESS_X, -33, 6, 0, 4, P, 24, 0.4),
  postBack: cylinder(PRESS_X, -33, 3.2, 4, 52, P, 20),
  postFrontFlange: cylinder(PRESS_X, 15, 6, 0, 4, P, 24, 0.4),
  postFront: cylinder(PRESS_X, 15, 3.2, 4, 52, P, 20),

  trackRailBack: solid(RAIL_BACK, 0, DECK + 3.5, 2),
  trackBed: solid(TRACK, 0, DECK, 3, 0.5),
  trackSlats: joinPaths(
    Array.from({ length: 11 }, (_, i) => TRACK.x + 6 + i * 8).map((x) =>
      lineOnTop([x, TRACK.y], [x, TRACK.y + TRACK.d], DECK, P),
    ),
  ),
  anvil: solid(ANVIL, DECK, 0.7, 3),
  anvilRing: ring(PRESS_X, TRACK_Y, 5.5, DECK + 0.7, P, 24),
  trackRailFront: solid(RAIL_FRONT, 0, DECK + 3.5, 2),
  trackScrews: [TRACK.x + 8, TRACK.x + TRACK.w - 8].map((x) =>
    at([x, RAIL_FRONT.y + 1.5, DECK + 3.5]),
  ),

  // Moving embossing die assembly (rest position: die bottom at z = 34)
  ramShaft: cylinder(PRESS_X, TRACK_Y, 2.8, 42, 16, P, 20),
  ramPlaten: solid(DIE_PLATEN, 37, 5, 3, 0.5),
  ramPlatenGroove: planOutline(insetPlan(DIE_PLATEN, 2.2), 42, P, 3),
  ramDie: cylinder(PRESS_X, TRACK_Y, 4.6, 34, 3, P, 24, 0.3),
  ramHalo: cylinder(PRESS_X, TRACK_Y, 5.5, 33.4, 0.8, P, 20).fill,

  crown: solid(CROWN, 56, 7, 3, 0.7),
  crownGroove: planOutline(insetPlan(CROWN, 2.5), 63, P, 3),
  crownCaps: [
    cylinder(PRESS_X, -33, 4.2, 63, 2.5, P, 18, 0.3),
    cylinder(PRESS_X, 15, 4.2, 63, 2.5, P, 18, 0.3),
  ],
  screwBoss: cylinder(PRESS_X, TRACK_Y, 5.8, 63, 7, P, 24, 0.4),
  flywheel: cylinder(PRESS_X, TRACK_Y, 10, 70, 4, P, 28, 0.5),
  flywheelKnurl: knurl(PRESS_X, TRACK_Y, 10, 70.4, 73.6, 20, P),
  flywheelRim: ring(PRESS_X, TRACK_Y, 6.2, 74, P, 24),
};

/* Bay 3: HTTP Pneumatic Chutes & Receiving Bin */

const MANIFOLD: Plan = { x: 38, y: -58, w: 18, d: 98, r: 2 };

export const HTTP_ART = {
  manifold: solid(MANIFOLD, 0, 15, 3, 0.7),
  manifoldSeam: sideSeam(MANIFOLD, 7.5, P, 3),
  manifoldGroove: planOutline(insetPlan(MANIFOLD, 2.8), 15, P, 3),
  manifoldScrews: [
    at([MANIFOLD.x + 4, MANIFOLD.y + 5, 15]),
    at([MANIFOLD.x + MANIFOLD.w - 4, MANIFOLD.y + 5, 15]),
    at([MANIFOLD.x + 4, MANIFOLD.y + MANIFOLD.d - 5, 15]),
  ],
  modeLamp: solid({ x: 44, y: 26, w: 7, d: 7, r: 1.4 }, 15, 3.6, 3, 0.4),
  lanes: LANE_Y.map((cy, i) => {
    const floor: Plan = { x: LANE_X, y: cy - 11, w: LANE_W, d: 22, r: 1 };
    return {
      wallBack: solid(
        { x: LANE_X, y: cy - 14, w: LANE_W, d: 3, r: 0.8 },
        0,
        DECK + 5,
        2,
      ),
      floor: solid(floor, 0, DECK, 2),
      slats: joinPaths(
        Array.from({ length: 10 }, (_, s) => LANE_X + 6 + s * 8).map((x) =>
          lineOnTop([x, floor.y], [x, floor.y + floor.d], DECK, P),
        ),
      ),
      wallFront: solid(
        { x: LANE_X, y: cy + 11, w: LANE_W, d: 3, r: 0.8 },
        0,
        DECK + 5,
        2,
      ),
      intakeOutline: planOutline(
        { x: BIN.x + 4, y: cy - 9, w: 18, d: 18, r: 1.5 },
        22,
        P,
        3,
      ),
      labelTransform: sideMatrix([BIN.x + BIN.w, cy + 2], 11, P, "right"),
      index: i,
    };
  }),
  bin: solid(BIN, 0, 22, 4, 0.8),
  binSeam: sideSeam(BIN, 11, P, 4),
  binGroove: planOutline(insetPlan(BIN, 2.5), 22, P, 4),
  binScrews: [
    at([BIN.x + 3.5, BIN.y + 3.5, 22]),
    at([BIN.x + BIN.w - 3.5, BIN.y + 3.5, 22]),
    at([BIN.x + 3.5, BIN.y + BIN.d - 3.5, 22]),
    at([BIN.x + BIN.w - 3.5, BIN.y + BIN.d - 3.5, 22]),
  ],
};

/* Front-right corner: UDP Open-Chute / Megaphone Bypass */

const UDP_BASE: Plan = { x: 34, y: 61, w: 12, d: 16, r: 2 };
const UDP_HORN: Plan = { x: 46, y: 58, w: 10, d: 22, r: 2.5 };
const UDP_FLOOR: Plan = { x: 56, y: 63, w: 102, d: 12, r: 1 };
const UDP_WALL_B: Plan = { x: 56, y: 61, w: 102, d: 2, r: 0.6 };
const UDP_WALL_F: Plan = { x: 56, y: 75, w: 102, d: 2, r: 0.6 };

export const UDP_ART = {
  hopperBase: solid(UDP_BASE, 0, 12, 3, 0.5),
  hopperHorn: solid(UDP_HORN, 2, 13, 3, 0.6),
  hopperRim: planOutline(insetPlan(UDP_HORN, 2.2), 15, P, 3),
  wallBack: solid(UDP_WALL_B, 0, 10, 2),
  floor: solid(UDP_FLOOR, 0, 7, 2),
  slats: joinPaths(
    Array.from({ length: 12 }, (_, i) => UDP_FLOOR.x + 6 + i * 8).map((x) =>
      lineOnTop([x, UDP_FLOOR.y], [x, UDP_FLOOR.y + UDP_FLOOR.d], 7, P),
    ),
  ),
  wallFront: solid(UDP_WALL_F, 0, 10, 2),
  labelTransform: sideMatrix([106, UDP_WALL_F.y + UDP_WALL_F.d], 3.5, P, "left"),
};

/* Moving Order Slip Puck (built at world origin, moved via translateAlong) */

const SLIP_BOX: Plan = { x: -9, y: -7.5, w: 18, d: 15, r: 1.4 };
const SLIP_H = 7;

export const SLIP_ART = {
  halo: solid(SLIP_BOX, DECK - 0.5, 1, 3).fill,
  box: solid(SLIP_BOX, DECK, SLIP_H, 3, 0.5),
  border: planOutline(insetPlan(SLIP_BOX, 2), DECK + SLIP_H, P, 3),
  rules: joinPaths(
    [-3, 0, 3].map((y) =>
      lineOnTop([-5.5, y], [y === 0 ? 2 : 5, y], DECK + SLIP_H, P),
    ),
  ),
  seal: cylinder(0, 0, 3.6, DECK + SLIP_H, 2.2, P, 20, 0.4),
  sealRing: ring(0, 0, 2.2, DECK + SLIP_H + 2.2, P, 16),
};

/* Moving UDP Dart Puck (smaller, unsealed, built at origin at z = 7) */

const UDP_BOX: Plan = { x: -6, y: -4, w: 12, d: 8, r: 1 };

export const UDP_PUCK_ART = {
  halo: solid(UDP_BOX, 6.6, 0.8, 3).fill,
  box: solid(UDP_BOX, 7, 5, 3, 0.4),
  stripe: lineOnTop([-6, 0], [6, 0], 12, P),
};
