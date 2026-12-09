import {
  boxCorners,
  cylinder,
  dotGrid,
  insetPlan,
  iso,
  joinPaths,
  lineOnTop,
  onTop,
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
  type Projection,
  type SolidPaths,
  fitProjection,
} from "@/components/analogy/iso/iso-kit";
import {
  buildBenchBase,
  buildChassis,
  buildConduitTrack,
  buildDialGauge,
  buildPuck,
  type BenchBaseArt,
  type ChassisArt,
  type DialGaugeArt,
  type PuckArt,
} from "@/components/analogy/iso/parts";

export const STAGE_W = 900;
export const STAGE_H = 400;

// World dimensions of the Request Dispatch Console bench.
const BASE_PLAN: Plan = { x: 0, y: 0, w: 468, d: 140, r: 8 };
const BASE_H = 10;
const FOOT_H = 5;

// Station X centers along the assembly rail (left to right).
export const CLIENT_X = 48;
export const ROUTER_X = 144;
export const CONTROLLER_X = 240;
export const SERVICE_X = 334;
export const DATABASE_X = 421;

export const RAIL_Y = 105;
export const DOCK_Y = 88;
export const RAIL_Z = 3.5;

// 3D waypoints for puck motion along the rail and station docks.
export const WAYPOINTS = {
  clientDock: [CLIENT_X, DOCK_Y, RAIL_Z] as Point3,
  clientRail: [CLIENT_X, RAIL_Y, RAIL_Z] as Point3,
  waitBesideClient: [78, RAIL_Y, RAIL_Z] as Point3,
  waitBeforeRouter: [108, RAIL_Y, RAIL_Z] as Point3,
  routerRail: [ROUTER_X, RAIL_Y, RAIL_Z] as Point3,
  routerDock: [ROUTER_X, DOCK_Y, RAIL_Z] as Point3,
  controllerRail: [CONTROLLER_X, RAIL_Y, RAIL_Z] as Point3,
  controllerDock: [CONTROLLER_X, DOCK_Y, RAIL_Z] as Point3,
  serviceRail: [SERVICE_X, RAIL_Y, RAIL_Z] as Point3,
  serviceDock: [SERVICE_X, DOCK_Y, RAIL_Z] as Point3,
  databaseRail: [DATABASE_X, RAIL_Y, RAIL_Z] as Point3,
  databaseDock: [DATABASE_X, DOCK_Y, RAIL_Z] as Point3,
} as const;

// Raised Route Table Board behind the Router Console.
const BOARD_PLAN: Plan = { x: 74, y: 14, w: 212, d: 8, r: 2.5 };
const BOARD_Z0 = 26;
const BOARD_H = 72;
const BOARD_TOP = BOARD_Z0 + BOARD_H; // 98

/** Local vertical centers (v, top-down) of the 5 rows on the Route Table Board. */
export const BOARD_ROW_V = [19, 30, 41, 52, 64] as const;
/** Corresponding world Z centers for the 3D route-scanner indicator. */
export const SCANNER_ROW_Z = BOARD_ROW_V.map((v) => BOARD_TOP - v);
export const SCANNER_ORIGIN: Point3 = [BOARD_PLAN.x - 4, BOARD_PLAN.y + BOARD_PLAN.d + 0.5, SCANNER_ROW_Z[0]];

export interface TerminalArt {
  deck: SolidPaths;
  monitor: SolidPaths;
  screenFrame: string;
  screenLines: string;
  keys: Flat[];
  lamp: SolidPaths;
  labelTransform: string;
}

export interface RouterArt {
  chassis: ChassisArt;
  ports: Flat[];
  portFrame: string;
  labelTransform: string;
}

export interface ControllerArt {
  chassis: ChassisArt;
  pillars: SolidPaths[];
  head: SolidPaths;
  headGroove: string;
  labelTransform: string;
}

export interface ServiceArt {
  chassis: ChassisArt;
  gauge: DialGaugeArt;
  gearHub: SolidPaths;
  gearRing: string;
  labelTransform: string;
}

