import type { Point } from "@/components/simulation/primitives";
import type { Step, Tone } from "@/components/simulation/useSimulation";

// ---------------------------------------------------------------------------
// The map
//
// Sam's app sits on the left, outside the server. Inside the server, four
// middleware and the controller stand in a row. A request travels right along
// the top rail and stops above whichever function has it; a response comes
// back left along the bottom rail. Short rungs join every node to both rails.

export const TOP = 96;
export const ROW = 156;
export const BOTTOM = 216;
/** Half of SimNode's default height. */
export const NODE_HALF = 26;
/** What a node found, then what it did, written under the bottom rail. */
export const DETAIL_Y = 250;
export const OUTCOME_Y = 268;

export const CLIENT_X = 80;
/** x of each place on the rails: 0 is the client, 1-5 are inside the server. */
export const POSITION_X = [CLIENT_X, 238, 394, 550, 706, 862] as const;
export const POSITIONS = [1, 2, 3, 4, 5] as const;

/** The server's outline. Packets waiting below a node stay inside it. */
export const SERVER_BOX = { x: 160, y: 40, width: 784, height: 290 } as const;
const SERVER_RIGHT = SERVER_BOX.x + SERVER_BOX.width;

// ---------------------------------------------------------------------------
// The pieces

export type MiddlewareId = "logger" | "limiter" | "parser" | "auth";
export type SlotId = MiddlewareId | "controller";
export const SLOT_IDS: SlotId[] = [
  "logger",
  "limiter",
  "parser",
  "auth",
  "controller",
];

/** Who sends the request. */
export type Who = "signed-in" | "no-token" | "too-many";
export type OrderId = "usual" | "logger-last" | "limiter-last";
/** The middleware turned off, if any. */
export type Off = "none" | MiddlewareId;

export type Scenario =
  | { kind: "pipeline"; who: Who; order: OrderId; off: Off }
  | { kind: "auth-after" }
  | { kind: "no-next" };

/** Each node's name mid-sentence, with its article ("auth" has none). */
const NAMES: Record<SlotId, string> = {
  logger: "the logger",
  limiter: "the rate limiter",
  parser: "the body parser",
  auth: "auth",
  controller: "the controller",
};

export const LABELS: Record<SlotId, string> = {
  logger: "Logger",
  limiter: "Rate limiter",
  parser: "Body parser",
  auth: "Auth",
  controller: "Controller",
};

const SUBLABELS: Record<SlotId, string> = {
  logger: "writes the log",
  limiter: "100 a minute",
  parser: "reads JSON",
  auth: "checks the token",
  controller: "updates order 7",
};

const ORDERS: Record<OrderId, MiddlewareId[]> = {
  usual: ["logger", "limiter", "parser", "auth"],
  "logger-last": ["limiter", "parser", "auth", "logger"],
  "limiter-last": ["logger", "parser", "auth", "limiter"],
};

/** The middleware each order moves to the end of the line. */
const MOVED: Record<OrderId, MiddlewareId | undefined> = {
  usual: undefined,
  "logger-last": "logger",
  "limiter-last": "limiter",
};

const CLIENTS: Record<Who, { label: string; sublabel: string }> = {
  "signed-in": { label: "Sam's app", sublabel: "has a token" },
  "no-token": { label: "Stranger", sublabel: "no token" },
  "too-many": { label: "Sam's app", sublabel: "101st this minute" },
};

/** Requests from this IP address in the last minute, counting this one. */
const COUNTS: Record<Who, number> = {
  "signed-in": 12,
  "no-token": 1,
  "too-many": 101,
};
const LIMIT = 100;

const REQUEST = "PATCH /orders/7";

type Status =
  | "200 OK"
  | "401 Unauthorized"
  | "429 Too Many Requests"
  | "500 Internal Server Error";

/** What the stage draws that does not change from step to step. */
export type Scene = {
  /** Left to right, positions 1-5. */
  slots: SlotId[];
  off: Off;
  client: { label: string; sublabel: string };
  sublabels: Record<SlotId, string>;
};

