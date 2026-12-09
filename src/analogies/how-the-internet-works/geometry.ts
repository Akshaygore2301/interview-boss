import {
  boxCorners,
  cylinder,
  fitProjection,
  insetPlan,
  iso,
  lineOnTop,
  onTop,
  pathOf,
  planOutline,
  ring,
  segment,
  sideMatrix,
  slabOf,
  type Flat,
  type Plan,
  type Point3,
} from "@/components/analogy/iso/iso-kit";

// World layout, in units of about 1 px. x runs along the conveyor, y from the
// back of the desk to the front, z up. The base top is z = 0.

export const WIDTH = 600;
export const HEIGHT = 330;
const AZIMUTH = 57;

export const BASE: Plan = { x: -178, y: -102, w: 366, d: 180, r: 10 };
const BASE_H = 9;
const FOOT_H = 5;

const PANEL: Plan = { x: -168, y: -96, w: 134, d: 8, r: 1.5 };
const PANEL_H = 58;
const PANEL_FACE = PANEL.y + PANEL.d;
export const ROW_Z = [45, 31, 17];

const BED: Plan = { x: -168, y: -14, w: 150, d: 28, r: 2 };
export const DECK = 10; // top of the conveyor, shuttle and lane floors

const ARCH_X = -88;
const POST_H = 44;

export const LANE_Y = [-42, 0, 42];
const LANE_X = 20;
const LANE_W = 126;
const BIN_X = 146;
const BIN_W = 26;
const BIN_H = 24;

// Where a parcel is at each point of its trip.
export const PARCEL_START_X = -152;
export const READER_X = ARCH_X + 4;
export const SHUTTLE_X = 0;
export const BIN_CENTRE_X = BIN_X + BIN_W / 2;

export const P = fitProjection(
  [
    ...boxCorners(BASE, -BASE_H - FOOT_H, 0),
    ...boxCorners(PANEL, 0, PANEL_H + 3),
    ...boxCorners({ x: ARCH_X - 2, y: -29, w: 12, d: 58, r: 0 }, 0, POST_H + 8),
  ],
  WIDTH,
  HEIGHT,
  { pad: 30, azimuth: AZIMUTH },
);

const at = (point: Point3): Flat => iso(point, P);
const solid = (plan: Plan, z: number, h: number, steps = 4, bevel = 0) =>
  slabOf(plan, z, h, P, steps, bevel);
const join = (paths: string[]) => paths.join("");

/* Base */

const FEET = [
  [BASE.x + 20, BASE.y + 18],
  [BASE.x + BASE.w - 20, BASE.y + 18],
  [BASE.x + 20, BASE.y + BASE.d - 18],
  [BASE.x + BASE.w - 20, BASE.y + BASE.d - 18],
] as const;
const BASE_SCREWS = [
  [BASE.x + 9, BASE.y + 9],
  [BASE.x + BASE.w - 9, BASE.y + 9],
  [BASE.x + 9, BASE.y + BASE.d - 9],
  [BASE.x + BASE.w - 9, BASE.y + BASE.d - 9],
] as const;
const LABEL: Plan = { x: -160, y: 50, w: 62, d: 13, r: 2 };

export const BASE_ART = {
  halo: solid(BASE, -BASE_H - FOOT_H, BASE_H, 8).fill,
  feet: FEET.map(([x, y]) => [
    cylinder(x, y, 8, -BASE_H - FOOT_H, 1.6, P, 20),
    cylinder(x, y, 6, -BASE_H - FOOT_H + 1.6, FOOT_H - 1.6, P, 20),
  ]),
  slab: solid(BASE, -BASE_H, BASE_H, 8, 1.6),
  groove: planOutline(insetPlan(BASE, 5), 0, P),
  screws: BASE_SCREWS.map(([x, y]) => at([x, y, 0])),
  screwRings: join(BASE_SCREWS.map(([x, y]) => ring(x, y, 2.3, 0, P, 16))),
  label: solid(LABEL, 0, 0.8),
  labelLine: planOutline(insetPlan(LABEL, 1.6), 0.8, P),
  labelRule: join(
    [0, 1, 2].map((row) =>
      onTop(
        [
          [LABEL.x + 9, LABEL.y + 3.6 + row * 2.6],
          [LABEL.x + (row === 1 ? 36 : 48), LABEL.y + 3.6 + row * 2.6],
        ],
        0.8,
        P,
      ),
    ),
  ),
  labelScrews: [
    at([LABEL.x + 4, LABEL.y + LABEL.d / 2, 0.8]),
    at([LABEL.x + LABEL.w - 4, LABEL.y + LABEL.d / 2, 0.8]),
  ],
};

/* The routing table: a board at the back with one row per route */

const ROW_FROM = PANEL.x + 8;
const ROW_TO = PANEL.x + PANEL.w - 22;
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

export const TABLE_ART = {
  brackets: [PANEL.x + 10, PANEL.x + PANEL.w - 16].map((x) =>
    solid({ x, y: PANEL_FACE, w: 6, d: 12, r: 1 }, 0, 14),
  ),
  panel: solid(PANEL, 0, PANEL_H, 3, 0.8),
  cap: solid(
    { x: PANEL.x - 2, y: PANEL.y - 2, w: PANEL.w + 4, d: PANEL.d + 6, r: 1.5 },
    PANEL_H,
    3,
    3,
    0.6,
  ),
  rows: join(ROW_Z.map(rowFrame)),
  rowText: ROW_Z.map((z) =>
    sideMatrix([ROW_FROM + 4, PANEL_FACE], z - 2, P, "left"),
  ),
  lamps: ROW_Z.map((z) =>
    solid({ x: ROW_TO + 6, y: PANEL_FACE, w: 7, d: 3, r: 1 }, z - 3.5, 7, 3),
  ),
  screws: [
    at([PANEL.x + 4, PANEL_FACE, PANEL_H - 4]),
    at([PANEL.x + PANEL.w - 4, PANEL_FACE, PANEL_H - 4]),
    at([PANEL.x + 4, PANEL_FACE, 6]),
    at([PANEL.x + PANEL.w - 4, PANEL_FACE, 6]),
  ],
};