export interface DatabaseArt {
  cabinet: SolidPaths;
  cap: SolidPaths;
  drawerSeams: string;
  drawerFrames: string;
  drawerHandles: string;
  vents: string;
  screws: Flat[];
  lamp: SolidPaths;
  labelTransform: string;
}

export interface RouteBoardArt {
  stanchions: SolidPaths[];
  flanges: SolidPaths[];
  panel: SolidPaths;
  bezel: string;
  scannerRail: string;
  scanner: SolidPaths;
  faceTransform: string;
  boardWidth: number;
  boardHeight: number;
  routerBus: string;
}

export interface HandoffPlaqueArt {
  stanchion: SolidPaths;
  panel: SolidPaths;
  bezel: string;
  faceTransform: string;
  width: number;
  height: number;
  busLine: string;
}

export interface BenchGeometry {
  projection: Projection;
  base: BenchBaseArt;
  railBed: SolidPaths;
  railTrack: { railA: string; railB: string; ties: string };
  spurs: string;
  linkPaths: {
    "client-router": string;
    "router-table": string;
    "router-controller": string;
    "controller-service": string;
    "service-database": string;
  };
  routeBoard: RouteBoardArt;
  handoffPlaque: HandoffPlaqueArt;
  terminal: TerminalArt;
  router: RouterArt;
  controller: ControllerArt;
  service: ServiceArt;
  database: DatabaseArt;
  puckOrigin: Point3;
  puck: PuckArt;
  puckLabelPos: Flat;
  clientWireAnchor: Flat;
}

function buildTerminal(P: Projection): TerminalArt {
  const deckPlan: Plan = { x: 18, y: 50, w: 60, d: 38, r: 3 };
  const monPlan: Plan = { x: 22, y: 50, w: 52, d: 22, r: 2.5 };
  const lampPlan: Plan = { x: 64, y: 54, w: 6, d: 6, r: 1.5 };

  const screenY = monPlan.y + monPlan.d;
  const screenFrame = pathOf(
    [
      iso([monPlan.x + 5, screenY, 13], P),
      iso([monPlan.x + monPlan.w - 5, screenY, 13], P),
      iso([monPlan.x + monPlan.w - 5, screenY, 29], P),
      iso([monPlan.x + 5, screenY, 29], P),
    ],
    true,
  );
  const screenLines = joinPaths([
    segment([monPlan.x + 9, screenY, 25], [monPlan.x + 36, screenY, 25], P),
    segment([monPlan.x + 9, screenY, 21], [monPlan.x + 42, screenY, 21], P),
    segment([monPlan.x + 9, screenY, 17], [monPlan.x + 28, screenY, 17], P),
  ]);

  return {
    deck: slabOf(deckPlan, 0, 9, P, 4, 0.8),
    monitor: slabOf(monPlan, 9, 24, P, 4, 0.8),
    screenFrame,
    screenLines,
    keys: dotGrid(25, 76, 8, 2, 6, 9, P),
    lamp: slabOf(lampPlan, 33, 2.2, P, 3, 0.4),
    labelTransform: topMatrix([CLIENT_X, 122], 0, P, "x"),
  };
}

function buildRouter(P: Projection): RouterArt {
  const plan: Plan = { x: 112, y: 48, w: 64, d: 40, r: 3 };
  const chassis = buildChassis(plan, 0, 26, P, { ventCount: 4, lampSide: "front-right" });
  const portPlan: Plan = { x: 118, y: 54, w: 36, d: 14, r: 1.5 };
  return {
    chassis,
    ports: dotGrid(122, 58, 5, 2, 7, 26, P),
    portFrame: planOutline(portPlan, 26, P, 4),
    labelTransform: topMatrix([ROUTER_X, 122], 0, P, "x"),
  };
}

