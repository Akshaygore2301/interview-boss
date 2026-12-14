import {
  boxCorners,
  cylinder,
  fitProjection,
  iso,
  joinPaths,
  knurl,
  lineOnTop,
  pathOf,
  planOutline,
  ring,
  rise,
  sideArc,
  sideSeam,
  slabOf,
  topMatrix,
  type Flat,
  type Plan,
  type Point3,
  type SolidPaths,
} from "@/components/analogy/iso/iso-kit";
import {
  buildBenchBase,
  buildChassis,
  buildConduitTrack,
  buildPuck,
  type ChassisArt,
} from "@/components/analogy/iso/parts";

export const WIDTH = 900;
export const HEIGHT = 400;
const AZIMUTH = 66;
const ELEVATION = 28;

export const BASE: Plan = { x: -272, y: -112, w: 544, d: 224, r: 10 };
const BASE_H = 10;
const FOOT_H = 5;

export const TRACK_Z = 2.5;
export const PUCK_ORIGIN: Point3 = [0, 0, 0];

// Station plans
const LAPTOP_PLAN: Plan = { x: -252, y: -16, w: 52, d: 34, r: 2.5 };
const LAPTOP_H = 10;
const LAPTOP_TRAY_PLAN: Plan = { x: -254, y: -66, w: 60, d: 24, r: 2 };

const HOME_PLAN: Plan = { x: -164, y: -12, w: 40, d: 30, r: 2 };
const HOME_H = 14;

const ISP_PLAN: Plan = { x: -82, y: -14, w: 44, d: 32, r: 2 };
const ISP_H = 18;

const DNS_PLAN: Plan = { x: -48, y: -98, w: 48, d: 34, r: 2 };

// The DNS chain behind the trunk: root, .com, and example.com's own DNS
// server, joined to the resolver by one bus along NS_BUS_Y.
export type NsId = "root" | "tld" | "auth";
export const NS_IDS: NsId[] = ["root", "tld", "auth"];
const NS_W = 34;
const NS_D = 20;
const NS_H = 9;
const NS_Y = -108;
const NS_PLANS: Record<NsId, Plan> = {
  root: { x: -172, y: NS_Y, w: NS_W, d: NS_D, r: 2 },
  tld: { x: -134, y: NS_Y, w: NS_W, d: NS_D, r: 2 },
  auth: { x: -96, y: NS_Y, w: NS_W, d: NS_D, r: 2 },
};
const NS_FRONT = NS_Y + NS_D;
const NS_BUS_Y = -76;
const nsX = (id: NsId) => NS_PLANS[id].x + NS_W / 2;
const DNS_BASE_H = 14;
const DNS_CX = DNS_PLAN.x + DNS_PLAN.w / 2;
const DNS_CY = DNS_PLAN.y + DNS_PLAN.d / 2;

const TOP_1_PLAN: Plan = { x: 22, y: -82, w: 34, d: 24, r: 2 };
const TOP_2_PLAN: Plan = { x: 112, y: -82, w: 34, d: 24, r: 2 };
const LOW_1_PLAN: Plan = { x: 22, y: 38, w: 34, d: 24, r: 2 };
const LOW_2_PLAN: Plan = { x: 112, y: 38, w: 34, d: 24, r: 2 };
const RELAY_H = 14;

const SERVER_PLAN: Plan = { x: 196, y: -26, w: 54, d: 56, r: 2.5 };
const SERVER_H = 28;

export const P = fitProjection(
  [
    ...boxCorners(BASE, -BASE_H - FOOT_H, 0),
    ...boxCorners(LAPTOP_PLAN, 0, 34),
    ...boxCorners(DNS_PLAN, 0, DNS_BASE_H + 20),
    ...boxCorners(SERVER_PLAN, 0, SERVER_H + 12),
  ],
  WIDTH,
  HEIGHT,
  { pad: 22, azimuth: AZIMUTH, elevation: ELEVATION },
);

const at = (pt: Point3): Flat => iso(pt, P);
const solid = (plan: Plan, z: number, h: number, steps = 4, bevel = 0) =>
  slabOf(plan, z, h, P, steps, bevel);