/* The conveyor that brings parcels in */

const RAIL_BACK: Plan = { x: BED.x, y: BED.y - 3, w: BED.w, d: 3, r: 1 };
const RAIL_FRONT: Plan = { x: BED.x, y: BED.y + BED.d, w: BED.w, d: 3, r: 1 };
const SLAT_XS = Array.from({ length: 18 }, (_, i) => BED.x + 6 + i * 8);

export const CONVEYOR_ART = {
  bed: solid(BED, 0, DECK, 3, 0.6),
  slats: join(
    SLAT_XS.map((x) => lineOnTop([x, BED.y], [x, BED.y + BED.d], DECK, P)),
  ),
  railBack: solid(RAIL_BACK, 0, DECK + 4, 2),
  railFront: solid(RAIL_FRONT, 0, DECK + 4, 2),
  railScrews: [BED.x + 10, BED.x + BED.w / 2, BED.x + BED.w - 10].map((x) =>
    at([x, RAIL_FRONT.y + 1.5, DECK + 4]),
  ),
};

/* The reader: an arch over the conveyor with a head that reads each address */

const HEAD: Plan = { x: ARCH_X + 1, y: -7, w: 6, d: 14, r: 1 };
export const READER_ART = {
  postBack: solid({ x: ARCH_X, y: -27, w: 8, d: 7, r: 1 }, 0, POST_H, 3, 0.5),
  postFront: solid({ x: ARCH_X, y: 20, w: 8, d: 7, r: 1 }, 0, POST_H, 3, 0.5),
  beam: solid(
    { x: ARCH_X - 2, y: -29, w: 12, d: 58, r: 1.5 },
    POST_H,
    8,
    3,
    0.6,
  ),
  beamScrews: [
    at([ARCH_X + 4, -24, POST_H + 8]),
    at([ARCH_X + 4, 24, POST_H + 8]),
  ],
  head: solid(HEAD, 33, POST_H - 33, 3),
  lens: segment(
    [HEAD.x + HEAD.w, HEAD.y + 3, 35.5],
    [HEAD.x + HEAD.w, HEAD.y + HEAD.d - 3, 35.5],
    P,
  ),
};

/* The shuttle that carries a parcel across to the matching lane */

const SHUTTLE: Plan = { x: -14, y: -15, w: 28, d: 30, r: 2 };
export const SHUTTLE_ART = {
  rails: [-10, 7].map((x) => solid({ x, y: -62, w: 3, d: 124, r: 1 }, 0, 3, 2)),
  stops: [-64, 60].map((y) => solid({ x: -13, y, w: 23, d: 4, r: 1 }, 0, 6, 2)),
  table: solid(SHUTTLE, 3, DECK - 3, 3, 0.6),
  groove: planOutline(insetPlan(SHUTTLE, 3), DECK, P),
  wheels: [
    [-8.5, -11],
    [8.5, -11],
    [-8.5, 11],
    [8.5, 11],
  ].map(([x, y]) => at([x, y, DECK])),
};

/* The three outgoing lanes, each ending in a port bin */

export const LANE_ART = LANE_Y.map((c, lane) => {
  const floor: Plan = { x: LANE_X, y: c - 14, w: LANE_W, d: 28, r: 1.5 };
  const bin: Plan = { x: BIN_X, y: c - 17, w: BIN_W, d: 34, r: 2 };
  return {
    floor: solid(floor, 0, DECK, 3),
    slats: join(
      Array.from({ length: 15 }, (_, i) => LANE_X + 6 + i * 8).map((x) =>
        lineOnTop([x, floor.y], [x, floor.y + floor.d], DECK, P),
      ),
    ),
    wallBack: solid(
      { x: LANE_X, y: c - 17, w: LANE_W, d: 3, r: 1 },
      0,
      DECK + 6,
      2,
    ),
    wallFront: solid(
      { x: LANE_X, y: c + 14, w: LANE_W, d: 3, r: 1 },
      0,
      DECK + 6,
      2,
    ),
    bin: solid(bin, 0, BIN_H, 4, 0.8),
    binLid: planOutline(insetPlan(bin, 3), BIN_H, P),
    binScrews: [
      at([bin.x + 3, bin.y + 3, BIN_H]),
      at([bin.x + bin.w - 3, bin.y + bin.d - 3, BIN_H]),
    ],
    portText: sideMatrix([bin.x + bin.w, c + 5], 13, P, "right"),
    port: lane + 1,
  };
});

/* A parcel, built at the origin and moved as a whole */

const BOX: Plan = { x: -11, y: -10, w: 22, d: 20, r: 1.4 };
const BOX_H = 14;
export const PARCEL_ART = {
  halo: solid(BOX, DECK, BOX_H).fill,
  box: solid(BOX, DECK, BOX_H, 3, 0.5),
  tape: lineOnTop([0, BOX.y], [0, BOX.y + BOX.d], DECK + BOX_H, P),
  label: planOutline(
    { x: -8.5, y: -6, w: 6, d: 12, r: 0.6 },
    DECK + BOX_H,
    P,
    2,
  ),
  labelRule: join(
    [-3, 0, 3].map((y) => lineOnTop([-6, y], [-3, y], DECK + BOX_H, P)),
  ),
};
