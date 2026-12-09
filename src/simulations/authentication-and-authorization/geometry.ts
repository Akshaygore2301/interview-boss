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
  sideMatrix,
  slabOf,
  topMatrix,
  type Flat,
  type Plan,
  type Point3,
} from "@/components/analogy/iso/iso-kit";
import {
  buildBenchBase,
  buildChassis,
  buildConduitTrack,
  buildPuck,
} from "@/components/analogy/iso/parts";

export const WIDTH = 900;
export const HEIGHT = 410;
const AZIMUTH = 52;

export const BASE: Plan = { x: -246, y: -116, w: 492, d: 232, r: 10 };
const BASE_H = 10;
const FOOT_H = 5;

const SERVER_DECK: Plan = { x: -72, y: -98, w: 304, d: 196, r: 6 };
const DECK_Z = 3;

// Station plans on the bench
const BROWSER: Plan = { x: -230, y: -88, w: 112, d: 176, r: 5 };
const LOGIN: Plan = { x: -56, y: -86, w: 72, d: 44, r: 4 };
const STORE: Plan = { x: -56, y: -22, w: 72, d: 44, r: 4 };
const AUTHN: Plan = { x: -56, y: 42, w: 72, d: 44, r: 4 };
const AUTHZ: Plan = { x: 46, y: 42, w: 72, d: 44, r: 4 };
const BOOKS: Plan = { x: 148, y: 42, w: 70, d: 44, r: 4 };

const RAIL_Z = DECK_Z + 5;
const PUCK_Z = RAIL_Z + 1;

// World 3D anchor points for packets
export type StationId =
  | "browserTop"
  | "browserBot"
  | "besideBrowser"
  | "login"
  | "store"
  | "authn"
  | "authz"
  | "books";

export const STATIONS: Record<StationId, Point3> = {
  browserTop: [-132, -64, PUCK_Z],
  browserBot: [-132, 64, PUCK_Z],
  besideBrowser: [-100, 64, PUCK_Z],
  login: [-20, -64, PUCK_Z],
  store: [-20, 0, PUCK_Z],
  authn: [-20, 64, PUCK_Z],
  authz: [82, 64, PUCK_Z],
  books: [183, 64, PUCK_Z],
};

export const P = fitProjection(
  [
    ...boxCorners(BASE, -BASE_H - FOOT_H, 0),
    ...boxCorners(BROWSER, 0, 32),
    ...boxCorners(LOGIN, DECK_Z, 34),
    ...boxCorners(BOOKS, DECK_Z, 34),
  ],
  WIDTH,
  HEIGHT,
  { pad: 24, azimuth: AZIMUTH, elevation: 30 },
);

export const BASE_ART = buildBenchBase(BASE, P, {
  baseH: BASE_H,
  footH: FOOT_H,
  labelX: -230,
  labelY: 96,
  labelW: 72,
  labelD: 12,
});

export const DECK_ART = {
  slab: slabOf(SERVER_DECK, 0, DECK_Z, P, 6, 0.8),
  groove: planOutline(insetPlan(SERVER_DECK, 4), DECK_Z, P, 6),
  titleMatrix: topMatrix([SERVER_DECK.x + SERVER_DECK.w - 10, SERVER_DECK.y + 10], DECK_Z, P, "x"),
};

// Sam's browser terminal on the left
const BROWSER_H = 18;
const BROWSER_SCREEN: Plan = {
  x: BROWSER.x + 8,
  y: BROWSER.y + 10,
  w: BROWSER.w - 16,
  d: BROWSER.d - 20,
  r: 3,
};

export const BROWSER_ART = {
  body: slabOf(BROWSER, 0, BROWSER_H, P, 5, 1),
  bezel: slabOf(BROWSER_SCREEN, BROWSER_H, 2.2, P, 4, 0.4),
  groove: planOutline(insetPlan(BROWSER_SCREEN, 3), BROWSER_H + 2.2, P, 4),
  divider1: lineOnTop(
    [BROWSER_SCREEN.x + 5, BROWSER_SCREEN.y + 30],
    [BROWSER_SCREEN.x + BROWSER_SCREEN.w - 5, BROWSER_SCREEN.y + 30],
    BROWSER_H + 2.2,
    P,
  ),
  divider2: lineOnTop(
    [BROWSER_SCREEN.x + 5, BROWSER_SCREEN.y + 114],
    [BROWSER_SCREEN.x + BROWSER_SCREEN.w - 5, BROWSER_SCREEN.y + 114],
    BROWSER_H + 2.2,
    P,
  ),
  screws: [
    iso([BROWSER.x + 4, BROWSER.y + 4, BROWSER_H], P),
    iso([BROWSER.x + BROWSER.w - 4, BROWSER.y + 4, BROWSER_H], P),
    iso([BROWSER.x + 4, BROWSER.y + BROWSER.d - 4, BROWSER_H], P),
    iso([BROWSER.x + BROWSER.w - 4, BROWSER.y + BROWSER.d - 4, BROWSER_H], P),
  ] as Flat[],
  titleAt: topMatrix([BROWSER_SCREEN.x + 6, BROWSER_SCREEN.y + 12], BROWSER_H + 2.3, P, "x"),
  clockAt: topMatrix([BROWSER_SCREEN.x + 6, BROWSER_SCREEN.y + 24], BROWSER_H + 2.3, P, "x"),
  savedHeaderAt: topMatrix([BROWSER_SCREEN.x + 6, BROWSER_SCREEN.y + 42], BROWSER_H + 2.3, P, "x"),
  savedLinesAt: [0, 1, 2, 3, 4].map((i) =>
    topMatrix([BROWSER_SCREEN.x + 6, BROWSER_SCREEN.y + 55 + i * 11], BROWSER_H + 2.3, P, "x"),
  ),
  screenHeaderAt: topMatrix([BROWSER_SCREEN.x + 6, BROWSER_SCREEN.y + 126], BROWSER_H + 2.3, P, "x"),
  screenValAt: topMatrix([BROWSER_SCREEN.x + 6, BROWSER_SCREEN.y + 140], BROWSER_H + 2.3, P, "x"),
};

