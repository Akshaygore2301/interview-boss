import {
  boxCorners,
  cylinder,
  fitProjection,
  insetPlan,
  iso,
  joinPaths,
  lineOnTop,
  planOutline,
  segment,
  sideSeam,
  slabOf,
  topMatrix,
  type Flat,
  type Plan,
  type Point3,
  type Projection,
  type SolidPaths,
} from "@/components/analogy/iso/iso-kit";
import {
  buildBenchBase,
  buildChassis,
  buildConduitTrack,
  buildPuck,
  type BenchBaseArt,
  type ChassisArt,
  type PuckArt,
} from "@/components/analogy/iso/parts";

export const VIEW_W = 900;
export const VIEW_H = 400;

export const BASE_PLAN: Plan = { x: 0, y: 0, w: 344, d: 156, r: 8 };
export const BROWSER_PLAN: Plan = { x: 16, y: 26, w: 50, d: 50, r: 4 };
export const SERVER_PLAN: Plan = { x: 278, y: 26, w: 50, d: 50, r: 4 };
export const EAVES_PLAN: Plan = { x: 132, y: 103, w: 80, d: 42, r: 3.5 };
export const FILE_PANEL_PLAN: Plan = { x: 16, y: 94, w: 74, d: 50, r: 3 };
export const STATUS_PLAQUE_PLAN: Plan = { x: 86, y: 6, w: 172, d: 21, r: 2.5 };

export const RAIL_Z = 1.4;
export const LANE_Y = [40, 51, 62] as const;

export const BROWSER_PORT_X = 64;
export const BROWSER_DOCK_X = 82;
export const WIFI_X = 172;
export const TRAPDOOR_X = 212;
export const SERVER_DOCK_X = 254;
export const SERVER_PORT_X = 280;

export const TAP_START: Point3 = [WIFI_X, 82, RAIL_Z];
export const TAP_END: Point3 = [WIFI_X, 105, RAIL_Z];

export const PUCK_ORIGIN: Point3 = [WIFI_X, LANE_Y[1], RAIL_Z];
export const PUCK_H = 7.5;

const FIT_POINTS: Point3[] = [
  ...boxCorners(BASE_PLAN, -14, 46),
  [162, 24, 48],
  [182, 24, 48],
];

export const PROJECTION: Projection = fitProjection(FIT_POINTS, VIEW_W, VIEW_H, {
  pad: 20,
  headroom: 6,
  azimuth: 62,
  elevation: 27,
});

const P = PROJECTION;

export const BASE_ART: BenchBaseArt = buildBenchBase(BASE_PLAN, P, {
  baseH: 9,
  footH: 5,
  labelX: 256,
  labelY: 136,
  labelW: 70,
  labelD: 12,
});

export const BROWSER_ART: ChassisArt = buildChassis(BROWSER_PLAN, 0, 26, P, {
  ventCount: 4,
  lampSide: "front-right",
});

export const BROWSER_TEXT = {
  title: topMatrix([41, 44], 26, P),
  sub: topMatrix([41, 52], 26, P),
};

const BROWSER_NOTE_PLAN: Plan = { x: 16, y: 79, w: 74, d: 11, r: 1.5 };
export const BROWSER_NOTE_ART = {
  plate: slabOf(BROWSER_NOTE_PLAN, 0, 1.0, P, 4),
  outline: planOutline(insetPlan(BROWSER_NOTE_PLAN, 1.3), 1.0, P, 3),
  text: topMatrix([53, 86], 1.0, P),
};

export const SERVER_ART: ChassisArt = buildChassis(SERVER_PLAN, 0, 32, P, {
  ventCount: 5,
  lampSide: "front-left",
});

export const SERVER_EXTRA_SEAMS = joinPaths([
  sideSeam(SERVER_PLAN, 8, P, 4),
  sideSeam(SERVER_PLAN, 21, P, 4),
]);

export const SERVER_TEXT = {
  title: topMatrix([303, 44], 32, P),
  sub: topMatrix([303, 52], 32, P),
};

const FILE_ROW_YS = [108.5, 118, 127.5, 137] as const;

export interface FileRowArt {
  lamp: SolidPaths;
  nameMatrix: string;
  checkMatrix: string;
  rule: string;
}

