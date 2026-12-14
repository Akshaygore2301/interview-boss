import {
  axisVector,
  corners,
  fitProjection,
  pathOf,
  pointsAt,
  planOutline,
  screenRise,
  sideMatrix,
  slabOf,
  type Point3,
  type Projection,
} from "@/components/analogy/iso/iso-kit";

export const width = 600;
export const height = 330;

const VIEW = { pad: 20, azimuth: 64, elevation: 24 };

/** The cabinet's front face, where the drawers sit. */
const FACE = 86;
/** How far an open drawer slides out of the cabinet. */
const TRAVEL = 35;

type CabinetSpec = {
  columns: number;
  rows: number;
  /** Width of one drawer bay. */
  pitch: number;
  /** Height of one drawer front. */
  drawer: number;
  /** Height of the band above the drawers that holds the table's name. */
  band: number;
  /** Label plate on each drawer front: width, height and height above the drawer's foot. */
  plate: { w: number; h: number; z: number };
};

const USERS: CabinetSpec = {
  columns: 3,
  rows: 2,
  pitch: 88,
  drawer: 51,
  band: 20,
  plate: { w: 64, h: 22, z: 23 },
};

const ACCOUNTS: CabinetSpec = {
  columns: 2,
  rows: 1,
  pitch: 124,
  drawer: 66,
  band: 20,
  plate: { w: 92, h: 44, z: 18 },
};

function measure({ columns, rows, pitch, drawer, band }: CabinetSpec) {
  const w = pitch * columns + 12;
  const rowPitch = drawer + 3;
  const top = 15 + rows * rowPitch - 3 + band;
  const base = { x: -5, y: -5, w: w + 10, d: 96, r: 4 };
  return { w, rowPitch, top, base };
}

/** The points a cabinet can reach, open drawers included, so the view fits them. */
function cabinetExtent(spec: CabinetSpec): Point3[] {
  const { w, top, base } = measure(spec);
  const extent: Point3[] = corners(base).flatMap(([x, y]): Point3[] => [
    [x, y, 0],
    [x, y, top + 6],
  ]);
  const reach = FACE + TRAVEL + 18;
  extent.push([6, reach, 15], [w, reach, 15]);
  return extent;
}

/**
 * Stage text is 12 or 13 units tall (docs/lesson-authoring.md). Text on a
 * cabinet face is drawn in world units, so convert through the view.
 */
const textSize = (units: number, p: Projection) =>
  Math.round((units / screenRise(1, p)) * 100) / 100;

/** Baselines for lines of text centred on `middle`, top line first. */
function lineBaselines(middle: number, sizes: number[]) {
  const gap = sizes.map((s) => s * 1.3);
  const block = gap.slice(1).reduce((sum, g) => sum + g, 0);
  let z = middle + block / 2 - sizes[0] * 0.32;
  return sizes.map((s, i) => {
    if (i > 0) z -= gap[i];
    return z;
  });
}

function buildCabinet(spec: CabinetSpec, p: Projection, lines: number[]) {
  const { columns, rows, pitch, drawer, plate } = spec;
  const { w, rowPitch, top, base } = measure(spec);
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    h: number,
    r = 1,
  ) => slabOf({ x, y, w, d, r }, z, h, p, 4, 0.45);
  const drawersTop = 15 + rows * rowPitch - 3;
  const reach = FACE + TRAVEL + 24;

  const drawers = Array.from({ length: columns * rows }, (_, i) => {
    const x = 7 + (i % columns) * pitch;
    const z = 15 + (rows - 1 - Math.floor(i / columns)) * rowPitch;
    const span = pitch - 2;
    const mid = x + span / 2;
    // Only the part of the drawer outside the cabinet face shows.
    const aperture = pathOf(
      pointsAt(
        [
          [x, FACE, z + drawer + 1],
          [x + span, FACE, z + drawer + 1],
          [x + span, FACE, z - 1],
          [x + span, reach, z - 1],
          [x, reach, z - 1],
          [x, reach, z + drawer + 1],
        ],
        p,
      ),
      true,
    );
    return {
      index: i,
      aperture,
      tray: box(x + 2, FACE - TRAVEL, z + 2, span - 4, TRAVEL, drawer - 20),
      // One record per drawer: a single folder standing in the tray.
      record: box(x + 10, FACE - 30, z + drawer - 18, span - 20, 7, 16),
      tab: box(x + 14, FACE - 28, z + drawer - 2, 22, 3, 4),
      front: box(x, FACE, z, span, 5, drawer, 2),
      frame: box(mid - plate.w / 2, FACE + 5, z + plate.z, plate.w, 2, plate.h),
      insert: box(
        mid - plate.w / 2 + 3,
        FACE + 7,
        z + plate.z + 2,
        plate.w - 6,
        1,
        plate.h - 4,
      ),
      lines: lineBaselines(z + plate.z + plate.h / 2, lines).map((at) =>
        sideMatrix([mid, FACE + 8], at, p, "left"),
      ),
      mounts: [mid - 18, mid + 14].map((u) => box(u, FACE + 5, z + 7, 4, 7, 6)),
      handle: box(mid - 20, FACE + 12, z + 7, 40, 5, 6, 2),
      rivets: pointsAt(
        [x + 5, x + span - 5].flatMap((u) =>
          [z + 5, z + drawer - 5].map((v) => [u, FACE + 5, v] as Point3),
        ),
        p,
      ),
    };
  });

  const bandMiddle = drawersTop + (top - drawersTop) / 2;
  return {
    feet: corners(base, 12).map(([x, y]) => box(x - 6, y - 6, 0, 12, 12, 6, 3)),
    plinth: slabOf(base, 6, 6, p, 5, 1),
    body: box(0, 0, 12, w, FACE, top - 12, 3),
    lid: slabOf(base, top, 5, p, 5, 1),
    rim: planOutline({ x: 0, y: 0, w, d: FACE, r: 2 }, top + 5, p),
    bandMiddle,
    title: (size: number) =>
      sideMatrix([12, FACE], bandMiddle - size * 0.34, p, "left"),
    // The upper drawers slide in front of the lower ones.
    drawers: drawers.sort(
      (a, b) => Math.floor(b.index / columns) - Math.floor(a.index / columns),
    ),
    travel: axisVector(p, [0, TRAVEL, 0]),
    w,
    box,
  };
}

