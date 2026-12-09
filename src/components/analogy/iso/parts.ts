import {
  cylinder,
  insetPlan,
  iso,
  joinPaths,
  lineOnTop,
  onTop,
  planOutline,
  radialTicks,
  ring,
  segment,
  sideSeam,
  slabOf,
  type Flat,
  type Plan,
  type Point3,
  type Projection,
  type SolidPaths,
} from "./iso-kit";

export interface BenchBaseArt {
  halo: string;
  feet: SolidPaths[][];
  slab: SolidPaths;
  groove: string;
  screws: Flat[];
  screwRings: string;
  label: SolidPaths;
  labelLine: string;
  labelRule: string;
  labelScrews: Flat[];
}

/**
 * Standard heavy instrument plinth: soft floor halo, 4 stepped rubber feet,
 * beveled slab, inset deck groove, corner screws with rings, and an engraved
 * front nameplate with three rule lines.
 */
export function buildBenchBase(
  base: Plan,
  P: Projection,
  {
    baseH = 9,
    footH = 5,
    labelX = base.x + 18,
    labelY = base.y + base.d - 24,
    labelW = 60,
    labelD = 12,
  }: {
    baseH?: number;
    footH?: number;
    labelX?: number;
    labelY?: number;
    labelW?: number;
    labelD?: number;
  } = {},
): BenchBaseArt {
  const feetPts = [
    [base.x + 20, base.y + 18],
    [base.x + base.w - 20, base.y + 18],
    [base.x + 20, base.y + base.d - 18],
    [base.x + base.w - 20, base.y + base.d - 18],
  ] as const;

  const screwPts = [
    [base.x + 9, base.y + 9],
    [base.x + base.w - 9, base.y + 9],
    [base.x + 9, base.y + base.d - 9],
    [base.x + base.w - 9, base.y + base.d - 9],
  ] as const;

  const labelPlan: Plan = { x: labelX, y: labelY, w: labelW, d: labelD, r: 2 };

  return {
    halo: slabOf(base, -baseH - footH, baseH, P, 8).fill,
    feet: feetPts.map(([x, y]) => [
      cylinder(x, y, 8, -baseH - footH, 1.6, P, 20),
      cylinder(x, y, 6, -baseH - footH + 1.6, footH - 1.6, P, 20),
    ]),
    slab: slabOf(base, -baseH, baseH, P, 8, 1.6),
    groove: planOutline(insetPlan(base, 5), 0, P),
    screws: screwPts.map(([x, y]) => iso([x, y, 0], P)),
    screwRings: joinPaths(screwPts.map(([x, y]) => ring(x, y, 2.3, 0, P, 16))),
    label: slabOf(labelPlan, 0, 0.8, P, 4),
    labelLine: planOutline(insetPlan(labelPlan, 1.6), 0.8, P),
    labelRule: joinPaths(
      [0, 1, 2].map((row) =>
        onTop(
          [
            [labelPlan.x + 8, labelPlan.y + 3.2 + row * 2.5],
            [
              labelPlan.x + (row === 1 ? labelW * 0.58 : labelW * 0.78),
              labelPlan.y + 3.2 + row * 2.5,
            ],
          ],
          0.8,
          P,
        ),
      ),
    ),
    labelScrews: [
      iso([labelPlan.x + 3.8, labelPlan.y + labelPlan.d / 2, 0.8], P),
      iso([labelPlan.x + labelPlan.w - 3.8, labelPlan.y + labelPlan.d / 2, 0.8], P),
    ],
  };
}

export interface ChassisArt {
  body: SolidPaths;
  cap: SolidPaths;
  groove: string;
  seam: string;
  vents: string;
  screws: Flat[];
  lamp: SolidPaths;
}

/**
 * Compact isometric server / router / device enclosure with beveled body,
 * top lid, horizontal side seam, top vent slots, corner screws, and a raised
 * status lamp on top.
 */