export function sceneFor(scenario: Scenario): Scene {
  switch (scenario.kind) {
    case "pipeline":
      return {
        slots: [...ORDERS[scenario.order], "controller"],
        off: scenario.off,
        client: CLIENTS[scenario.who],
        sublabels:
          scenario.off === "none"
            ? SUBLABELS
            : { ...SUBLABELS, [scenario.off]: "turned off" },
      };
    case "auth-after":
      return {
        slots: ["logger", "limiter", "parser", "controller", "auth"],
        off: "none",
        client: CLIENTS["no-token"],
        sublabels: SUBLABELS,
      };
    case "no-next":
      return {
        slots: [...ORDERS.usual, "controller"],
        off: "none",
        client: CLIENTS["signed-in"],
        sublabels: { ...SUBLABELS, logger: "forgets next()" },
      };
  }
}

// ---------------------------------------------------------------------------
// The state of one step

/** Start and end of a movement, as shares of the step's duration. */
export type Span = readonly [number, number];

/** A short readout. `at` is when it appears, as a share of the step's movement. */
export type Note = { text: string; tone: Tone; at: number; code?: boolean };

export type NodeState = {
  tone: Tone;
  detail?: Note;
  outcome?: Note;
  /** Extra delay for the outcome, in ms at 1x, so a group appears as a wave. */
  stagger: number;
};

export type Packet = {
  label: string;
  tone: Tone;
  /** Points to pass through this step. One point means it sits still. */
  path: Point[];
  visible: boolean;
  span: Span;
  /** When it fades in or out, as a share of the step's movement. */
  fadeAt: number;
};

export type State = {
  request: Packet;
  response: Packet;
  nodes: Record<SlotId, NodeState>;
  clientTone: Tone;
  clientNote?: Note;
  log?: Note;
  /** Rail segments in use. Segment k joins position k-1 to position k. */
  top: number[];
  bottom: number[];
  /** Positions whose rung to the top or bottom rail is in use. */
  rungsTop: number[];
  rungsBottom: number[];
};

const above = (position: number): Point => [POSITION_X[position], TOP];
const inside = (position: number): Point => [POSITION_X[position], ROW];

/** Same sizing rule as SimPacket, so packets line up exactly. */
const half = (label: string) => Math.max(28, label.length * 7 + 16) / 2;

/** Where a response waits under the node that sent it, inside the server. */
const waitingSpot = (label: string, position: number): Point => [
  Math.min(POSITION_X[position], SERVER_RIGHT - 8 - half(label)),
  BOTTOM,
];

/** Where a response stops under the client, clear of the stage's left edge. */
const arrivalSpot = (label: string): Point => [
  Math.max(CLIENT_X, 24 + half(label)),
  BOTTOM,
];

/** The rail segments between two positions. */
function segments(from: number, to: number) {
  const [a, b] = from < to ? [from, to] : [to, from];
  return POSITIONS.filter((k) => k > a && k <= b);
}

function readyState(status: Status, responderAt: number): State {
  const node = (): NodeState => ({ tone: "neutral", stagger: 0 });
  return {
    request: {
      label: REQUEST,
      tone: "active",
      path: [inside(0)],
      visible: false,
      span: [0, 1],
      fadeAt: 0,
    },
    response: {
      label: status,
      tone: status === "200 OK" ? "success" : "failure",
      path: [inside(responderAt)],
      visible: false,
      span: [0, 1],
      fadeAt: 0,
    },
    nodes: {
      logger: node(),
      limiter: node(),
      parser: node(),
      auth: node(),
      controller: node(),
    },
    clientTone: "neutral",
    top: [],
    bottom: [],
    rungsTop: [],
    rungsBottom: [],
  };
}

/**
 * The state a step starts from: packets sit where the last step left them,
 * nothing is scheduled, no rail is in use, and the node that was working is
 * back to normal.
 */
