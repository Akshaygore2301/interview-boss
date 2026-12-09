// Two hotel locks: a wired session lock that queries a front-desk ledger on
// every tap, and an offline sealed-card (JWT) lock that checks the hotel seal
// and the room/role tumbler locally.

export type TapBay = "session" | "jwt";
export type TapOutcome = "200" | "401" | "403";

export interface LedgerRow {
  id: string;
  guest: string;
  access: string;
}

export const LEDGER_ROWS: LedgerRow[] = [
  { id: "S-104", guest: "SAM", access: "RM 12" },
  { id: "S-209", guest: "LEE", access: "RM 08" },
  { id: "S-315", guest: "KIM", access: "STAFF" },
];

export interface TapScenario {
  id: string;
  bay: TapBay;
  door: "Room 12" | "Staff";
  outcome: TapOutcome;
  revoked?: boolean;
  tampered?: boolean;
  roleBlocked?: boolean;
  readoutInsert: string;
  readoutCheck: string;
  readoutResult: string;
}

export const SCENARIOS: TapScenario[] = [
  {
    id: "session-ok",
    bay: "session",
    door: "Room 12",
    outcome: "200",
    readoutInsert: "1/5 · Session card tapped at Room 12",
    readoutCheck: "1/5 · Wire pulse → desk ledger row active",
    readoutResult: "1/5 · 200 OK · deadbolt retracted",
  },
  {
    id: "session-revoked",
    bay: "session",
    door: "Room 12",
    outcome: "401",
    revoked: true,
    readoutInsert: "2/5 · Session card tapped after checkout",
    readoutCheck: "2/5 · Wire pulse → desk row crossed out",
    readoutResult: "2/5 · 401 Unauthorized · bolt stays locked",
  },
  {
    id: "jwt-ok",
    bay: "jwt",
    door: "Room 12",
    outcome: "200",
    readoutInsert: "3/5 · Sealed card tapped at Room 12",
    readoutCheck: "3/5 · Offline prism → seal valid, Room 12",
    readoutResult: "3/5 · 200 OK · opened without desk",
  },
  {
    id: "jwt-tampered",
    bay: "jwt",
    door: "Room 12",
    outcome: "401",
    tampered: true,
    readoutInsert: "4/5 · Tampered card (Penthouse) tapped",
    readoutCheck: "4/5 · Offline prism → seal mismatch",
    readoutResult: "4/5 · 401 Unauthorized · seal broken",
  },
  {
    id: "jwt-wrong-role",
    bay: "jwt",
    door: "Staff",
    outcome: "403",
    roleBlocked: true,
    readoutInsert: "5/5 · Room 12 card tapped at Staff lock",
    readoutCheck: "5/5 · Seal valid (AuthN) → Staff tumbler blocks",
    readoutResult: "5/5 · 403 Forbidden · wrong role",
  },
];

// Timing for one tap cycle, in seconds.
export const T = {
  insert: 0.85,
  check: 1.4,
  hold: 1.55,
  retract: 0.75,
  gap: 0.45,
};

export const CHECK_AT = T.insert;
export const RESULT_AT = CHECK_AT + T.check;
export const RETRACT_AT = RESULT_AT + T.hold;
export const GAP_AT = RETRACT_AT + T.retract;
export const CYCLE = GAP_AT + T.gap;

/** Reduced-motion freeze instant: card seated, check complete, bolt settled. */
export const CALM_AT = RESULT_AT + 0.55;

export function scenarioAt(index: number): TapScenario {
  return SCENARIOS[
    ((index % SCENARIOS.length) + SCENARIOS.length) % SCENARIOS.length
  ]!;
}

export function readoutOf(index: number, t: number): string {
  const s = scenarioAt(index);
  if (t < CHECK_AT) return s.readoutInsert;
  if (t < RESULT_AT) return s.readoutCheck;
  return s.readoutResult;
}
