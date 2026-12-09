// The middleware pipeline the security lane stands for: four sequential
// checkpoints (logger, rate limiter, body parser, auth), a boarding gate
// (controller), and one shared help desk (error handler).

export type TrayOutcome = "ok" | "unauth" | "rate-limit";

export interface TrayCase {
  id: string;
  label: string;
  outcome: TrayOutcome;
  status: 200 | 401 | 429;
  stopAt: "gate" | "passport" | "turnstile";
}

export const TRAYS: TrayCase[] = [
  {
    id: "valid",
    label: "Signed-in passenger",
    outcome: "ok",
    status: 200,
    stopAt: "gate",
  },
  {
    id: "stranger",
    label: "No token",
    outcome: "unauth",
    status: 401,
    stopAt: "passport",
  },
  {
    id: "burst",
    label: "101st req/min",
    outcome: "rate-limit",
    status: 429,
    stopAt: "turnstile",
  },
];

// Stage durations in seconds.
export const T = {
  toLog: 0.7,
  atLog: 0.5,
  toTurnstile: 0.7,
  atTurnstile: 0.55,
  toSizer: 0.7,
  atSizer: 0.5,
  toPassport: 0.7,
  atPassport: 0.75,
  toGate: 0.85,
  block: 0.65,
  spur: 0.75,
  chuteLong: 1.55,
  chuteShort: 0.95,
  hold: 1.15,
  gap: 0.45,
} as const;

export interface Timeline {
  logStart: number;
  logEnd: number;
  turnStart: number;
  turnEnd: number;
  sizerStart: number;
  sizerEnd: number;
  passStart: number;
  passEnd: number;
  divertStart: number;
  spurEnd: number;
  arrive: number;
  holdEnd: number;
  cycle: number;
  stillAt: number;
}

export function timelineOf(outcome: TrayOutcome): Timeline {
  const logStart = T.toLog;
  const logEnd = logStart + T.atLog;

  if (outcome === "rate-limit") {
    const turnStart = logEnd + T.toTurnstile * 0.75;
    const divertStart = turnStart + T.block;
    const spurEnd = divertStart + T.spur;
    const arrive = spurEnd + T.chuteLong;
    const holdEnd = arrive + T.hold;
    return {
      logStart,
      logEnd,
      turnStart,
      turnEnd: divertStart,
      sizerStart: -1,
      sizerEnd: -1,
      passStart: -1,
      passEnd: -1,
      divertStart,
      spurEnd,
      arrive,
      holdEnd,
      cycle: holdEnd + T.gap,
      stillAt: turnStart + T.block * 0.6,
    };
  }

  const turnStart = logEnd + T.toTurnstile;
  const turnEnd = turnStart + T.atTurnstile;
  const sizerStart = turnEnd + T.toSizer;
  const sizerEnd = sizerStart + T.atSizer;

  if (outcome === "unauth") {
    const passStart = sizerEnd + T.toPassport * 0.75;
    const divertStart = passStart + T.block;
    const spurEnd = divertStart + T.spur;
    const arrive = spurEnd + T.chuteShort;
    const holdEnd = arrive + T.hold;
    return {
      logStart,
      logEnd,
      turnStart,
      turnEnd,
      sizerStart,
      sizerEnd,
      passStart,
      passEnd: divertStart,
      divertStart,
      spurEnd,
      arrive,
      holdEnd,
      cycle: holdEnd + T.gap,
      stillAt: passStart + T.block * 0.6,
    };
  }

  const passStart = sizerEnd + T.toPassport;
  const passEnd = passStart + T.atPassport;
  const arrive = passEnd + T.toGate;
  const holdEnd = arrive + T.hold;
  return {
    logStart,
    logEnd,
    turnStart,
    turnEnd,
    sizerStart,
    sizerEnd,
    passStart,
    passEnd,
    divertStart: -1,
    spurEnd: -1,
    arrive,
    holdEnd,
    cycle: holdEnd + T.gap,
    stillAt: passStart + T.atPassport * 0.55,
  };
}

export function trayAt(index: number): TrayCase {
  return TRAYS[((index % TRAYS.length) + TRAYS.length) % TRAYS.length];
}

export function readoutOf(index: number, t: number): string {
  const tray = trayAt(index);
  const num = `#${(((index % TRAYS.length) + TRAYS.length) % TRAYS.length) + 1}`;
  const tl = timelineOf(tray.outcome);

  if (t < tl.logStart) return `${num} · ${tray.label} enters lane`;
  if (t < tl.logEnd) return `${num} · camera logs request → next()`;

  if (tray.outcome === "rate-limit") {
    if (t < tl.turnStart) return `${num} · moving to turnstile`;
    if (t < tl.divertStart) return `${num} · burst blocked at turnstile (429)`;
    if (t < tl.arrive) return `${num} · diverted to help desk (429)`;
    return `${num} · help desk → 429 Too Many Requests`;
  }

  if (t < tl.turnStart) return `${num} · moving to turnstile`;
  if (t < tl.turnEnd) return `${num} · turnstile open → next()`;
  if (t < tl.sizerStart) return `${num} · moving to bag sizer`;
  if (t < tl.sizerEnd) return `${num} · bag fits limit → next()`;
  if (t < tl.passStart) return `${num} · moving to passport booth`;

  if (tray.outcome === "unauth") {
    if (t < tl.divertStart) return `${num} · no token at passport booth (401)`;
    if (t < tl.arrive) return `${num} · diverted to help desk (401)`;
    return `${num} · help desk → 401 Unauthorized`;
  }

  if (t < tl.passEnd) return `${num} · pass stamped (req.user) → next()`;
  if (t < tl.arrive) return `${num} · heading to boarding gate`;
  return `${num} · boarding gate → 200 OK`;
}