/* Waypoints for 3D packet travel along the conduit rails */

export const LAPTOP_SLOTS: [Point3, Point3, Point3] = [
  [-242, -54, TRACK_Z],
  [-224, -54, TRACK_Z],
  [-206, -54, TRACK_Z],
];
export const ABOVE_LAPTOP: Point3 = LAPTOP_SLOTS[1];
export const LAPTOP_CORNER: Point3 = [-182, -54, TRACK_Z];
/**
 * Where the three numbered packets wait, in arrival order, on the spur beside
 * the laptop: clear of every machine and label, 18 apart so they never touch.
 */
export const LAPTOP_QUEUE: [Point3, Point3, Point3] = [
  LAPTOP_CORNER,
  [-182, -36, TRACK_Z],
  [-182, -18, TRACK_Z],
];
export const LAPTOP_RAIL: Point3 = [-182, 28, TRACK_Z];
export const HOME_RAIL: Point3 = [-144, 28, TRACK_Z];
export const ISP_RAIL: Point3 = [-60, 28, TRACK_Z];
export const ISP_TURN: Point3 = [-24, 28, TRACK_Z];
export const ISP_HUB: Point3 = [-24, 6, TRACK_Z];
export const DNS_PORT: Point3 = [-24, -64, TRACK_Z];

/** Where the resolver's own questions leave it, on its left side. */
export const RESOLVER_WEST: Point3 = [-56, NS_BUS_Y, TRACK_Z];
/** From the resolver along the bus to a stop in front of each name server. */
export const NS_ROUTES: Record<NsId, Point3[]> = {
  root: [RESOLVER_WEST, [nsX("root"), NS_BUS_Y, TRACK_Z], [nsX("root"), NS_FRONT + 7, TRACK_Z]],
  tld: [RESOLVER_WEST, [nsX("tld"), NS_BUS_Y, TRACK_Z], [nsX("tld"), NS_FRONT + 7, TRACK_Z]],
  auth: [RESOLVER_WEST, [nsX("auth"), NS_BUS_Y, TRACK_Z], [nsX("auth"), NS_FRONT + 7, TRACK_Z]],
};
/** Centre of the DNS chain, for the camera. */
export const NS_CENTER: Point3 = [-104, -84, 0];

export const TOP_ENTRY: Point3 = [4, -48, TRACK_Z];
export const TOP_1_RAIL: Point3 = [39, -48, TRACK_Z];
export const TOP_2_RAIL: Point3 = [129, -48, TRACK_Z];
export const TOP_EXIT: Point3 = [168, -48, TRACK_Z];

export const LOW_ENTRY: Point3 = [4, 74, TRACK_Z];
export const LOW_1_RAIL: Point3 = [39, 74, TRACK_Z];
export const LOW_2_RAIL: Point3 = [129, 74, TRACK_Z];
export const LOW_EXIT: Point3 = [168, 74, TRACK_Z];

export const SERVER_HUB: Point3 = [178, 2, TRACK_Z];
export const SERVER_PORT: Point3 = [196, 2, TRACK_Z];
export const SERVER_TOP_CENTER: Point3 = [223, 2, SERVER_H];
export const SERVER_SLOTS: [Point3, Point3, Point3] = [
  [223, -13, SERVER_H],
  [223, 2, SERVER_H],
  [223, 17, SERVER_H],
];

/* Bench base */

export const BASE_ART = buildBenchBase(BASE, P, {
  baseH: BASE_H,
  footH: FOOT_H,
  labelX: -254,
  labelY: 86,
  labelW: 96,
  labelD: 14,
});

export const BENCH_MARKINGS = {
  zoneLines: joinPaths([
    lineOnTop([-174, -104], [-174, 104], 0, P),
    lineOnTop([160, -104], [160, 104], 0, P),
  ]),
  plateText: topMatrix([-246, 95], 0.8, P, "x"),
};

/* Conduit tracks */

export type LinkId =
  | "laptop-home"
  | "home-isp"
  | "isp-dns"
  | "isp-top"
  | "top-top"
  | "top-server"
  | "isp-low"
  | "low-low"
  | "low-server"
  | "dns-a"
  | "dns-b"
  | "dns-c"
  | "ns-auth"
  | "ns-tld"
  | "ns-root";