export const FILE_PANEL_ART = {
  slab: slabOf(FILE_PANEL_PLAN, 0, 3.2, P, 4, 0.5),
  groove: planOutline(insetPlan(FILE_PANEL_PLAN, 2.2), 3.2, P, 4),
  header: topMatrix([22, 100.5], 3.2, P),
  rows: FILE_ROW_YS.map<FileRowArt>((rowY) => ({
    lamp: slabOf(
      { x: 21.5, y: rowY - 2.2, w: 4.4, d: 4.4, r: 1.1 },
      3.2,
      1.3,
      P,
      3,
    ),
    nameMatrix: topMatrix([29.5, rowY + 1.2], 3.2, P),
    checkMatrix: topMatrix([82, rowY + 1.2], 3.2, P),
    rule: lineOnTop([21.5, rowY + 4.3], [84, rowY + 4.3], 3.2, P),
  })),
};

export const STATUS_PLAQUE_ART = {
  slab: slabOf(STATUS_PLAQUE_PLAN, 0, 1.6, P, 4, 0.3),
  groove: planOutline(insetPlan(STATUS_PLAQUE_PLAN, 1.8), 1.6, P, 3),
  screws: [
    iso([STATUS_PLAQUE_PLAN.x + 4, STATUS_PLAQUE_PLAN.y + 10.5, 1.6], P),
    iso(
      [
        STATUS_PLAQUE_PLAN.x + STATUS_PLAQUE_PLAN.w - 4,
        STATUS_PLAQUE_PLAN.y + 10.5,
        1.6,
      ],
      P,
    ),
  ] as Flat[],
  connectionMatrix: topMatrix([172, 14.5], 1.6, P),
  securityMatrix: topMatrix([172, 22.5], 1.6, P),
};

const TRACK_BED_PLAN: Plan = { x: 66, y: 34, w: 212, d: 34, r: 2 };
const LEFT_LANES = LANE_Y.map((y) =>
  buildConduitTrack([66, y], [162, y], 1.2, 5.2, P, 14),
);
const RIGHT_LANES = LANE_Y.map((y) =>
  buildConduitTrack([182, y], [278, y], 1.2, 5.2, P, 14),
);

const DOCK_PADS: SolidPaths[] = [
  ...LANE_Y.map((y) =>
    slabOf({ x: BROWSER_DOCK_X - 7, y: y - 4.2, w: 14, d: 8.4, r: 1.2 }, 1.2, 0.5, P, 3),
  ),
  ...LANE_Y.map((y) =>
    slabOf({ x: SERVER_DOCK_X - 7, y: y - 4.2, w: 14, d: 8.4, r: 1.2 }, 1.2, 0.5, P, 3),
  ),
];

export const TRACK_ART = {
  bed: slabOf(TRACK_BED_PLAN, 0, 1.2, P, 4),
  bedGroove: planOutline(insetPlan(TRACK_BED_PLAN, 1.5), 1.2, P, 3),
  leftRails: joinPaths(LEFT_LANES.flatMap((l) => [l.railA, l.railB])),
  leftTies: joinPaths(LEFT_LANES.map((l) => l.ties)),
  leftCenterFlow: segment([68, LANE_Y[1], 1.3], [160, LANE_Y[1], 1.3], P),
  rightRails: joinPaths(RIGHT_LANES.flatMap((l) => [l.railA, l.railB])),
  rightTies: joinPaths(RIGHT_LANES.map((l) => l.ties)),
  rightCenterFlow: segment([184, LANE_Y[1], 1.3], [276, LANE_Y[1], 1.3], P),
  docks: DOCK_PADS,
};

const TRAP_OUTER: Plan = { x: TRAPDOOR_X - 10, y: LANE_Y[1] - 6.5, w: 20, d: 13, r: 1.5 };
const TRAP_INNER = insetPlan(TRAP_OUTER, 2.3);
const DROP_NOTE_PLAN: Plan = { x: 194, y: 74, w: 78, d: 11, r: 1.5 };

