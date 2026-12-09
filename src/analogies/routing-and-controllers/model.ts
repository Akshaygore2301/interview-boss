// The hotel front desk router model: three ordered route entries, a fallback
// 404 slot, and a repeating stream of guest requests (three matching, one
// unmatched).

export type HttpMethod = "GET" | "POST";

export interface RouteEntry {
  readonly id: "rooms" | "repairs" | "menu";
  readonly method: HttpMethod;
  readonly path: string;
  readonly dept: string;
  readonly deskLabel: string;
  readonly lane: 0 | 1 | 2;
}

export const ROUTES: readonly RouteEntry[] = [
  {
    id: "rooms",
    method: "GET",
    path: "/rooms",
    dept: "Desk",
    deskLabel: "DESK",
    lane: 0,
  },
  {
    id: "repairs",
    method: "POST",
    path: "/repairs",
    dept: "Maint.",
    deskLabel: "MAINT.",
    lane: 1,
  },
  {
    id: "menu",
    method: "GET",
    path: "/menu",
    dept: "Dining",
    deskLabel: "DINING",
    lane: 2,
  },
];

export const FALLBACK_ROW = ROUTES.length; // index 3 on the directory board

export interface GuestRequest {
  readonly method: HttpMethod;
  readonly path: string;
}

export const REQUESTS: readonly GuestRequest[] = [
  { method: "GET", path: "/rooms" },
  { method: "POST", path: "/repairs" },
  { method: "GET", path: "/menu" },
  { method: "GET", path: "/car-wash" },
];

/** First-match top-to-bottom lookup, returning 0..2 or -1 when unmatched. */
export function matchRoute(request: GuestRequest): number {
  return ROUTES.findIndex(
    (route) => route.method === request.method && route.path === request.path,
  );
}

/** Board row index where the scanner stops: 0..2 for a route, 3 for 404. */
export function stopRowOf(request: GuestRequest): number {
  const match = matchRoute(request);
  return match >= 0 ? match : FALLBACK_ROW;
}

// One guest request's trip, in seconds from arrival at the reception chute.
export const T = {
  arrive: 1.0, // capsule slides down the intake chute onto the carriage
  scan: 1.5, // scanner sweeps top-to-bottom and locks on first match (or 404)
  shift: 0.85, // shuttle carriage slides to the matching lane (or 404 bin)
  dispatch: 1.1, // capsule travels down the lane to the clerk desk (or 404 bin)
  handle: 0.8, // clerk desk delegates to the shared service ledger
  reset: 0.65, // shuttle and scanner return to home
  gap: 0.45,
} as const;

export const ARRIVE_DONE = T.arrive;
export const SCAN_DONE = ARRIVE_DONE + T.scan;
export const SHIFT_DONE = SCAN_DONE + T.shift;
export const DISPATCH_DONE = SHIFT_DONE + T.dispatch;
export const HANDLE_DONE = DISPATCH_DONE + T.handle;
export const RESET_DONE = HANDLE_DONE + T.reset;
export const CYCLE = RESET_DONE + T.gap;

/** Fraction of T.scan spent sweeping to stopRow before locking on it. */
export function scanSweepDuration(stopRow: number): number {
  return Math.min(T.scan - 0.35, 0.35 + stopRow * 0.28);
}

export function readoutOf(index: number, t: number): string {
  const request = REQUESTS[index % REQUESTS.length];
  const number = `#${(index % REQUESTS.length) + 1}`;
  const reqText = `${request.method} ${request.path}`;
  if (t < ARRIVE_DONE) return `${number} · ${reqText} → reception`;
  const match = matchRoute(request);
  const stopRow = match >= 0 ? match : FALLBACK_ROW;
  const lockAt = ARRIVE_DONE + scanSweepDuration(stopRow);
  if (t < lockAt) return `${number} · ${reqText} → scanning routes`;
  if (match < 0) return `${number} · ${reqText} → no match (404)`;
  const dept = ROUTES[match].dept;
  if (t < DISPATCH_DONE) return `${number} · ${reqText} → ${dept}`;
  return `${number} · ${reqText} → ${dept} (Service + DB)`;
}