export interface ConduitArt {
  railA: string;
  railB: string;
  ties: string;
  center: string;
}

function multiTrack(points: [number, number][], z = TRACK_Z): ConduitArt {
  const railA: string[] = [];
  const railB: string[] = [];
  const ties: string[] = [];
  const center: string[] = [];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const seg = buildConduitTrack(a, b, z, 6.4, P, 12);
    railA.push(seg.railA);
    railB.push(seg.railB);
    ties.push(seg.ties);
    center.push(lineOnTop(a, b, z, P));
  }
  return {
    railA: joinPaths(railA),
    railB: joinPaths(railB),
    ties: joinPaths(ties),
    center: joinPaths(center),
  };
}

export const CONDUIT_ART: Record<LinkId, ConduitArt> = {
  "laptop-home": multiTrack([
    [-200, 10],
    [-182, 10],
    [-182, 28],
    [-144, 28],
  ]),
  "home-isp": multiTrack([
    [-144, 28],
    [-60, 28],
    [-24, 28],
    [-24, 6],
  ]),
  "isp-dns": multiTrack([
    [-24, 6],
    [-24, -64],
  ]),
  "isp-top": multiTrack([
    [-24, 6],
    [4, -48],
    [39, -48],
  ]),
  "top-top": multiTrack([
    [39, -48],
    [129, -48],
  ]),
  "top-server": multiTrack([
    [129, -48],
    [168, -48],
    [178, 2],
    [196, 2],
  ]),
  "isp-low": multiTrack([
    [-24, 6],
    [4, 74],
    [39, 74],
  ]),
  "low-low": multiTrack([
    [39, 74],
    [129, 74],
  ]),
  "low-server": multiTrack([
    [129, 74],
    [168, 74],
    [178, 2],
    [196, 2],
  ]),
  "dns-a": multiTrack([
    [-48, NS_BUS_Y],
    [nsX("auth"), NS_BUS_Y],
  ]),
  "dns-b": multiTrack([
    [nsX("auth"), NS_BUS_Y],
    [nsX("tld"), NS_BUS_Y],
  ]),
  "dns-c": multiTrack([
    [nsX("tld"), NS_BUS_Y],
    [nsX("root"), NS_BUS_Y],
  ]),
  "ns-auth": multiTrack([
    [nsX("auth"), NS_BUS_Y],
    [nsX("auth"), NS_FRONT],
  ]),
  "ns-tld": multiTrack([
    [nsX("tld"), NS_BUS_Y],
    [nsX("tld"), NS_FRONT],
  ]),
  "ns-root": multiTrack([
    [nsX("root"), NS_BUS_Y],
    [nsX("root"), NS_FRONT],
  ]),
};

/** The links a question to each name server travels, from the resolver. */
export const NS_LINKS: Record<NsId, LinkId[]> = {
  auth: ["dns-a", "ns-auth"],
  tld: ["dns-a", "dns-b", "ns-tld"],
  root: ["dns-a", "dns-b", "dns-c", "ns-root"],
};

// Short spur connectors from each chassis into its main conduit rail
export const SPUR_CONDUITS = joinPaths([
  lineOnTop([-194, -54], [-182, -54], TRACK_Z, P),
  lineOnTop([-182, -54], [-182, 10], TRACK_Z, P),
  lineOnTop([-144, 18], [-144, 28], TRACK_Z, P),
  lineOnTop([-60, 18], [-60, 28], TRACK_Z, P),
  lineOnTop([-38, 6], [-24, 6], TRACK_Z, P),
  lineOnTop([39, -58], [39, -48], TRACK_Z, P),
  lineOnTop([129, -58], [129, -48], TRACK_Z, P),
  lineOnTop([39, 62], [39, 74], TRACK_Z, P),
  lineOnTop([129, 62], [129, 74], TRACK_Z, P),
]);

export const JUNCTION_PADS: SolidPaths[] = [
  [-24, 6],
  [178, 2],
].map(([cx, cy]) => cylinder(cx, cy, 5.5, 0, TRACK_Z, P, 18, 0.3));