/* The lookup scene: the users table and, beside it, the name index. */

/** The card box that holds the name index, left of the users table. */
const INDEX = { x: -142, y: 40, w: 96, d: 46, wall: 40, plinth: 5, cards: 6 };
/** How far the looked-up card rises out of the index box. */
const LIFT = 22;

function indexExtent(): Point3[] {
  const { x, y, w, d, wall, plinth } = INDEX;
  return [
    [x - 3, y - 3, 0],
    [x + w + 3, y + d + 3, 0],
    [x - 3, y + d + 3, 0],
    [x - 3, y - 3, plinth + wall + 10 + LIFT],
  ];
}

const lookupView = fitProjection(
  [...cabinetExtent(USERS), ...indexExtent()],
  width,
  height,
  VIEW,
);
const lookupText = {
  label: textSize(12, lookupView),
  title: textSize(13, lookupView),
};

function buildIndexBox(p: Projection, label: number) {
  const { x, y, w, d, wall, plinth } = INDEX;
  const slab = (
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    h: number,
    r = 1,
  ) => slabOf({ x, y, w, d, r }, z, h, p, 4, 0.45);
  const floor = plinth + 2;
  const top = plinth + wall;
  const inner = { x: x + 3, w: w - 6 };
  const card = { x: inner.x + 4, w: inner.w - 8, t: 2 };
  // One card per user, sorted by name from front to back, so Maya's card
  // stands at the back.
  const cardY = (i: number) => y + d - 9 - i * 6;
  const mid = card.x + card.w / 2;
  const mayaY = cardY(INDEX.cards - 1);
  return {
    plinth: slab(x - 3, y - 3, 0, w + 6, d + 6, plinth, 3),
    back: slab(x, y, plinth, w, 3, wall),
    left: slab(x, y, plinth, 3, d, wall),
    floor: slab(inner.x, y + 3, plinth, inner.w, d - 6, 2),
    // Back to front, so the front cards cover the ones behind.
    cards: Array.from({ length: INDEX.cards - 1 }, (_, i) =>
      slab(card.x, cardY(i), floor, card.w, card.t, top + 8 - floor),
    ).reverse(),
    maya: slab(card.x, mayaY, floor, card.w, card.t, top + 10 - floor),
    mayaText: sideMatrix([mid, mayaY + card.t], top - 4, p, "left"),
    right: slab(x + w - 3, y, plinth, 3, d, wall),
    front: slab(x, y + d - 3, plinth, w, 3, wall),
    frame: slab(x + 6, y + d, plinth + 9, w - 12, 2, 18),
    insert: slab(x + 9, y + d + 2, plinth + 11, w - 18, 1, 14),
    label: sideMatrix(
      [x + w / 2, y + d + 3],
      plinth + 18 - label * 0.34,
      p,
      "left",
    ),
    screws: pointsAt(
      [x + 3, x + w - 3].flatMap((u) =>
        [plinth + 4, top - 4].map((v) => [u, y + d, v] as Point3),
      ),
      p,
    ),
    lift: axisVector(p, [0, 0, LIFT]),
    // Where the index would stand, drawn as a dashed outline when there is none.
    ghost: slab(x - 3, y - 3, 0, w + 6, d + 6, top, 3).outline,
    ghostLabel: sideMatrix(
      [x + w / 2, y + d + 3],
      plinth + wall / 2 - label * 0.34,
      p,
      "left",
    ),
  };
}

export const lookup = {
  text: lookupText,
  table: buildCabinet(USERS, lookupView, [lookupText.label]),
  index: buildIndexBox(lookupView, lookupText.label),
};

/* The transfer scene: two account rows, Ada and Ben. */

const transferView = fitProjection(
  cabinetExtent(ACCOUNTS),
  width,
  height,
  VIEW,
);
const transferText = {
  label: textSize(12, transferView),
  title: textSize(13, transferView),
};

function buildAccounts(p: Projection) {
  const cabinet = buildCabinet(ACCOUNTS, p, [
    transferText.title,
    transferText.label,
    transferText.label,
  ]);
  const { w, bandMiddle, box } = cabinet;
  // The database's status lamp, at the right end of the name band.
  const lampX = w - 104;
  return {
    ...cabinet,
    lamp: box(lampX, FACE, bandMiddle - 4, 10, 4, 8, 2),
    status: sideMatrix(
      [lampX + 16, FACE],
      bandMiddle - transferText.label * 0.34,
      p,
      "left",
    ),
  };
}

export const transfer = {
  text: transferText,
  table: buildAccounts(transferView),
};