function buildController(P: Projection): ControllerArt {
  const plan: Plan = { x: 210, y: 50, w: 60, d: 38, r: 3 };
  const chassis = buildChassis(plan, 0, 22, P, { ventCount: 4, lampSide: "front-right" });
  const headPlan: Plan = { x: 218, y: 54, w: 44, d: 22, r: 2.5 };
  return {
    chassis,
    pillars: [
      cylinder(224, 65, 2.2, 22, 7, P, 16),
      cylinder(256, 65, 2.2, 22, 7, P, 16),
    ],
    head: slabOf(headPlan, 29, 8, P, 4, 0.6),
    headGroove: planOutline(insetPlan(headPlan, 3), 37, P, 4),
    labelTransform: topMatrix([CONTROLLER_X, 122], 0, P, "x"),
  };
}

function buildService(P: Projection): ServiceArt {
  const plan: Plan = { x: 304, y: 50, w: 60, d: 38, r: 3 };
  const chassis = buildChassis(plan, 0, 26, P, { ventCount: 3, lampSide: "front-right" });
  return {
    chassis,
    gauge: buildDialGauge(327, 67, 26, 10.5, P),
    gearHub: cylinder(349, 61, 5.5, 26, 3.2, P, 20, 0.4),
    gearRing: ring(349, 61, 3.2, 29.2, P, 16),
    labelTransform: topMatrix([SERVICE_X, 122], 0, P, "x"),
  };
}

function buildDatabase(P: Projection): DatabaseArt {
  const plan: Plan = { x: 394, y: 46, w: 54, d: 42, r: 3 };
  const bodyH = 40;
  const capH = 3;
  const topZ = bodyH + capH;
  const frontY = plan.y + plan.d;

  const drawerZs = [
    [4, 14],
    [16, 26],
    [28, 38],
  ] as const;

  const drawerFrames = joinPaths(
    drawerZs.map(([z0, z1]) =>
      pathOf(
        [
          iso([plan.x + 5, frontY, z0], P),
          iso([plan.x + plan.w - 5, frontY, z0], P),
          iso([plan.x + plan.w - 5, frontY, z1], P),
          iso([plan.x + 5, frontY, z1], P),
        ],
        true,
      ),
    ),
  );

  const drawerHandles = joinPaths(
    drawerZs.map(([z0, z1]) => {
      const zm = (z0 + z1) / 2;
      return segment(
        [plan.x + plan.w / 2 - 7, frontY, zm],
        [plan.x + plan.w / 2 + 7, frontY, zm],
        P,
      );
    }),
  );

  const drawerSeams = joinPaths([
    sideSeam(plan, 15, P, 4),
    sideSeam(plan, 27, P, 4),
  ]);

  const inset = insetPlan(plan, 4);
  const vents = joinPaths(
    [0, 1, 2].map((i) =>
      lineOnTop(
        [inset.x + 2, inset.y + 4 + i * 6],
        [inset.x + 26, inset.y + 4 + i * 6],
        topZ,
        P,
      ),
    ),
  );

  const screwPts = [
    [plan.x + 4, plan.y + 4],
    [plan.x + plan.w - 4, plan.y + 4],
    [plan.x + 4, plan.y + plan.d - 4],
    [plan.x + plan.w - 4, plan.y + plan.d - 4],
  ] as const;

  const lampPlan: Plan = {
    x: plan.x + plan.w - 10,
    y: plan.y + plan.d - 10,
    w: 6,
    d: 6,
    r: 1.5,
  };

  return {
    cabinet: slabOf(plan, 0, bodyH, P, 4, 0.8),
    cap: slabOf(
      {
        x: plan.x - 0.6,
        y: plan.y - 0.6,
        w: plan.w + 1.2,
        d: plan.d + 1.2,
        r: plan.r + 0.4,
      },
      bodyH,
      capH,
      P,
      4,
      0.6,
    ),
    drawerSeams,
    drawerFrames,
    drawerHandles,
    vents,
    screws: screwPts.map(([x, y]) => iso([x, y, topZ], P)),
    lamp: slabOf(lampPlan, topZ, 2.6, P, 3, 0.4),
    labelTransform: topMatrix([DATABASE_X, 122], 0, P, "x"),
  };
}