export const TRAPDOOR_ART = {
  frame: slabOf(TRAP_OUTER, 1.2, 0.9, P, 4),
  chuteOutline: planOutline(TRAP_INNER, 2.1, P, 3),
  chuteHatch: joinPaths([
    lineOnTop(
      [TRAP_INNER.x + 2, TRAP_INNER.y + 2],
      [TRAP_INNER.x + TRAP_INNER.w - 2, TRAP_INNER.y + TRAP_INNER.d - 2],
      2.1,
      P,
    ),
    lineOnTop(
      [TRAP_INNER.x + TRAP_INNER.w - 2, TRAP_INNER.y + 2],
      [TRAP_INNER.x + 2, TRAP_INNER.y + TRAP_INNER.d - 2],
      2.1,
      P,
    ),
    lineOnTop(
      [TRAPDOOR_X, TRAP_INNER.y],
      [TRAPDOOR_X, TRAP_INNER.y + TRAP_INNER.d],
      2.1,
      P,
    ),
  ]),
  lamp: slabOf(
    { x: TRAP_OUTER.x + TRAP_OUTER.w + 2, y: LANE_Y[1] - 2.6, w: 5.2, d: 5.2, r: 1.2 },
    1.2,
    2.2,
    P,
    3,
  ),
  labelMatrix: topMatrix([TRAPDOOR_X, LANE_Y[1] - 9.2], 1.2, P),
  notePlate: slabOf(DROP_NOTE_PLAN, 0, 1.0, P, 4),
  noteOutline: planOutline(insetPlan(DROP_NOTE_PLAN, 1.3), 1.0, P, 3),
  noteMatrix: topMatrix([233, 81], 1.0, P),
};

const WIFI_BACK_PILLAR: Plan = { x: 161, y: 20, w: 22, d: 14, r: 2 };
const WIFI_FRONT_PILLAR: Plan = { x: 161, y: 68, w: 22, d: 14, r: 2 };
const WIFI_BRIDGE_PLAN: Plan = { x: 155, y: 20, w: 34, d: 62, r: 3 };

export const WIFI_ART = {
  backPillar: slabOf(WIFI_BACK_PILLAR, 0, 21, P, 4, 0.6),
  backPillarSeam: sideSeam(WIFI_BACK_PILLAR, 10, P, 4),
  frontPillar: slabOf(WIFI_FRONT_PILLAR, 0, 21, P, 4, 0.6),
  frontPillarSeam: sideSeam(WIFI_FRONT_PILLAR, 10, P, 4),
  bridge: buildChassis(WIFI_BRIDGE_PLAN, 21, 13, P, {
    ventCount: 3,
    lampSide: "front-right",
  }),
  antennas: [
    {
      base: cylinder(162, 24, 2.2, 34, 1.8, P, 16),
      mast: cylinder(162, 24, 0.9, 35.8, 10.5, P, 12),
      tip: cylinder(162, 24, 1.5, 46.3, 1.6, P, 12),
    },
    {
      base: cylinder(182, 24, 2.2, 34, 1.8, P, 16),
      mast: cylinder(182, 24, 0.9, 35.8, 10.5, P, 12),
      tip: cylinder(182, 24, 1.5, 46.3, 1.6, P, 12),
    },
  ],
  titleMatrix: topMatrix([WIFI_X, 47], 34, P),
  subMatrix: topMatrix([WIFI_X, 55], 34, P),
};

const TAP_TRACK = buildConduitTrack([WIFI_X, 83], [WIFI_X, 103], 1.2, 5.2, P, 6);
export const TAP_ART = {
  clamp: slabOf({ x: WIFI_X - 5, y: 81.5, w: 10, d: 4.5, r: 1 }, 0, 8, P, 3, 0.4),
  rails: joinPaths([TAP_TRACK.railA, TAP_TRACK.railB]),
  ties: TAP_TRACK.ties,
  flow: segment([WIFI_X, 83, 1.3], [WIFI_X, 103, 1.3], P),
};

export const EAVES_ART: ChassisArt = buildChassis(EAVES_PLAN, 0, 18, P, {
  ventCount: 2,
  lampSide: "front-left",
});

const EAVES_SCREEN_PLAN: Plan = { x: 137, y: 106.5, w: 70, d: 23, r: 1.8 };
export const EAVES_SCREEN_ART = {
  bezel: slabOf(EAVES_SCREEN_PLAN, 18, 1.5, P, 4, 0.3),
  glass: planOutline(insetPlan(EAVES_SCREEN_PLAN, 1.8), 19.5, P, 3),
  line1Matrix: topMatrix([172, 116.5], 19.5, P),
  line2Matrix: topMatrix([172, 124.5], 19.5, P),
  titleMatrix: topMatrix([172, 138], 18, P),
};

export const PUCK_ART: PuckArt = buildPuck(PUCK_ORIGIN, P, {
  w: 15,
  d: 9.5,
  h: PUCK_H,
  r: 1.5,
});

export const PUCK_LABEL_AT: Flat = iso(
  [PUCK_ORIGIN[0], PUCK_ORIGIN[1], PUCK_ORIGIN[2] + PUCK_H + 6.5],
  P,
);