function settle(state: State): State {
  const still = (p: Packet): Packet => ({
    ...p,
    path: [p.path[p.path.length - 1]],
    span: [0, 1],
    fadeAt: 0,
  });
  const now = (note?: Note) => note && { ...note, at: 0 };
  const nodes = {} as Record<SlotId, NodeState>;
  for (const id of SLOT_IDS) {
    const n = state.nodes[id];
    nodes[id] = {
      tone: n.tone === "active" ? "neutral" : n.tone,
      detail: now(n.detail),
      outcome: now(n.outcome),
      stagger: 0,
    };
  }
  return {
    ...state,
    request: still(state.request),
    response: still(state.response),
    nodes,
    clientNote: now(state.clientNote),
    log: now(state.log),
    top: [],
    bottom: [],
    rungsTop: [],
    rungsBottom: [],
  };
}

/**
 * Builds a story one step at a time. Each step starts from where the last one
 * ended, so `change` only describes what happens in the new step.
 */
function storyFrom(caption: string, ready: State) {
  const steps: Step<State>[] = [{ caption, state: ready }];
  const add = (
    step: Omit<Step<State>, "state">,
    change: (state: State) => void,
  ) => {
    const state = settle(steps[steps.length - 1].state);
    change(state);
    steps.push({ ...step, state });
  };
  return { steps, add };
}

/** Moves a packet through `to`, from wherever it is, and shows it. */
function travel(p: Packet, to: Point[], span: Span = [0, 1]) {
  p.path = [...p.path, ...to];
  p.visible = true;
  p.span = span;
  p.fadeAt = span[0];
}

/** Moves a packet into a node, where it vanishes. */
function sink(p: Packet, to: Point, span: Span) {
  travel(p, [to], span);
  p.visible = false;
  p.fadeAt = span[1];
}

const note = (text: string, tone: Tone = "neutral", at = 0): Note => ({
  text,
  tone,
  at,
});

/**
 * The logger's line. It is written once the response has been sent, so it
 * appears just after the response sets off, not when the client gets it.
 */
const logLine = (code: string): Note => ({
  ...note(`${REQUEST} ${code}`, "neutral", 0.15),
  code: true,
});

/**
 * Delays for a group of notes appearing together, left to right, in ms at 1x.
 * The gaps shrink, and the last one lands within 300ms with its 200ms fade.
 */
const WAVE = [0, 45, 80, 100];

/** Marks every node after `position` as never reached. */
function neverRuns(
  state: State,
  slots: SlotId[],
  position: number,
  isOn: (id: SlotId) => boolean,
  at = 0,
) {
  slots
    .slice(position)
    .filter(isOn)
    .forEach((id, i) => {
      state.nodes[id].outcome = note("never runs", "neutral", at);
      state.nodes[id].stagger = WAVE[i] ?? WAVE[WAVE.length - 1];
    });
}

/** The trip from the client to the first middleware. */
const SEND = 1200;
/** One node's work, then next() carrying the request on. */
const HOP = 1000;
/** A request going into a node, and its response coming out. */
const ANSWER = 1200;
/** A step where nothing travels. */
const STILL = 400;
/** Share of a hop spent on the node's work before next() moves the request. */
const WORK = 0.3;

const returnTime = (from: Point, to: Point) =>
  500 + Math.round((from[0] - to[0]) * 1.1);

// ---------------------------------------------------------------------------
// The pipeline: pick a request, an order, and a middleware to turn off