function buildRouteBoard(P: Projection): RouteBoardArt {
  const legA: Plan = { x: 118, y: 15, w: 8, d: 7, r: 1.5 };
  const legB: Plan = { x: 162, y: 15, w: 8, d: 7, r: 1.5 };
  const flangeA: Plan = { x: 114, y: 12, w: 16, d: 13, r: 2 };
  const flangeB: Plan = { x: 158, y: 12, w: 16, d: 13, r: 2 };

  const frontY = BOARD_PLAN.y + BOARD_PLAN.d;
  const bezel = pathOf(
    [
      iso([BOARD_PLAN.x + 3, frontY, BOARD_Z0 + 3], P),
      iso([BOARD_PLAN.x + BOARD_PLAN.w - 3, frontY, BOARD_Z0 + 3], P),
      iso([BOARD_PLAN.x + BOARD_PLAN.w - 3, frontY, BOARD_TOP - 3], P),
      iso([BOARD_PLAN.x + 3, frontY, BOARD_TOP - 3], P),
    ],
    true,
  );

  // Vertical guide rail on the left side of the board for the 3D route-scanner indicator.
  const scannerRail = joinPaths([
    segment([BOARD_PLAN.x - 4, frontY, BOARD_Z0 + 4], [BOARD_PLAN.x - 4, frontY, BOARD_TOP - 8], P),
    segment([BOARD_PLAN.x - 1, frontY, BOARD_Z0 + 4], [BOARD_PLAN.x - 1, frontY, BOARD_TOP - 8], P),
  ]);

  // 3D scanner carriage built at SCANNER_ORIGIN (row 0 center).
  const [sx, sy, sz] = SCANNER_ORIGIN;
  const scanner = slabOf(
    { x: sx - 3, y: sy - 2.5, w: 7, d: 5, r: 1.2 },
    sz - 3.2,
    6.4,
    P,
    3,
    0.4,
  );

  const routerBus = onTop(
    [
      [ROUTER_X, 48],
      [ROUTER_X, 22],
    ],
    1.2,
    P,
  );

  return {
    stanchions: [slabOf(legA, 2.5, BOARD_Z0 - 2.5, P, 3), slabOf(legB, 2.5, BOARD_Z0 - 2.5, P, 3)],
    flanges: [slabOf(flangeA, 0, 2.5, P, 3), slabOf(flangeB, 0, 2.5, P, 3)],
    panel: slabOf(BOARD_PLAN, BOARD_Z0, BOARD_H, P, 4, 0.8),
    bezel,
    scannerRail,
    scanner,
    faceTransform: sideMatrix([BOARD_PLAN.x, frontY], BOARD_TOP, P, "left"),
    boardWidth: BOARD_PLAN.w,
    boardHeight: BOARD_H,
    routerBus,
  };
}

function buildHandoffPlaque(P: Projection): HandoffPlaqueArt {
  const plan: Plan = { x: 300, y: 15, w: 126, d: 6, r: 2 };
  const z0 = 56;
  const h = 34;
  const top = z0 + h;
  const frontY = plan.y + plan.d;

  const bezel = pathOf(
    [
      iso([plan.x + 2.5, frontY, z0 + 2.5], P),
      iso([plan.x + plan.w - 2.5, frontY, z0 + 2.5], P),
      iso([plan.x + plan.w - 2.5, frontY, top - 2.5], P),
      iso([plan.x + 2.5, frontY, top - 2.5], P),
    ],
    true,
  );

  const busLine = pathOf([
    iso([BOARD_PLAN.x + BOARD_PLAN.w, BOARD_PLAN.y + 4, 72], P),
    iso([plan.x, plan.y + 3, 72], P),
  ]);

  return {
    stanchion: slabOf({ x: 360, y: 16, w: 6, d: 5, r: 1 }, 0, z0, P, 3),
    panel: slabOf(plan, z0, h, P, 3, 0.6),
    bezel,
    faceTransform: sideMatrix([plan.x, frontY], top, P, "left"),
    width: plan.w,
    height: h,
    busLine,
  };
}