// Server stations
export const LOGIN_ART = {
  ...buildChassis(LOGIN, DECK_Z, 22, P, { ventCount: 3 }),
  labelAt: topMatrix([LOGIN.x + 8, LOGIN.y + 14], DECK_Z + 22.1, P, "x"),
  subAt: topMatrix([LOGIN.x + 8, LOGIN.y + 25], DECK_Z + 22.1, P, "x"),
  noteAt: topMatrix([LOGIN.x + LOGIN.w + 8, LOGIN.y + 20], DECK_Z + 0.5, P, "x"),
};

export const STORE_ART = {
  ...buildChassis(STORE, DECK_Z, 26, P, { ventCount: 4 }),
  dial: cylinder(STORE.x + STORE.w - 16, STORE.y + 14, 7, DECK_Z + 26, 3.2, P, 20, 0.4),
  labelAt: topMatrix([STORE.x + 8, STORE.y + 14], DECK_Z + 26.1, P, "x"),
  subAt: topMatrix([STORE.x + 8, STORE.y + 25], DECK_Z + 26.1, P, "x"),
  noteTopAt: topMatrix([STORE.x + STORE.w + 8, STORE.y + 12], DECK_Z + 0.5, P, "x"),
  noteBotAt: topMatrix([STORE.x + STORE.w + 8, STORE.y + 26], DECK_Z + 0.5, P, "x"),
};

// Gate arches for AuthN and AuthZ (split back/front so pucks pass through!)
function buildGate(plan: Plan) {
  const chassis = buildChassis(plan, DECK_Z, 18, P, { ventCount: 3 });
  const postBack = slabOf({ x: plan.x + 28, y: plan.y + 2, w: 12, d: 6, r: 1 }, DECK_Z + 18, 16, P, 3, 0.4);
  const postFront = slabOf({ x: plan.x + 28, y: plan.y + plan.d - 8, w: 12, d: 6, r: 1 }, DECK_Z + 18, 16, P, 3, 0.4);
  const beam = slabOf({ x: plan.x + 26, y: plan.y + 2, w: 16, d: plan.d - 4, r: 1.5 }, DECK_Z + 32, 5, P, 3, 0.4);
  return {
    ...chassis,
    postBack,
    postFront,
    beam,
    labelAt: topMatrix([plan.x + 6, plan.y + 14], DECK_Z + 18.1, P, "x"),
    subAt: topMatrix([plan.x + 6, plan.y + 25], DECK_Z + 18.1, P, "x"),
    noteAt: sideMatrix([plan.x + 6, plan.y + plan.d], DECK_Z + 7, P, "left"),
  };
}

export const AUTHN_ART = buildGate(AUTHN);
export const AUTHZ_ART = buildGate(AUTHZ);

export const BOOKS_ART = {
  ...buildChassis(BOOKS, DECK_Z, 24, P, { ventCount: 4 }),
  drawers: joinPaths(
    [0, 1, 2].map((i) =>
      segment(
        [BOOKS.x + 8, BOOKS.y + BOOKS.d, DECK_Z + 5 + i * 6],
        [BOOKS.x + BOOKS.w - 8, BOOKS.y + BOOKS.d, DECK_Z + 5 + i * 6],
        P,
      ),
    ),
  ),
  labelAt: topMatrix([BOOKS.x + 8, BOOKS.y + 14], DECK_Z + 24.1, P, "x"),
  subAt: topMatrix([BOOKS.x + 8, BOOKS.y + 25], DECK_Z + 24.1, P, "x"),
  noteAt: sideMatrix([BOOKS.x + 6, BOOKS.y + BOOKS.d], DECK_Z + 7, P, "left"),
};

// Conduit rail tracks between stations
export type LinkId =
  | "browser-login"
  | "login-store"
  | "store-authn"
  | "browser-authn"
  | "authn-authz"
  | "authz-books";

export const TRACKS: Record<LinkId, ReturnType<typeof buildConduitTrack>> = {
  "browser-login": buildConduitTrack([-118, -64], [-56, -64], RAIL_Z, 10, P, 14),
  "login-store": buildConduitTrack([-20, -42], [-20, -22], RAIL_Z, 10, P, 10),
  "store-authn": buildConduitTrack([-20, 22], [-20, 42], RAIL_Z, 10, P, 10),
  "browser-authn": buildConduitTrack([-118, 64], [-56, 64], RAIL_Z, 10, P, 14),
  "authn-authz": buildConduitTrack([16, 64], [46, 64], RAIL_Z, 10, P, 10),
  "authz-books": buildConduitTrack([118, 64], [148, 64], RAIL_Z, 10, P, 10),
};

// Shared puck origin & geometry (moved via translateAlong)
export const PUCK_ORIGIN: Point3 = [0, 0, PUCK_Z];
export const PUCK_ART = buildPuck(PUCK_ORIGIN, P, { w: 18, d: 14, h: 9, r: 2 });
export const PUCK_TEXT_AT = topMatrix([0, 2], PUCK_Z + 9.2, P, "x");
