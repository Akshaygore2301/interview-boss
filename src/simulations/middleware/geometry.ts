import {
  boxCorners,
  cylinder,
  fitProjection,
  insetPlan,
  iso,
  joinPaths,
  lineOnTop,
  onTop,
  planOutline,
  ring,
  segment,
  sideSeam,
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

export const STAGE_W = 900;
export const STAGE_H = 400;

export const BASE_PLAN: Plan = { x: 0, y: 0, w: 360, d: 132, r: 8 };

/** X-coordinates along the bench: client console on the left, 5 modular bays across the center/right. */
export const CLIENT_X = 36;
export const BAY_X = [108, 162, 216, 270, 324] as const;

export const CONVEYOR_Y = 34;
export const RETURN_Y = 82;
export const ERROR_DESK_X = 209;
export const ERROR_DESK_Y = 110;

export const CONVEYOR_Z = 3.2;
export const RETURN_Z = 2.8;
export const ERROR_PAD_Z = 10.4;

export interface BayGeometry {
  index: number;
  cx: number;
  pad: SolidPaths;
  padGroove: string;
  backPillar: SolidPaths;
  frontPillar: SolidPaths;
  bridge: SolidPaths;
  bridgeGroove: string;
  bridgeSeam: string;
  bridgeVents: string;
  lamp: SolidPaths;
  screws: Flat[];
  bypassLine: string;
  dropRail: string;
  errorSpur: string;
  labelTransform: string;
  sublabelTransform: string;
  bayNumTransform: string;
  detailPos: Flat;
  outcomePos: Flat;
}

export interface ErrorDeskGeometry {
  pad: SolidPaths;
  body: SolidPaths;
  cap: SolidPaths;
  groove: string;
  seam: string;
  catchPad: string;
  lamp: SolidPaths;
  screws: Flat[];
  inRamp: string;
  outRamp: string;
  titleTransform: string;
  statusTransform: string;
}

export interface LogPlateGeometry {
  plate: SolidPaths;
  screen: string;
  titleTransform: string;
  textPos: Flat;
}

export interface BenchGeometry {
  P: Projection;
  base: BenchBaseArt;
  benchTitleTransform: string;
  client: ChassisArt;
  clientPad: SolidPaths;
  clientTitleTransform: string;
  clientSubTransform: string;
  clientNotePos: Flat;
  clientLaunchRail: string;
  clientIntakeRail: string;
  conveyorBed: SolidPaths;
  conveyorTrack: { railA: string; railB: string; ties: string };
  conveyorSegments: string[];
  returnBed: SolidPaths;
  returnTrack: { railA: string; railB: string; ties: string };
  returnSegments: string[];
  errorChuteToDesk: string[];
  errorChuteFromDesk: string;
  bays: BayGeometry[];
  errorDesk: ErrorDeskGeometry;
  logPlate: LogPlateGeometry;
  requestPuck: PuckArt;
  responsePuck: PuckArt;
  liftedOffset: string;
  rollers: SolidPaths[];
}

export function buildBenchGeometry(): BenchGeometry {
  const bounds: Point3[] = [
    ...boxCorners(BASE_PLAN, -16, 40),
    [BASE_PLAN.x - 4, BASE_PLAN.y - 4, 0],
    [BASE_PLAN.x + BASE_PLAN.w + 4, BASE_PLAN.y + BASE_PLAN.d + 4, 0],
  ];

  const P = fitProjection(bounds, STAGE_W, STAGE_H, {
    pad: 20,
    headroom: 8,
    azimuth: 60,
    elevation: 28,
  });

  const base = buildBenchBase(BASE_PLAN, P, {
    baseH: 10,
    footH: 6,
    labelX: 274,
    labelY: 108,
    labelW: 68,
    labelD: 12,
  });

  // Client console on the left
  const clientPadPlan: Plan = { x: 12, y: 16, w: 48, d: 46, r: 4 };
  const clientPlan: Plan = { x: 15, y: 19, w: 42, d: 40, r: 3 };
  const client = buildChassis(clientPlan, 2, 23, P, {
    ventCount: 3,
    lampSide: "front-right",
  });

  const clientLaunchRail = segment(
    [57, CONVEYOR_Y, CONVEYOR_Z],
    [66, CONVEYOR_Y, CONVEYOR_Z],
    P,
  );
  const clientIntakeRail = joinPaths([
    segment([CLIENT_X, 62, RETURN_Z], [CLIENT_X, RETURN_Y, RETURN_Z], P),
    segment([CLIENT_X, RETURN_Y, RETURN_Z], [64, RETURN_Y, RETURN_Z], P),
  ]);

  // Forward conveyor bed & rails (y = 34)
  const conveyorBedPlan: Plan = { x: 64, y: 26, w: 280, d: 16, r: 2 };
  const conveyorBed = slabOf(conveyorBedPlan, 0, CONVEYOR_Z - 0.4, P, 4, 0.5);
  const conveyorTrack = buildConduitTrack(
    [66, CONVEYOR_Y],
    [340, CONVEYOR_Y],
    CONVEYOR_Z,
    11,
    P,
    12,
  );

  const rollers: SolidPaths[] = [
    cylinder(68, CONVEYOR_Y, 3.2, 0.4, CONVEYOR_Z - 0.2, P, 16),
    cylinder(338, CONVEYOR_Y, 3.2, 0.4, CONVEYOR_Z - 0.2, P, 16),
  ];

  // Active forward segments: 0 = client -> bay1, 1 = bay1 -> bay2, ..., 4 = bay4 -> bay5
  const stopXs = [CLIENT_X + 21, ...BAY_X];
  const conveyorSegments = BAY_X.map((_, i) =>
    segment(
      [stopXs[i], CONVEYOR_Y, CONVEYOR_Z + 0.3],
      [stopXs[i + 1], CONVEYOR_Y, CONVEYOR_Z + 0.3],
      P,
    ),
  );

  // Main response return track (y = 82)
  const returnBedPlan: Plan = { x: 58, y: 76, w: 274, d: 12, r: 2 };
  const returnBed = slabOf(returnBedPlan, 0, RETURN_Z - 0.4, P, 4, 0.4);
  const returnTrack = buildConduitTrack(
    [62, RETURN_Y],
    [328, RETURN_Y],
    RETURN_Z,
    8,
    P,
    14,
  );

  const returnStopXs = [CLIENT_X, ...BAY_X];
  const returnSegments = BAY_X.map((_, i) =>
    segment(
      [returnStopXs[i], RETURN_Y, RETURN_Z + 0.3],
      [returnStopXs[i + 1], RETURN_Y, RETURN_Z + 0.3],
      P,
    ),
  );

  // 5 Modular Cartridge Bays
  const bays: BayGeometry[] = BAY_X.map((cx, index) => {
    const padPlan: Plan = { x: cx - 18, y: 13, w: 36, d: 44, r: 3 };
    const backPlan: Plan = { x: cx - 14, y: 15, w: 28, d: 9, r: 2 };
    const frontPlan: Plan = { x: cx - 14, y: 44, w: 28, d: 10, r: 2 };
    const bridgePlan: Plan = { x: cx - 16, y: 14, w: 32, d: 41, r: 2.6 };
    const bridgeZ = 17;
    const bridgeH = 10;
    const bridgeTop = bridgeZ + bridgeH;
    const inset = insetPlan(bridgePlan, 3);

    const bridgeVents = joinPaths(
      [0, 1, 2].map((v) =>
        lineOnTop(
          [inset.x + 2, inset.y + 3 + v * 3],
          [inset.x + 14, inset.y + 3 + v * 3],
          bridgeTop,
          P,
        ),
      ),
    );

    const lampPlan: Plan = {
      x: bridgePlan.x + bridgePlan.w - 8.5,
      y: bridgePlan.y + bridgePlan.d - 8.5,
      w: 5.5,
      d: 5.5,
      r: 1.4,
    };

    const screwPts = [
      [bridgePlan.x + 3, bridgePlan.y + 3],
      [bridgePlan.x + bridgePlan.w - 3, bridgePlan.y + 3],
      [bridgePlan.x + 3, bridgePlan.y + bridgePlan.d - 3],
    ] as const;

    const dropRail = segment([cx, 56, RETURN_Z], [cx, RETURN_Y, RETURN_Z], P);
    const errorSpur = joinPaths([
      segment([cx, RETURN_Y, RETURN_Z + 0.2], [ERROR_DESK_X, RETURN_Y, RETURN_Z + 0.2], P),
      segment([ERROR_DESK_X, RETURN_Y, RETURN_Z + 0.2], [ERROR_DESK_X, 98, ERROR_PAD_Z], P),
    ]);

    return {
      index,
      cx,
      pad: slabOf(padPlan, 0, 1.6, P, 4, 0.3),
      padGroove: planOutline(insetPlan(padPlan, 2), 1.6, P, 4),
      backPillar: slabOf(backPlan, 1.6, bridgeZ - 1.6, P, 4, 0.4),
      frontPillar: slabOf(frontPlan, 1.6, bridgeZ - 1.6, P, 4, 0.4),
      bridge: slabOf(bridgePlan, bridgeZ, bridgeH, P, 4, 0.7),
      bridgeGroove: planOutline(inset, bridgeTop, P, 4),
      bridgeSeam: sideSeam(bridgePlan, bridgeZ + bridgeH * 0.45, P, 4),
      bridgeVents,
      lamp: slabOf(lampPlan, bridgeTop, 2.4, P, 3, 0.4),
      screws: screwPts.map(([x, y]) => iso([x, y, bridgeTop], P)),
      bypassLine: segment([cx - 19, CONVEYOR_Y, CONVEYOR_Z + 0.3], [cx + 19, CONVEYOR_Y, CONVEYOR_Z + 0.3], P),
      dropRail,
      errorSpur,
      labelTransform: topMatrix([cx - 12, 34], bridgeTop + 0.1, P, "x"),
      sublabelTransform: topMatrix([cx - 12, 41.5], bridgeTop + 0.1, P, "x"),
      bayNumTransform: topMatrix([cx - 14, 62], 0.1, P, "x"),
      detailPos: iso([cx, 66, 0.2], P),
      outcomePos: iso([cx, 73, 0.2], P),
    };
  });

  // Shared Error Handler Desk on front side-rail
  const errPadPlan: Plan = { x: 171, y: 96, w: 76, d: 28, r: 3.5 };
  const errBodyPlan: Plan = { x: 174, y: 98, w: 70, d: 24, r: 2.6 };
  const errCapPlan: Plan = { x: 173.4, y: 97.4, w: 71.2, d: 25.2, r: 2.8 };
  const errTop = ERROR_PAD_Z - 0.4;
  const errLampPlan: Plan = { x: 235, y: 114, w: 5.5, d: 5.5, r: 1.4 };
  const errCatchPlan: Plan = { x: 196, y: 103, w: 26, d: 14, r: 2 };

  const errorDesk: ErrorDeskGeometry = {
    pad: slabOf(errPadPlan, 0, 1.4, P, 4, 0.3),
    body: slabOf(errBodyPlan, 1.4, 6.6, P, 4, 0.6),
    cap: slabOf(errCapPlan, 8.0, 2.0, P, 4, 0.5),
    groove: planOutline(insetPlan(errBodyPlan, 2.5), errTop, P, 4),
    seam: sideSeam(errBodyPlan, 4.8, P, 4),
    catchPad: joinPaths([
      planOutline(errCatchPlan, errTop, P, 4),
      ring(ERROR_DESK_X, ERROR_DESK_Y, 4.2, errTop, P, 20),
    ]),
    lamp: slabOf(errLampPlan, errTop, 2.2, P, 3, 0.4),
    screws: [
      iso([177, 101, errTop], P),
      iso([241, 101, errTop], P),
      iso([177, 119, errTop], P),
    ],
    inRamp: joinPaths([
      segment([ERROR_DESK_X - 4, RETURN_Y, RETURN_Z], [ERROR_DESK_X - 4, 98, errTop], P),
      segment([ERROR_DESK_X + 4, RETURN_Y, RETURN_Z], [ERROR_DESK_X + 4, 98, errTop], P),
    ]),
    outRamp: joinPaths([
      segment([174, 106, errTop], [160, RETURN_Y, RETURN_Z], P),
      segment([174, 113, errTop], [154, RETURN_Y, RETURN_Z], P),
    ]),
    titleTransform: topMatrix([178, 105], errTop + 0.1, P, "x"),
    statusTransform: topMatrix([178, 116.5], errTop + 0.1, P, "x"),
  };

  const errorChuteToDesk = BAY_X.map((cx) =>
    joinPaths([
      segment([cx, 56, RETURN_Z], [cx, RETURN_Y, RETURN_Z], P),
      segment([cx, RETURN_Y, RETURN_Z], [ERROR_DESK_X, RETURN_Y, RETURN_Z], P),
      segment([ERROR_DESK_X, RETURN_Y, RETURN_Z], [ERROR_DESK_X, 102, errTop], P),
    ]),
  );

  const errorChuteFromDesk = joinPaths([
    segment([174, ERROR_DESK_Y, errTop], [158, RETURN_Y, RETURN_Z], P),
    segment([158, RETURN_Y, RETURN_Z], [CLIENT_X, RETURN_Y, RETURN_Z], P),
    segment([CLIENT_X, RETURN_Y, RETURN_Z], [CLIENT_X, 62, RETURN_Z], P),
  ]);

  // Server Log Telemetry Plate on front-left apron
  const logPlan: Plan = { x: 14, y: 98, w: 138, d: 24, r: 3 };
  const logScreenPlan = insetPlan(logPlan, 3);
  const logPlate: LogPlateGeometry = {
    plate: slabOf(logPlan, 0, 2.2, P, 4, 0.4),
    screen: joinPaths([
      planOutline(logScreenPlan, 2.2, P, 4),
      onTop(
        [
          [logScreenPlan.x + 3, logScreenPlan.y + 7.5],
          [logScreenPlan.x + logScreenPlan.w - 3, logScreenPlan.y + 7.5],
        ],
        2.2,
        P,
      ),
    ]),
    titleTransform: topMatrix([logScreenPlan.x + 3, logScreenPlan.y + 5.2], 2.3, P, "x"),
    textPos: iso([logScreenPlan.x + 4, logScreenPlan.y + 13.5, 2.3], P),
  };

  // Movable pucks built at origin [0, 0, 0] so moveGroupTo translates cleanly
  const requestPuck = buildPuck([0, 0, 0], P, { w: 13, d: 10, h: 7.5, r: 1.5 });
  const responsePuck = buildPuck([0, 0, 0], P, { w: 13, d: 10, h: 7.5, r: 1.5 });

  return {
    P,
    base,
    benchTitleTransform: topMatrix([14, 9.5], 0.1, P, "x"),
    client,
    clientPad: slabOf(clientPadPlan, 0, 2, P, 4, 0.4),
    clientTitleTransform: topMatrix([19, 36], 25.1, P, "x"),
    clientSubTransform: topMatrix([19, 44], 25.1, P, "x"),
    clientNotePos: iso([36, 70, 0.2], P),
    clientLaunchRail,
    clientIntakeRail,
    conveyorBed,
    conveyorTrack,
    conveyorSegments,
    returnBed,
    returnTrack,
    returnSegments,
    errorChuteToDesk,
    errorChuteFromDesk,
    bays,
    errorDesk,
    logPlate,
    requestPuck,
    responsePuck,
    liftedOffset: translateAlong(P, [0, 0, 9.5]),
    rollers,
  };
}