function joinNames(ids: SlotId[]) {
  const names = ids.map((id) => NAMES[id]);
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

const requests = (n: number) => (n === 1 ? "1 request" : `${n} requests`);

function capital(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function pipelineStory(who: Who, order: OrderId, off: Off): Step<State>[] {
  const slots: SlotId[] = [...ORDERS[order], "controller"];
  const at = (id: SlotId) => slots.indexOf(id) + 1;
  const isOn = (id: SlotId) => id !== off;

  // Walk the pipeline once to find which function answers.
  const passed: MiddlewareId[] = [];
  let responder: SlotId = "controller";
  for (const id of slots) {
    if (id === "controller") break;
    if (!isOn(id)) continue;
    const refuses =
      (id === "limiter" && COUNTS[who] > LIMIT) ||
      (id === "auth" && who === "no-token");
    if (refuses) {
      responder = id;
      break;
    }
    passed.push(id);
  }

  const atController = responder === "controller";
  const crash = atController && off === "parser";
  const leak = atController && who === "no-token";
  const flood = atController && who === "too-many";
  const status: Status =
    responder === "limiter"
      ? "429 Too Many Requests"
      : responder === "auth"
        ? "401 Unauthorized"
        : crash
          ? "500 Internal Server Error"
          : "200 OK";
  const code = status.slice(0, 3);
  const loggerRan = passed.includes("logger");
  const stops = [...passed.map(at), at(responder)];
  const skipped = (from: number, to: number) =>
    off !== "none" && at(off) > from && at(off) < to ? off : undefined;

  // Ready
  const opening: Record<Who, string> = {
    "signed-in": "Sam's app asks to change the delivery address on order 7.",
    "no-token":
      "A stranger with no token tries to change the address on Sam's order 7.",
    "too-many":
      "Sam's app is stuck in a loop. This is its 101st request this minute.",
  };
  // Moving a middleware that is turned off changes nothing, so only say it's off.
  const moved = MOVED[order];
  const changes = [
    moved && moved !== off && `${capital(NAMES[moved])} runs last.`,
    off !== "none" && `${capital(NAMES[off])} is turned off.`,
  ].filter(Boolean);
  const readyCaption = [
    opening[who],
    ...(changes.length
      ? changes
      : ["Four middleware stand between it and the controller."]),
    "Press Play to follow it.",
  ].join(" ");

  const { steps, add } = storyFrom(
    readyCaption,
    readyState(status, at(responder)),
  );

  // The request reaches the server
  const first = stops[0];
  const skippedFirst = skipped(0, first);
  add(
    {
      caption: skippedFirst
        ? `The request arrives. ${capital(NAMES[skippedFirst])} is turned off, so the request goes straight past it to ${NAMES[slots[first - 1]]}.`
        : `The request arrives at the server and meets the first middleware in line, ${NAMES[slots[first - 1]]}.`,
      duration: skippedFirst ? SEND + 300 : SEND,
      tone: "active",
    },
    (s) => {
      travel(s.request, [above(0), above(first)]);
      s.rungsTop = [0];
      s.top = segments(0, first);
    },
  );

  // Each middleware that lets it through does its work, then next() carries
  // the request on to the next one.
  const hops: Record<MiddlewareId, { caption: string; detail: string }> = {
    logger: {
      caption:
        "The logger notes the time and calls next(). It will write its line once the response has been sent.",
      detail: "notes the time",
    },
    limiter: {
      caption: `This IP address has sent ${requests(COUNTS[who])} this minute, under the limit of ${LIMIT}. The rate limiter calls next().`,
      detail: `${COUNTS[who]} of ${LIMIT} this minute`,
    },
    parser: {
      caption:
        "The body arrives as JSON text. The body parser turns it into an object on req.body and calls next().",
      detail: "JSON → req.body",
    },
    auth: {
      caption:
        "Auth checks the token in the Authorization header. It is Sam's, so auth calls next().",
      detail: "Sam's token",
    },
  };
  passed.forEach((id, i) => {
    const from = stops[i];
    const to = stops[i + 1];
    const past = skipped(from, to);
    add(
      {
        caption: past
          ? `${hops[id].caption} ${capital(NAMES[past])} is off, so the request skips it.`
          : hops[id].caption,
        duration: past ? HOP + 400 : HOP,
        tone: "active",
      },
      (s) => {
        const n = s.nodes[id];
        n.tone = "active";
        n.detail = note(hops[id].detail);
        // next() is what moves the request, so its note lands as it leaves.
        n.outcome = note("next()", "success", WORK);
        travel(s.request, [above(to)], [WORK, 1]);
        s.rungsTop = [from];
        s.top = segments(from, to);
      },
    );
  });

  // The function that answers
  const r = at(responder);
  const answer: Record<
    "limiter" | "auth" | "controller",
    { caption: string; tone: Tone; detail: Note; outcome: Note }
  > = {
    limiter: {
      caption: `This IP address has sent ${requests(COUNTS[who])} this minute, over the limit of ${LIMIT}. The rate limiter answers 429 Too Many Requests and does not call next().`,
      tone: "failure",
      detail: note(`${COUNTS[who]} of ${LIMIT} this minute`, "failure"),
      outcome: note("sends 429", "failure"),
    },
    auth: {
      caption:
        "There is no token in the Authorization header. Auth answers 401 Unauthorized and does not call next(), so nothing after it runs.",
      tone: "failure",
      detail: note("no token", "failure"),
      outcome: note("sends 401", "failure"),
    },
    controller: crash
      ? {
          caption:
            "The controller reads req.body.address, but nothing parsed the body, so req.body is undefined. The code throws, and Express answers 500.",
          tone: "failure",
          detail: note("req.body is undefined", "failure"),
          outcome: note("throws", "failure"),
        }
      : leak
        ? {
            caption:
              "Nobody checked who sent this. The controller changes the address on Sam's order and sends 200 OK.",
            tone: "failure",
            detail: note("changes Sam's order", "failure"),
            outcome: note("sends 200", "failure"),
          }
        : flood
          ? {
              caption:
                "Nobody counted, so the 101st request reaches the controller like the first. It saves the address again and sends 200 OK.",
              tone: "success",
              detail: note("saves the address"),
              outcome: note("sends 200", "success"),
            }
          : {
              caption:
                "The controller runs at last. It reads the new address from req.body, saves it and sends 200 OK.",
              tone: "success",
              detail: note("saves the address"),
              outcome: note("sends 200", "success"),
            },
  };
  const answered =
    answer[responder === "controller" ? "controller" : responder];
  add(
    {
      caption: answered.caption,
      duration: ANSWER,
      tone: answered.tone,
    },
    (s) => {
      const n = s.nodes[responder];
      n.tone = answered.tone;
      n.detail = answered.detail;
      // The response leaves as the request goes in.
      n.outcome = { ...answered.outcome, at: 0.5 };
      sink(s.request, inside(r), [0, 0.4]);
      travel(s.response, [waitingSpot(status, r)], [0.5, 1]);
      s.rungsTop = [r];
      s.rungsBottom = [r];
      neverRuns(s, slots, r, isOn, 0.5);
    },
  );

  // The response goes back
  const back: Record<string, string> = {
    "200": flood
      ? "The 200 OK goes back, and Sam's app, still looping, sends request 102 straight away."
      : leak
        ? "The stranger gets the order back, with Sam's name and address."
        : "The 200 OK goes straight back to Sam's app, and the address is changed.",
    "401":
      "The 401 goes straight back to the stranger. The controller never ran, so order 7 is safe.",
    "429":
      "The 429 goes straight back to Sam's app. Nothing after the rate limiter runs, so the flood never reaches the controller.",
    "500":
      "The 500 goes back to Sam's app. The request was fine, but without the body parser the controller could not read it.",
  };
  const from = waitingSpot(status, r);
  const arrival = arrivalSpot(status);
  add(
    {
      caption: loggerRan
        ? `${back[code]} The logger writes its line.`
        : back[code],
      duration: returnTime(from, arrival),
      tone: code === "200" && !leak ? "success" : "failure",
    },
    (s) => {
      travel(s.response, [arrival]);
      s.bottom = segments(0, r);
      s.rungsBottom = [0];
      s.clientTone = code === "200" && !leak ? "success" : "failure";
      if (code === "200") {
        s.clientNote = leak
          ? note("has Sam's address", "failure", 1)
          : flood
            ? note("sends request 102", "neutral", 1)
            : note("address changed", "success", 1);
      }
      if (loggerRan) s.log = logLine(code);
    },
  );

  // What to notice: first about what was turned off, then about the order.
  const notice = (caption: string, tone?: Tone, noLog = false) =>
    add({ caption, duration: STILL, tone }, (s) => {
      if (noLog) s.log = note("nothing written", "failure");
    });
  const otherRequest = who === "no-token" ? "Too many" : "No token";

  if (off === "logger") {
    notice(
      "The logger is turned off, so nothing was written down. If this request had failed, nobody would know it happened.",
      "failure",
      true,
    );
  } else if (off === "limiter") {
    if (flood) {
      notice(
        "With the rate limiter off, every request in a flood reaches the controller. Nothing slows the loop down.",
        "failure",
      );
    } else {
      notice(
        "This request was never over the limit, so turning off the rate limiter changed nothing. Pick Too many to see it matter.",
      );
    }
  } else if (off === "auth") {
    if (leak) {
      notice(
        "With auth turned off, nothing checks who is asking. A stranger can change anyone's order and read their details.",
        "failure",
      );
    } else {
      notice(
        "This request had a valid token, so turning off auth changed nothing. Pick No token to see what auth stops.",
      );
    }
  } else if (off === "parser" && !crash) {
    notice(
      "The request was turned away before anything needed req.body, so turning off the body parser changed nothing. Pick Signed in.",
    );
  }

  if (order === "logger-last" && off !== "logger") {
    if (loggerRan) {
      notice(
        `The logger ran last and still saw this request, because nothing was turned away. Pick ${otherRequest} to see what it misses.`,
      );
    } else {
      notice(
        "The logger runs last, so it never saw this request. Rejected requests leave no trace, which is why the logger goes first.",
        "failure",
        true,
      );
    }
  }

  if (order === "limiter-last" && off !== "limiter") {
    if (responder === "limiter") {
      const workers = passed.filter((id) => id === "parser" || id === "auth");
      const did = workers.length > 1 ? "did their work" : "did its work";
      notice(
        `${capital(joinNames(workers))} ${did} for a request that was refused anyway. Cheap checks like the rate limiter belong first.`,
        "failure",
      );
    } else if (responder === "auth") {
      notice(
        "The rate limiter never saw this request, so it was not counted. Someone guessing tokens would never be slowed down.",
        "failure",
      );
    } else {
      notice(
        "Nothing was turned away, so running the rate limiter last made no difference. Pick Too many to see why order matters.",
      );
    }
  }

  return steps;
}

// ---------------------------------------------------------------------------
// Break it: auth registered after the controller

function authAfterStory(): Step<State>[] {
  const { slots } = sceneFor({ kind: "auth-after" });
  const at = (id: SlotId) => slots.indexOf(id) + 1;
  const c = at("controller");
  const status: Status = "200 OK";

  const { steps, add } = storyFrom(
    "Someone put auth after the controller by mistake. A stranger with no token tries to change the address on Sam's order 7. Press Play.",
    readyState(status, c),
  );

  // Out of the app, up to the top rail, then past three middleware to the
  // controller: five legs of equal time, so the request reaches the logger
  // at 2/5, the rate limiter at 3/5 and the body parser at 4/5.
  const passing: [MiddlewareId, string][] = [
    ["logger", "notes the time"],
    ["limiter", `${COUNTS["no-token"]} of ${LIMIT} this minute`],
    ["parser", "JSON → req.body"],
  ];
  add(
    {
      caption:
        "The request passes the logger, the rate limiter and the body parser. Each one does its job and calls next().",
      duration: 3000,
      tone: "active",
    },
    (s) => {
      travel(s.request, [
        above(0),
        ...passing.map(([id]) => above(at(id))),
        above(c),
      ]);
      passing.forEach(([id, detail], i) => {
        const arrives = (i + 2) / 5;
        s.nodes[id].detail = note(detail, "neutral", arrives);
        s.nodes[id].outcome = note("next()", "success", arrives);
      });
      s.rungsTop = [0];
      s.top = segments(0, c);
    },
  );

  add(
    {
      caption:
        "The controller runs next. It changes the address on Sam's order and sends 200 OK, before anyone has checked who asked.",
      duration: ANSWER,
      tone: "failure",
    },
    (s) => {
      const n = s.nodes.controller;
      n.tone = "failure";
      n.detail = note("changes Sam's order", "failure");
      n.outcome = note("sends 200", "failure", 0.5);
      sink(s.request, inside(c), [0, 0.4]);
      travel(s.response, [waitingSpot(status, c)], [0.5, 1]);
      s.rungsTop = [c];
      s.rungsBottom = [c];
      neverRuns(s, slots, c, () => true, 0.5);
    },
  );

  const from = waitingSpot(status, c);
  const arrival = arrivalSpot(status);
  add(
    {
      caption:
        "The stranger gets the order back, with Sam's name and address. The private data is already out. The logger writes its line.",
      duration: returnTime(from, arrival),
      tone: "failure",
    },
    (s) => {
      travel(s.response, [arrival]);
      s.bottom = segments(0, c);
      s.rungsBottom = [0];
      s.clientTone = "failure";
      s.clientNote = note("has Sam's address", "failure", 1);
      s.log = logLine("200");
    },
  );

  add(
    {
      caption:
        "Auth never runs: the controller answered without calling next(). Middleware only guards what comes after it, so auth goes before the controller.",
      duration: STILL,
      tone: "failure",
    },
    (s) => {
      s.nodes.auth.tone = "failure";
      s.nodes.auth.outcome = note("never runs", "failure");
    },
  );

  return steps;
}

// ---------------------------------------------------------------------------
// Break it: a middleware that never calls next()

function noNextStory(): Step<State>[] {
  const { slots } = sceneFor({ kind: "no-next" });
  const logger = slots.indexOf("logger") + 1;

  const { steps, add } = storyFrom(
    "This logger forgets to call next(). Sam's app sends a normal request with a valid token. Press Play to follow it.",
    readyState("200 OK", slots.length),
  );

  add(
    {
      caption:
        "The request arrives at the server and meets the first middleware in line, the logger.",
      duration: SEND,
      tone: "active",
    },
    (s) => {
      travel(s.request, [above(0), above(logger)]);
      s.rungsTop = [0];
      s.top = segments(0, logger);
    },
  );

  add(
    {
      caption:
        "The logger notes the time, then its function ends. It never calls next() and never sends a response.",
      duration: STILL,
      tone: "failure",
    },
    (s) => {
      const n = s.nodes.logger;
      n.tone = "failure";
      n.detail = note("notes the time");
      n.outcome = note("no next()", "failure");
      s.rungsTop = [logger];
    },
  );

  add(
    {
      caption:
        "So the rate limiter, body parser, auth and controller never run. Sam's app is still waiting for an answer.",
      duration: STILL,
      tone: "failure",
    },
    (s) => {
      neverRuns(s, slots, logger, () => true);
      s.clientNote = note("waiting…");
    },
  );

  add(
    {
      caption:
        "Nothing will ever answer, so the request hangs until Sam's app gives up. Every middleware must call next() or send a response.",
      duration: STILL,
      tone: "failure",
    },
    (s) => {
      s.request.tone = "failure";
      s.clientTone = "failure";
      s.clientNote = note("still waiting…", "failure");
    },
  );

  return steps;
}

export function buildSteps(scenario: Scenario): Step<State>[] {
  switch (scenario.kind) {
    case "pipeline":
      return pipelineStory(scenario.who, scenario.order, scenario.off);
    case "auth-after":
      return authAfterStory();
    case "no-next":
      return noNextStory();
  }
}
