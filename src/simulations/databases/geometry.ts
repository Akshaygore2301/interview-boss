import {
  axisVector,
  corners,
  fitProjection,
  pathOf,
  pointsAt,
  planOutline,
  sideMatrix,
  slabOf,
  topMatrix,
  type Point3,
} from "@/components/analogy/iso/iso-kit";

export const width = 600;
export const height = 330;

function cabinet(columns: number, rows: number) {
  const pitch = columns === 3 ? 88 : 115;
  const w = pitch * columns + 12;
  const top = rows * 54 + 22;
  const base = { x: -5, y: -5, w: w + 10, d: 96, r: 4 };
  const extent: Point3[] = corners(base).flatMap(([x, y]): Point3[] => [
    [x, y, 0],
    [x, y, top + 6],
  ]);
  extent.push([6, 130, 15], [w, 130, 15]);
  const p = fitProjection(extent, width, height, {
    pad: 20,
    azimuth: 64,
    elevation: 24,
  });
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    h: number,
    r = 1,
  ) => slabOf({ x, y, w, d, r }, z, h, p, 4, 0.45);
  const plate = { x: w / 2 - 58, y: 21, w: 116, d: 44, r: 3 };
  const drawers = Array.from({ length: columns * rows }, (_, i) => {
    const x = 7 + (i % columns) * pitch;
    const z = 15 + (rows - 1 - Math.floor(i / columns)) * 54;
    const span = pitch - 2;
    const mid = x + span / 2;
    // Only the portion of the tray beyond the cabinet face is visible.
    const aperture = pathOf(
      pointsAt(
        [
          [x, 86, z + 52],
          [x + span, 86, z + 52],
          [x + span, 86, z - 1],
          [x + span, 132, z - 1],
          [x, 132, z - 1],
          [x, 132, z + 52],
        ],
        p,
      ),
      true,
    );
    return {
      index: i,
      aperture,
      tray: box(x + 2, 51, z + 2, span - 4, 35, 31),
      cards: Array.from({ length: 7 }, (_, j) =>
        box(x + 6, 52 + j * 5, z + 33, span - 12, 3, 12 + (j % 2) * 2),
      ),
      front: box(x, 86, z, span, 5, 51, 2),
      frame: box(mid - 32, 91, z + 23, 64, 2, 22),
      insert: box(mid - 29, 93, z + 25, 58, 1, 18),
      label: sideMatrix([mid, 94], z + 30, p, "left"),
      mounts: [mid - 18, mid + 14].map((u) => box(u, 91, z + 9, 4, 7, 6)),
      handle: box(mid - 20, 98, z + 9, 40, 5, 6, 2),
      rivets: pointsAt(
        [x + 5, x + span - 5].flatMap((u) =>
          [z + 5, z + 46].map((v) => [u, 91, v] as Point3),
        ),
        p,
      ),
    };
  });
  return {
    feet: corners(base, 12).map(([x, y]) => box(x - 6, y - 6, 0, 12, 12, 6, 3)),
    plinth: slabOf(base, 6, 6, p, 5, 1),
    body: box(0, 0, 12, w, 86, top - 12, 3),
    lid: slabOf(base, top, 5, p, 5, 1),
    rim: planOutline({ x: 0, y: 0, w, d: 86, r: 2 }, top + 5, p),
    plate: slabOf(plate, top + 5, 1, p),
    screws: pointsAt(
      corners(plate, 4).map(([x, y]) => [x, y, top + 6]),
      p,
    ),
    engraving: topMatrix([w / 2, 49], top + 6, p),
    // The upper drawers slide in front of the lower ones.
    drawers: drawers.sort(
      (a, b) => Math.floor(b.index / columns) - Math.floor(a.index / columns),
    ),
    travel: axisVector(p, [0, 35, 0]),
  };
}

export const catalog = cabinet(3, 2);
export const accounts = cabinet(2, 1);
