import {
  boxCorners,
  dotGrid,
  fitProjection,
  insetPlan,
  iso,
  joinPaths,
  lineOnTop,
  planOutline,
  segment,
  sideMatrix,
  slabOf,
  topMatrix,
  translateAlong,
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

export const BOOK_IDS = [41, 42, 43, 44] as const;
export type BookId = (typeof BOOK_IDS)[number];

export interface DrawerArt {
  id: BookId;
  bayOutline: string;
  box: SolidPaths;
  handle: SolidPaths;
  lamp: SolidPaths;
  labelMatrix: string;
  metaMatrix: string;
  slideTransform: string;
}

export interface LibraryRigGeometry {
  P: Projection;
  bench: BenchBaseArt;
  client: {
    base: SolidPaths;
    chassis: ChassisArt;
    screenBezel: string;
    screenPlate: SolidPaths;
    keyboard: SolidPaths;
    keyDots: Flat[];
    portReq: SolidPaths;
    portRes: SolidPaths;
    titleMatrix: string;
    subMatrix: string;
    lampMatrix: string;
    anchorReq: Flat;
    anchorRes: Flat;
    anchorLabel: Flat;
  };
  tracks: {
    reqBed: SolidPaths;
    resBed: SolidPaths;
    reqTrack: { railA: string; railB: string; ties: string };
    resTrack: { railA: string; railB: string; ties: string };
    reqPath: readonly Point3[];
    resPath: readonly Point3[];
  };
  arch: {
    backPillar: SolidPaths;
    frontPillar: SolidPaths;
    bridge: SolidPaths;
    bridgeGroove: string;
    bridgeLamp: SolidPaths;
    stampPlate: SolidPaths;
    stampHead: SolidPaths;
    stampDipTransform: (amount: number) => string;
    methodMatrix: string;
    pathMatrix: string;
  };
  pucks: {
    reqA: PuckArt;
    reqB: PuckArt;
    res: PuckArt;
  };
  cabinet: {
    body: SolidPaths;
    cap: SolidPaths;
    topGroove: string;
    vents: string;
    screws: Flat[];
    drawers: DrawerArt[];
    titleAnchor: Flat;
    noteAnchor: Flat;
    semaphore: {
      base: SolidPaths;
      tower: SolidPaths;
      beacon: SolidPaths;
      codeMatrix: string;
      tagMatrix: string;
    };
  };
}

const BASE_PLAN: Plan = { x: 0, y: 0, w: 356, d: 134, r: 10 };

export function buildLibraryRig(): LibraryRigGeometry {
  const bounds: Point3[] = [
    ...boxCorners(BASE_PLAN, -15, 0),
    ...boxCorners({ x: 224, y: 20, w: 122, d: 96, r: 0 }, 0, 110),
    [280, 126, 60],
  ];

  const fitted = fitProjection(bounds, VIEW_W, VIEW_H, {
    pad: 26,
    headroom: 14,
    azimuth: 58,
    elevation: 25,
  });

  // Nudge rig right so the left-side Request/Response readout plates have clean room.
  const P: Projection = {
    ...fitted,
    origin: [fitted.origin[0] + 68, fitted.origin[1] + 8],
  };

  const bench = buildBenchBase(BASE_PLAN, P, {
    baseH: 9,
    footH: 5,
    labelX: 112,
    labelY: 114,
    labelW: 92,
    labelD: 12,
  });

  // Left station: Client terminal console
  const clientBasePlan: Plan = { x: 16, y: 24, w: 86, d: 88, r: 6 };
  const clientChassisPlan: Plan = { x: 20, y: 26, w: 74, d: 66, r: 5 };
  const clientScreenPlan: Plan = { x: 26, y: 33, w: 50, d: 44, r: 3 };
  const keyboardPlan: Plan = { x: 24, y: 95, w: 66, d: 13, r: 2 };

  const clientChassis = buildChassis(clientChassisPlan, 14, 28, P, {
    ventCount: 4,
    lampSide: "front-right",
  });

  const client = {
    base: slabOf(clientBasePlan, 0, 14, P, 5, 1.0),
    chassis: clientChassis,
    screenBezel: planOutline(insetPlan(clientScreenPlan, -1.5), 42.2, P, 4),
    screenPlate: slabOf(clientScreenPlan, 42, 1.4, P, 4, 0.3),
    keyboard: slabOf(keyboardPlan, 14, 4.5, P, 3, 0.5),
    keyDots: dotGrid(29, 98, 10, 2, 6, 18.7, P),
    portReq: slabOf({ x: 98, y: 45, w: 6, d: 10, r: 1.2 }, 2, 8, P, 2, 0.3),
    portRes: slabOf({ x: 98, y: 81, w: 6, d: 10, r: 1.2 }, 2, 8, P, 2, 0.3),
    titleMatrix: topMatrix([30, 46], 43.6, P, "x"),
    subMatrix: topMatrix([30, 58], 43.6, P, "x"),
    lampMatrix: sideMatrix([57, 108.2], 12, P, "left"),
    anchorReq: iso([54, 24, 42], P),
    anchorRes: iso([56, 112, 8], P),
    anchorLabel: iso([58, 114, 0], P),
  };

  // Center: Twin-rail request & response conduit track
  const reqY = 50;
  const resY = 86;
  const tracks = {
    reqBed: slabOf({ x: 102, y: reqY - 8, w: 124, d: 16, r: 2 }, 0, 1.5, P, 3),
    resBed: slabOf({ x: 102, y: resY - 8, w: 124, d: 16, r: 2 }, 0, 1.5, P, 3),
    reqTrack: buildConduitTrack([105, reqY], [223, reqY], 2, 9, P, 13),
    resTrack: buildConduitTrack([105, resY], [223, resY], 2, 9, P, 13),
    reqPath: [
      [110, reqY, 2.2],
      [164, reqY, 2.2],
      [218, reqY, 2.2],
    ] as readonly Point3[],
    resPath: [
      [218, resY, 2.2],
      [164, resY, 2.2],
      [110, resY, 2.2],
    ] as readonly Point3[],
  };

  // Center gantry: Mechanical Method Stamp Arch
  const arch = {
    backPillar: slabOf({ x: 155, y: 20, w: 18, d: 18, r: 3 }, 0, 50, P, 4, 0.8),
    frontPillar: slabOf({ x: 155, y: 98, w: 18, d: 18, r: 3 }, 0, 50, P, 4, 0.8),
    bridge: slabOf({ x: 152, y: 18, w: 24, d: 100, r: 4 }, 50, 11, P, 5, 1.0),
    bridgeGroove: planOutline({ x: 155, y: 21, w: 18, d: 94, r: 2.5 }, 61, P, 4),
    bridgeLamp: slabOf({ x: 161, y: 104, w: 6, d: 6, r: 1.5 }, 61, 2.4, P, 3, 0.4),
    stampPlate: slabOf({ x: 155, y: 36, w: 18, d: 58, r: 2 }, 61, 1.4, P, 3),
    stampHead: slabOf({ x: 157, y: reqY - 8, w: 14, d: 16, r: 2 }, 39, 11, P, 3, 0.5),
    stampDipTransform: (amount: number) => translateAlong(P, [0, 0, -5.5 * amount]),
    methodMatrix: topMatrix([161, 79], 62.6, P, "y"),
    pathMatrix: sideMatrix([164, 118.2], 57.5, P, "left"),
  };

  // Moving pucks (built at their starting origins)
  const pucks = {
    reqA: buildPuck([110, reqY, 2.2], P, { w: 18, d: 13, h: 9, r: 2 }),
    reqB: buildPuck([110, reqY, 2.2], P, { w: 18, d: 13, h: 9, r: 2 }),
    res: buildPuck([218, resY, 2.2], P, { w: 18, d: 13, h: 9, r: 2 }),
  };

  // Right station: Library API Card-Catalog Server Cabinet
  const cabPlan: Plan = { x: 226, y: 22, w: 116, d: 90, r: 5 };
  const cabCapPlan: Plan = { x: 224.5, y: 20.5, w: 119, d: 93, r: 5.5 };
  const cabTopZ = 78;

  const cabVents = joinPaths(
    [0, 1, 2, 3].map((i) =>
      lineOnTop([233, 30 + i * 6.5], [258, 30 + i * 6.5], cabTopZ, P),
    ),
  );

  const cabScrews = [
    [230, 26],
    [338, 26],
    [230, 108],
    [338, 108],
  ].map(([x, y]) => iso([x, y, cabTopZ], P));

  // Drawers ordered bottom-to-top (#44 at bottom, #41 at top) for exact painter's order.
  const drawerOrder: readonly { id: BookId; z: number }[] = [
    { id: 44, z: 6 },
    { id: 43, z: 22 },
    { id: 42, z: 38 },
    { id: 41, z: 54 },
  ];

  const drawers: DrawerArt[] = drawerOrder.map(({ id, z }) => {
    const h = 12.5;
    const x0 = 236;
    const w = 96;
    const faceY = cabPlan.y + cabPlan.d; // 112
    const bayOutline = joinPaths([
      segment([x0, faceY, z], [x0 + w, faceY, z], P),
      segment([x0 + w, faceY, z], [x0 + w, faceY, z + h], P),
      segment([x0 + w, faceY, z + h], [x0, faceY, z + h], P),
      segment([x0, faceY, z + h], [x0, faceY, z], P),
    ]);

    return {
      id,
      bayOutline,
      box: slabOf({ x: x0, y: faceY - 5, w, d: 11, r: 1.8 }, z, h, P, 3, 0.5),
      handle: slabOf(
        { x: x0 + w / 2 - 8, y: faceY + 6, w: 16, d: 2.4, r: 0.7 },
        z + 4.3,
        3.4,
        P,
        2,
      ),
      lamp: slabOf(
        { x: x0 + 4, y: faceY + 5.6, w: 4.4, d: 2, r: 0.7 },
        z + 4.4,
        3.6,
        P,
        2,
      ),
      labelMatrix: sideMatrix([x0 + 11, faceY + 6.2], z + 8.3, P, "left"),
      metaMatrix: sideMatrix([x0 + w - 4, faceY + 6.2], z + 8.3, P, "left"),
      slideTransform: translateAlong(P, [0, 6.5, 0]),
    };
  });

  // Top Status Semaphore Tower on cabinet roof
  const semaphore = {
    base: slabOf({ x: 264, y: 46, w: 44, d: 34, r: 4 }, cabTopZ, 5, P, 4, 0.6),
    tower: slabOf({ x: 268, y: 50, w: 36, d: 26, r: 3 }, cabTopZ + 5, 19, P, 4, 0.6),
    beacon: slabOf({ x: 273, y: 54, w: 26, d: 18, r: 3 }, cabTopZ + 24, 5, P, 4, 0.5),
    codeMatrix: sideMatrix([286, 76.3], cabTopZ + 18.5, P, "left"),
    tagMatrix: sideMatrix([286, 76.3], cabTopZ + 10.5, P, "left"),
  };

  const cabinet = {
    body: slabOf(cabPlan, 0, 74, P, 5, 1.2),
    cap: slabOf(cabCapPlan, 74, 4, P, 5, 0.8),
    topGroove: planOutline(insetPlan(cabPlan, 4), cabTopZ, P, 4),
    vents: cabVents,
    screws: cabScrews,
    drawers,
    titleAnchor: iso([284, 22, cabTopZ + 33], P),
    noteAnchor: iso([284, 128, 0], P),
    semaphore,
  };

  return {
    P,
    bench,
    client,
    tracks,
    arch,
    pucks,
    cabinet,
  };
}