/* Physical Bridge Gate on the upper rail (between TOP_1 and TOP_2) */

const BRIDGE_LEFT_X = 64;
const BRIDGE_RIGHT_X = 104;
const BRIDGE_MID_X = 84;
const BRIDGE_Y0 = -53;
const BRIDGE_Y1 = -43;
const BRIDGE_Z = 2;
const BRIDGE_LEAF_H = 3;

const BRIDGE_TRENCH_PLAN: Plan = {
  x: BRIDGE_LEFT_X,
  y: BRIDGE_Y0 - 1,
  w: BRIDGE_RIGHT_X - BRIDGE_LEFT_X,
  d: BRIDGE_Y1 - BRIDGE_Y0 + 2,
  r: 1,
};

function tiltedLeaf(
  hingeX: number,
  dir: 1 | -1,
  length: number,
  angleDeg: number,
): { fill: string; top: string; front: string; outline: string } {
  const rad = (angleDeg * Math.PI) / 180;
  const dx = Math.cos(rad) * length * dir;
  const dz = Math.sin(rad) * length;
  const th = 2.6;
  const nx = -Math.sin(rad) * th * dir;
  const nz = Math.cos(rad) * th;

  const p10 = at([hingeX + dx, BRIDGE_Y0, BRIDGE_Z + dz]);
  const p11 = at([hingeX + dx, BRIDGE_Y1, BRIDGE_Z + dz]);
  const p01 = at([hingeX, BRIDGE_Y1, BRIDGE_Z]);

  const t00 = at([hingeX + nx, BRIDGE_Y0, BRIDGE_Z + nz]);
  const t10 = at([hingeX + dx + nx, BRIDGE_Y0, BRIDGE_Z + dz + nz]);
  const t11 = at([hingeX + dx + nx, BRIDGE_Y1, BRIDGE_Z + dz + nz]);
  const t01 = at([hingeX + nx, BRIDGE_Y1, BRIDGE_Z + nz]);

  const topFace = pathOf([t00, t10, t11, t01], true);
  const frontFace = pathOf([p01, p11, t11, t01], true);
  const endFace = pathOf([p10, p11, t11, t10], true);
  const fill = joinPaths([topFace, frontFace, endFace]);
  const outline = joinPaths([topFace, frontFace]);

  return { fill, top: topFace, front: frontFace, outline };
}

export const BRIDGE_ART = {
  trench: planOutline(BRIDGE_TRENCH_PLAN, 0, P, 3),
  trenchHatch: joinPaths(
    [0, 1, 2, 3, 4].map((i) => {
      const x = BRIDGE_LEFT_X + 4 + i * 7.5;
      return lineOnTop([x, BRIDGE_Y0], [x + 4, BRIDGE_Y1], 0, P);
    }),
  ),
  pierLeft: solid(
    { x: BRIDGE_LEFT_X - 7, y: BRIDGE_Y0 - 2, w: 7, d: 14, r: 1 },
    0,
    6,
    3,
    0.4,
  ),
  pierRight: solid(
    { x: BRIDGE_RIGHT_X, y: BRIDGE_Y0 - 2, w: 7, d: 14, r: 1 },
    0,
    6,
    3,
    0.4,
  ),
  tripLamp: solid(
    { x: BRIDGE_LEFT_X - 6, y: BRIDGE_Y0 + 1, w: 5, d: 5, r: 1 },
    6,
    2.4,
    3,
    0.3,
  ),
  closedLeft: solid(
    {
      x: BRIDGE_LEFT_X,
      y: BRIDGE_Y0,
      w: BRIDGE_MID_X - BRIDGE_LEFT_X - 0.6,
      d: BRIDGE_Y1 - BRIDGE_Y0,
      r: 0.8,
    },
    BRIDGE_Z,
    BRIDGE_LEAF_H,
    3,
    0.3,
  ),
  closedRight: solid(
    {
      x: BRIDGE_MID_X + 0.6,
      y: BRIDGE_Y0,
      w: BRIDGE_RIGHT_X - BRIDGE_MID_X - 0.6,
      d: BRIDGE_Y1 - BRIDGE_Y0,
      r: 0.8,
    },
    BRIDGE_Z,
    BRIDGE_LEAF_H,
    3,
    0.3,
  ),
  closedRails: joinPaths([
    lineOnTop([BRIDGE_LEFT_X, -50.5], [BRIDGE_RIGHT_X, -50.5], BRIDGE_Z + BRIDGE_LEAF_H, P),
    lineOnTop([BRIDGE_LEFT_X, -45.5], [BRIDGE_RIGHT_X, -45.5], BRIDGE_Z + BRIDGE_LEAF_H, P),
  ]),
  openLeft: tiltedLeaf(BRIDGE_LEFT_X, 1, 18.5, 48),
  openRight: tiltedLeaf(BRIDGE_RIGHT_X, -1, 18.5, 48),
  cutGapLine: lineOnTop([BRIDGE_LEFT_X + 2, -48], [BRIDGE_RIGHT_X - 2, -48], 0.5, P),
  cutLabel: topMatrix([BRIDGE_LEFT_X + 8, BRIDGE_Y1 + 10], 0, P, "x"),
};