export function buildChassis(
  plan: Plan,
  z: number,
  h: number,
  P: Projection,
  {
    ventCount = 4,
    lampSide = "front-right",
  }: {
    ventCount?: number;
    lampSide?: "front-right" | "front-left";
  } = {},
): ChassisArt {
  const capH = Math.min(3, Math.max(1.8, h * 0.14));
  const bodyH = h - capH;
  const topZ = z + h;
  const inset = insetPlan(plan, Math.min(3.5, Math.min(plan.w, plan.d) * 0.14));

  const vents = joinPaths(
    Array.from({ length: ventCount }, (_, i) => {
      const y = inset.y + 2 + i * ((inset.d - 4) / Math.max(1, ventCount - 1));
      return lineOnTop(
        [inset.x + 2, y],
        [inset.x + Math.max(4, inset.w * 0.55), y],
        topZ,
        P,
      );
    }),
  );

  const lampX =
    lampSide === "front-right" ? plan.x + plan.w - 9.5 : plan.x + 3.5;
  const lampPlan: Plan = {
    x: lampX,
    y: plan.y + plan.d - 9.5,
    w: 6,
    d: 6,
    r: 1.5,
  };

  const screwPts = [
    [plan.x + 3.5, plan.y + 3.5],
    [plan.x + plan.w - 3.5, plan.y + 3.5],
    [plan.x + 3.5, plan.y + plan.d - 3.5],
    [plan.x + plan.w - 3.5, plan.y + plan.d - 3.5],
  ] as const;

  return {
    body: slabOf(plan, z, bodyH, P, 4, 0.8),
    cap: slabOf(
      {
        x: plan.x - 0.6,
        y: plan.y - 0.6,
        w: plan.w + 1.2,
        d: plan.d + 1.2,
        r: plan.r + 0.4,
      },
      z + bodyH,
      capH,
      P,
      4,
      0.6,
    ),
    groove: planOutline(inset, topZ, P, 4),
    seam: sideSeam(plan, z + bodyH * 0.45, P, 4),
    vents,
    screws: screwPts.map(([x, y]) => iso([x, y, topZ], P)),
    lamp: slabOf(lampPlan, topZ, 2.4, P, 3, 0.4),
  };
}

export interface PuckArt {
  origin: Point3;
  halo: string;
  box: SolidPaths;
  stripe: string;
  label: string;
}

/**
 * Raised packet / request / token puck centered at `origin` so it can be
 * moved along 3D tracks with `translateAlong`.
 */
export function buildPuck(
  origin: Point3,
  P: Projection,
  {
    w = 14,
    d = 12,
    h = 9,
    r = 1.6,
  }: { w?: number; d?: number; h?: number; r?: number } = {},
): PuckArt {
  const [cx, cy, z] = origin;
  const plan: Plan = { x: cx - w / 2, y: cy - d / 2, w, d, r };
  const topZ = z + h;
  return {
    origin,
    halo: slabOf(plan, z - 0.6, 0.8, P, 4).fill,
    box: slabOf(plan, z, h, P, 4, 0.6),
    stripe: lineOnTop([plan.x + 1.4, cy], [plan.x + w - 1.4, cy], topZ, P),
    label: planOutline(insetPlan(plan, 2.5), topZ, P, 3),
  };
}

export interface DialGaugeArt {
  bezel: SolidPaths;
  face: SolidPaths;
  rim: string;
  minorTicks: string;
  majorTicks: string;
  hub: SolidPaths;
}

/**
 * Recessed round dial gauge on a horizontal surface (metrics, latency,
 * pressure, load).
 */
export function buildDialGauge(
  cx: number,
  cy: number,
  z: number,
  radius: number,
  P: Projection,
): DialGaugeArt {
  const ticks = radialTicks(
    cx,
    cy,
    radius - 1.6,
    16,
    4,
    z + 2.2,
    [2.2, 4],
    P,
    -Math.PI * 0.75,
    Math.PI * 1.5,
  );
  return {
    bezel: cylinder(cx, cy, radius + 1.5, z, 2.8, P, 28, 0.5),
    face: cylinder(cx, cy, radius - 0.8, z + 0.6, 1.6, P, 24),
    rim: ring(cx, cy, radius - 0.8, z + 2.2, P, 28),
    minorTicks: ticks.minor,
    majorTicks: ticks.major,
    hub: cylinder(cx, cy, 2.2, z + 2.2, 1.8, P, 16),
  };
}

/**
 * Draw a 3D rail track segment (two parallel rails + cross-ties) between
 * two points on the same Z plane.
 */
export function buildConduitTrack(
  from: [number, number],
  to: [number, number],
  z: number,
  width: number,
  P: Projection,
  tieStep = 14,
): { railA: string; railB: string; ties: string } {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const len = Math.hypot(dx, dy);
  if (len < 1e-3) return { railA: "", railB: "", ties: "" };
  const nx = (-dy / len) * (width / 2);
  const ny = (dx / len) * (width / 2);

  const a0: Point3 = [from[0] + nx, from[1] + ny, z];
  const a1: Point3 = [to[0] + nx, to[1] + ny, z];
  const b0: Point3 = [from[0] - nx, from[1] - ny, z];
  const b1: Point3 = [to[0] - nx, to[1] - ny, z];

  const count = Math.max(2, Math.floor(len / tieStep));
  const ties: string[] = [];
  for (let i = 1; i < count; i++) {
    const t = i / count;
    const mx = from[0] + dx * t;
    const my = from[1] + dy * t;
    ties.push(
      segment([mx + nx, my + ny, z], [mx - nx, my - ny, z], P),
    );
  }

  return {
    railA: segment(a0, a1, P),
    railB: segment(b0, b1, P),
    ties: joinPaths(ties),
  };
}