export function buildBenchGeometry(): BenchGeometry {
  const bounds: Point3[] = [
    ...boxCorners(BASE_PLAN, -BASE_H - FOOT_H, 48),
    ...boxCorners(BOARD_PLAN, BOARD_Z0, BOARD_TOP + 4),
    [300, 15, 92],
    [426, 21, 92],
  ];

  const P = fitProjection(bounds, STAGE_W, STAGE_H, {
    pad: 18,
    headroom: 6,
    azimuth: 62,
    elevation: 26,
  });

  const base = buildBenchBase(BASE_PLAN, P, {
    baseH: BASE_H,
    footH: FOOT_H,
    labelX: 18,
    labelY: 124,
    labelW: 84,
    labelD: 10,
  });

  const railBed = slabOf({ x: 24, y: 97, w: 420, d: 16, r: 3 }, 0, RAIL_Z, P, 4, 0.6);
  const railTrack = buildConduitTrack([34, RAIL_Y], [434, RAIL_Y], RAIL_Z, 8, P, 14);

  const stationXs = [CLIENT_X, ROUTER_X, CONTROLLER_X, SERVICE_X, DATABASE_X];
  const spurs = joinPaths(
    stationXs.flatMap((x) => [
      lineOnTop([x - 3, DOCK_Y], [x - 3, RAIL_Y - 4], RAIL_Z, P),
      lineOnTop([x + 3, DOCK_Y], [x + 3, RAIL_Y - 4], RAIL_Z, P),
    ]),
  );

  const linkPaths = {
    "client-router": onTop(
      [
        [CLIENT_X, DOCK_Y],
        [CLIENT_X, RAIL_Y],
        [ROUTER_X, RAIL_Y],
        [ROUTER_X, DOCK_Y],
      ],
      RAIL_Z + 0.2,
      P,
    ),
    "router-table": onTop(
      [
        [ROUTER_X, 48],
        [ROUTER_X, 22],
      ],
      1.4,
      P,
    ),
    "router-controller": onTop(
      [
        [ROUTER_X, DOCK_Y],
        [ROUTER_X, RAIL_Y],
        [CONTROLLER_X, RAIL_Y],
        [CONTROLLER_X, DOCK_Y],
      ],
      RAIL_Z + 0.2,
      P,
    ),
    "controller-service": onTop(
      [
        [CONTROLLER_X, DOCK_Y],
        [CONTROLLER_X, RAIL_Y],
        [SERVICE_X, RAIL_Y],
        [SERVICE_X, DOCK_Y],
      ],
      RAIL_Z + 0.2,
      P,
    ),
    "service-database": onTop(
      [
        [SERVICE_X, DOCK_Y],
        [SERVICE_X, RAIL_Y],
        [DATABASE_X, RAIL_Y],
        [DATABASE_X, DOCK_Y],
      ],
      RAIL_Z + 0.2,
      P,
    ),
  };

  const puckOrigin: Point3 = [CLIENT_X, RAIL_Y, RAIL_Z];
  const puck = buildPuck(puckOrigin, P, { w: 16, d: 12, h: 9, r: 1.8 });
  const puckLabelPos = iso([puckOrigin[0], puckOrigin[1], puckOrigin[2] + 15], P);
  const clientWireAnchor = iso([34, 52, 33], P);

  return {
    projection: P,
    base,
    railBed,
    railTrack,
    spurs,
    linkPaths,
    routeBoard: buildRouteBoard(P),
    handoffPlaque: buildHandoffPlaque(P),
    terminal: buildTerminal(P),
    router: buildRouter(P),
    controller: buildController(P),
    service: buildService(P),
    database: buildDatabase(P),
    puckOrigin,
    puck,
    puckLabelPos,
    clientWireAnchor,
  };
}