/* Station 1: Laptop console + angled screen lid + 3 arrival slots */

const LID_B0 = at([LAPTOP_PLAN.x + 2, LAPTOP_PLAN.y + 2, LAPTOP_H]);
const LID_B1 = at([LAPTOP_PLAN.x + LAPTOP_PLAN.w - 2, LAPTOP_PLAN.y + 2, LAPTOP_H]);
const LID_T0 = at([LAPTOP_PLAN.x + 2, LAPTOP_PLAN.y - 7, LAPTOP_H + 22]);
const LID_T1 = at([
  LAPTOP_PLAN.x + LAPTOP_PLAN.w - 2,
  LAPTOP_PLAN.y - 7,
  LAPTOP_H + 22,
]);

const SCR_B0 = at([LAPTOP_PLAN.x + 5, LAPTOP_PLAN.y + 1, LAPTOP_H + 2.5]);
const SCR_B1 = at([
  LAPTOP_PLAN.x + LAPTOP_PLAN.w - 5,
  LAPTOP_PLAN.y + 1,
  LAPTOP_H + 2.5,
]);
const SCR_T0 = at([LAPTOP_PLAN.x + 5, LAPTOP_PLAN.y - 5.5, LAPTOP_H + 19.5]);
const SCR_T1 = at([
  LAPTOP_PLAN.x + LAPTOP_PLAN.w - 5,
  LAPTOP_PLAN.y - 5.5,
  LAPTOP_H + 19.5,
]);

export const LAPTOP_ART = {
  tray: solid(LAPTOP_TRAY_PLAN, 0, 2, 4, 0.4),
  traySlots: LAPTOP_SLOTS.map(([cx, cy]) =>
    planOutline({ x: cx - 7.5, y: cy - 7, w: 15, d: 14, r: 1.5 }, 2, P, 3),
  ),
  trayLabels: LAPTOP_SLOTS.map(([cx, cy]) =>
    topMatrix([cx, cy + 2], 2, P, "x"),
  ),
  chassis: buildChassis(LAPTOP_PLAN, 0, LAPTOP_H, P, {
    ventCount: 0,
    lampSide: "front-right",
  }),
  keyboard: joinPaths([
    planOutline(
      { x: LAPTOP_PLAN.x + 5, y: LAPTOP_PLAN.y + 6, w: 34, d: 15, r: 1 },
      LAPTOP_H,
      P,
      3,
    ),
    ...[0, 1, 2].map((row) =>
      lineOnTop(
        [LAPTOP_PLAN.x + 7, LAPTOP_PLAN.y + 9.5 + row * 4],
        [LAPTOP_PLAN.x + 37, LAPTOP_PLAN.y + 9.5 + row * 4],
        LAPTOP_H,
        P,
      ),
    ),
    planOutline(
      { x: LAPTOP_PLAN.x + 14, y: LAPTOP_PLAN.y + 23.5, w: 16, d: 6.5, r: 1 },
      LAPTOP_H,
      P,
      3,
    ),
  ]),
  lidFill: pathOf([LID_B0, LID_B1, LID_T1, LID_T0], true),
  lidScreen: pathOf([SCR_B0, SCR_B1, SCR_T1, SCR_T0], true),
  lidLines: joinPaths([
    pathOf([
      at([LAPTOP_PLAN.x + 9, LAPTOP_PLAN.y - 2.5, LAPTOP_H + 13]),
      at([LAPTOP_PLAN.x + 32, LAPTOP_PLAN.y - 2.5, LAPTOP_H + 13]),
    ]),
    pathOf([
      at([LAPTOP_PLAN.x + 9, LAPTOP_PLAN.y - 1.2, LAPTOP_H + 9.5]),
      at([LAPTOP_PLAN.x + 26, LAPTOP_PLAN.y - 1.2, LAPTOP_H + 9.5]),
    ]),
  ]),
  label: topMatrix([LAPTOP_PLAN.x, LAPTOP_PLAN.y + LAPTOP_PLAN.d + 22], 0, P, "x"),
  ipNote: topMatrix([-254, 51], 0, P, "x"),
  statusNote: topMatrix([-254, 62], 0, P, "x"),
};

/* Station 2 & 3: Home router & ISP router */

export const HOME_ART = {
  chassis: buildChassis(HOME_PLAN, 0, HOME_H, P, { ventCount: 4 }),
  antennas: joinPaths([
    rise([HOME_PLAN.x + 6, HOME_PLAN.y + 4], HOME_H, HOME_H + 12, P),
    rise([HOME_PLAN.x + HOME_PLAN.w - 6, HOME_PLAN.y + 4], HOME_H, HOME_H + 12, P),
  ]),
  antennaTips: [
    at([HOME_PLAN.x + 6, HOME_PLAN.y + 4, HOME_H + 12]),
    at([HOME_PLAN.x + HOME_PLAN.w - 6, HOME_PLAN.y + 4, HOME_H + 12]),
  ],
  label: topMatrix([HOME_PLAN.x, HOME_PLAN.y + HOME_PLAN.d + 22], 0, P, "x"),
  sublabel: topMatrix([HOME_PLAN.x, HOME_PLAN.y + HOME_PLAN.d + 31], 0, P, "x"),
};

export const ISP_ART = {
  chassis: buildChassis(ISP_PLAN, 0, ISP_H, P, { ventCount: 5 }),
  label: topMatrix([ISP_PLAN.x, ISP_PLAN.y + ISP_PLAN.d + 22], 0, P, "x"),
  sublabel: topMatrix([ISP_PLAN.x, ISP_PLAN.y + ISP_PLAN.d + 31], 0, P, "x"),
  note: topMatrix([ISP_PLAN.x, ISP_PLAN.y + ISP_PLAN.d + 42], 0, P, "x"),
};

/* Station 4: Raised DNS Lookup Drum / Server */

export const DNS_ART = {
  chassis: buildChassis(DNS_PLAN, 0, DNS_BASE_H, P, {
    ventCount: 0,
    lampSide: "front-right",
  }),
  drum: cylinder(DNS_CX, DNS_CY, 12, DNS_BASE_H, 16, P, 28, 0.5),
  drumKnurl: knurl(DNS_CX, DNS_CY, 12, DNS_BASE_H + 2, DNS_BASE_H + 14, 24, P),
  drumBand: sideArc(DNS_CX, DNS_CY, 12, DNS_BASE_H + 8, P, 24),
  drumCap: cylinder(DNS_CX, DNS_CY, 7.5, DNS_BASE_H + 16, 2.5, P, 22, 0.3),
  drumRing: ring(DNS_CX, DNS_CY, 4, DNS_BASE_H + 18.5, P, 18),
  label: topMatrix([DNS_PLAN.x - 52, DNS_PLAN.y + 38], 0, P, "x"),
  sublabel: topMatrix([DNS_PLAN.x - 52, DNS_PLAN.y + 47], 0, P, "x"),
};

/* Station 4b: the DNS chain (root, .com, example.com's DNS server) */

export const NS_ARTS: Record<NsId, { chassis: ChassisArt; name: string; line1: string; line2: string }> = {
  root: nsArt("root", "ROOT"),
  tld: nsArt("tld", ".COM"),
  auth: nsArt("auth", "EXAMPLE.COM"),
};

function nsArt(id: NsId, name: string) {
  const plan = NS_PLANS[id];
  return {
    chassis: buildChassis(plan, 0, NS_H, P, { ventCount: 0 }),
    name,
    line1: topMatrix([plan.x + 3, plan.y + 7.5], NS_H, P, "x"),
    line2: topMatrix([plan.x + 3, plan.y + 13.5], NS_H, P, "x"),
  };
}

/* Station 5: 4 compact router relays (2 upper, 2 lower) */

export const RELAY_ARTS = {
  top1: {
    chassis: buildChassis(TOP_1_PLAN, 0, RELAY_H, P, { ventCount: 3 }),
    label: topMatrix([TOP_1_PLAN.x + 2, TOP_1_PLAN.y - 6], 0, P, "x"),
  },
  top2: {
    chassis: buildChassis(TOP_2_PLAN, 0, RELAY_H, P, { ventCount: 3 }),
    label: topMatrix([TOP_2_PLAN.x + 2, TOP_2_PLAN.y - 6], 0, P, "x"),
  },
  low1: {
    chassis: buildChassis(LOW_1_PLAN, 0, RELAY_H, P, { ventCount: 3 }),
    label: topMatrix([LOW_1_PLAN.x + 2, LOW_1_PLAN.y + LOW_1_PLAN.d + 24], 0, P, "x"),
  },
  low2: {
    chassis: buildChassis(LOW_2_PLAN, 0, RELAY_H, P, { ventCount: 3 }),
    label: topMatrix([LOW_2_PLAN.x + 2, LOW_2_PLAN.y + LOW_2_PLAN.d + 24], 0, P, "x"),
  },
};

/* Station 6: example.com Server Rack with 3 top receiving slots */

export const SERVER_ART = {
  chassis: buildChassis(SERVER_PLAN, 0, SERVER_H, P, {
    ventCount: 0,
    lampSide: "front-left",
  }),
  rackSeams: joinPaths([
    sideSeam(SERVER_PLAN, 7, P, 4),
    sideSeam(SERVER_PLAN, 14, P, 4),
    sideSeam(SERVER_PLAN, 21, P, 4),
  ]),
  slots: SERVER_SLOTS.map(([cx, cy]) =>
    planOutline({ x: cx - 14, y: cy - 5.5, w: 28, d: 11, r: 1.5 }, SERVER_H, P, 3),
  ),
  slotLabels: SERVER_SLOTS.map(([cx, cy]) =>
    topMatrix([cx + 8, cy + 2], SERVER_H, P, "x"),
  ),
  label: topMatrix([SERVER_PLAN.x, SERVER_PLAN.y + SERVER_PLAN.d + 14], 0, P, "x"),
  sublabel: topMatrix([SERVER_PLAN.x, SERVER_PLAN.y + SERVER_PLAN.d + 23], 0, P, "x"),
  note: topMatrix([SERVER_PLAN.x, SERVER_PLAN.y + SERVER_PLAN.d + 36], 0, P, "x"),
};

/* Moving pucks (built at origin [0, 0, 0] and translated via moveGroupTo) */

export const PUCK_QUERY = {
  ...buildPuck(PUCK_ORIGIN, P, { w: 15, d: 13, h: 9 }),
  text: topMatrix([0, 2.2], 9, P, "x"),
};

export const PUCK_ANSWER = {
  ...buildPuck(PUCK_ORIGIN, P, { w: 18, d: 13, h: 9 }),
  text: topMatrix([0, 2.2], 9, P, "x"),
};

export const PUCK_REQUEST = {
  ...buildPuck(PUCK_ORIGIN, P, { w: 20, d: 13, h: 9 }),
  text: topMatrix([0, 2.2], 9, P, "x"),
};

export const PUCK_PACKET = {
  ...buildPuck(PUCK_ORIGIN, P, { w: 15, d: 13, h: 9 }),
  text: topMatrix([0, 2.2], 9, P, "x"),
};
