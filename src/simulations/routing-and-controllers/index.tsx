import * as React from "react";
import { useMemo, useRef, useState } from "react";
import {
  Dots,
  FaceText,
  Line,
  Solid,
  Wire,
} from "@/components/analogy/iso/react/draw";
import { iso, type Point3 } from "@/components/analogy/iso/iso-kit";
import { BreakItButton } from "@/components/simulation/controls";
import {
  IsoSimulationStage,
  easeInOut,
  lerp,
  moveGroupTo,
  samplePath3,
  useStageCamera,
  useStepAnimation,
} from "@/components/simulation/IsoSimulationStage";
import { SimulationFrame, type Focus } from "@/components/simulation/SimulationFrame";
import {
  useSimulation,
  type Step,
  type Tone,
} from "@/components/simulation/useSimulation";
import {
  BOARD_ROW_V,
  SCANNER_ORIGIN,
  SCANNER_ROW_Z,
  STAGE_H,
  STAGE_W,
  WAYPOINTS,
  buildBenchGeometry,
  type BenchGeometry,
} from "./geometry";
import styles from "./stage.module.css";

const FALLBACK = 4;
const AUTO_ZOOM = 3;

/** Step movement, in ms at 1x. */
const SEND = 1000;
const CHECK = 1100;
const HANDOFF = 1400;
const LAYERS = 1400;
const RESPOND = 1600;

const DIM_TEXT = 0.38;

type Route = { method: string; path: string; handler: string };

const PRODUCTS: Route = {
  method: "GET",
  path: "/products",
  handler: "listProducts",
};
const ME: Route = {
  method: "GET",
  path: "/users/me",
  handler: "showMyProfile",
};
const BY_ID: Route = { method: "GET", path: "/users/:id", handler: "showUser" };
const CART: Route = {
  method: "POST",
  path: "/cart/items",
  handler: "addCartItem",
};

type ScenarioId = "normal" | "no-route" | "wrong-order";

type Scenario = {
  routes: Route[];
  /** What the router hands the controller, if a route matches. */
  handoff?: { handler: string; id: string; tone: Tone };
  response: { status: string; body: string; tone: Tone };
};

const SCENARIOS: Record<ScenarioId, Scenario> = {
  normal: {
    routes: [PRODUCTS, ME, BY_ID, CART],
    handoff: { handler: "showUser", id: "42", tone: "active" },
    response: {
      status: "200 OK",
      body: `{ "id": 42, "name": "Ada" }`,
      tone: "success",
    },
  },
  "no-route": {
    routes: [PRODUCTS, ME, BY_ID, CART],
    response: {
      status: "404 Not Found",
      body: `{ "error": "Not found" }`,
      tone: "failure",
    },
  },
  "wrong-order": {
    routes: [PRODUCTS, BY_ID, ME, CART],
    handoff: { handler: "showUser", id: "me", tone: "failure" },
    response: {
      status: "404 Not Found",
      body: `{ "error": "User not found" }`,
      tone: "failure",
    },
  },
};

type Verdict = "none" | "no" | "match" | "wrong" | "skipped" | "fallback";

type Mark = {
  verdict: Verdict;
  note?: string;
  prevVerdict: Verdict;
  prevNote?: string;
  /** When the verdict shows, as a share of the step's movement. */
  at: number;
};

const NOTE_TONE: Record<Verdict, Tone> = {
  none: "neutral",
  no: "neutral",
  match: "success",
  wrong: "failure",
  skipped: "failure",
  fallback: "failure",
};

/** Start and end of a movement, as shares of the step's duration. */
type Span = readonly [number, number];

type PuckId = "request" | "call" | "query" | "result" | "response";

type PuckState = {
  label: string;
  tone: Tone;
  /** 3D rail waypoints to pass through this step. One point means it sits still. */
  path: Point3[];
  visible: boolean;
  hideAfterSpan: boolean;
  span: Span;
};

type LinkId =
  | "client-router"
  | "router-table"
  | "router-controller"
  | "controller-service"
  | "service-database";

type MachineId = "router" | "controller" | "service" | "database";

type MachineState = {
  tone: Tone;
  prevTone: Tone;
  at: number;
};

type State = {
  packets: Partial<Record<PuckId, PuckState>>;
  /** One per row of the table, the 404 fallback last. */
  marks: Mark[];
  /**
   * The rows the router's scanner visits this step, starting where it is, and
   * when it reaches each one (shares of the step's movement).
   */
  pointer: { rows: number[]; times: number[]; visible: boolean };
  activeLinks: LinkId[];
  /**
   * Each machine's tone, and when it changes: a share of the step's movement,
   * so a machine lights up when the puck reaches it, not before.
   */
  machines: Record<MachineId, MachineState>;
  /** The controller, service and database play no part. */
  layersDim: boolean;
  layersPrevDim: boolean;
  /** When they dim, as a share of the step's movement. */
  layersDimAt: number;
  showHandoff: boolean;
  showResponse: boolean;
  prevShowResponse: boolean;
  /** When the response readout appears, as a share of the step's movement. */
  responseAt: number;
};

const DOCKS: readonly Point3[] = [
  WAYPOINTS.clientDock,
  WAYPOINTS.routerDock,
  WAYPOINTS.controllerDock,
  WAYPOINTS.serviceDock,
  WAYPOINTS.databaseDock,
];

function isAtDock(pt: Point3) {
  return DOCKS.some((d) => d[0] === pt[0] && d[1] === pt[1] && d[2] === pt[2]);
}

const UNMARKED: Mark = {
  verdict: "none",
  prevVerdict: "none",
  at: 0,
};

function hidden(label: string, at: Point3, tone: Tone = "active"): PuckState {
  return {
    label,
    tone,
    path: [at],
    visible: false,
    hideAfterSpan: false,
    span: [0, 1],
  };
}

function scene(packets: Partial<Record<PuckId, PuckState>>): State {
  return {
    packets,
    marks: BOARD_ROW_V.map(() => UNMARKED),
    pointer: { rows: [0], times: [0, 1], visible: false },
    activeLinks: [],
    machines: {
      router: { tone: "neutral", prevTone: "neutral", at: 0 },
      controller: { tone: "neutral", prevTone: "neutral", at: 0 },
      service: { tone: "neutral", prevTone: "neutral", at: 0 },
      database: { tone: "neutral", prevTone: "neutral", at: 0 },
    },
    layersDim: false,
    layersPrevDim: false,
    layersDimAt: 0,
    showHandoff: false,
    showResponse: false,
    prevShowResponse: false,
    responseAt: 0,
  };
}

/**
 * The state a step starts from: pucks sit where the last step left them,
 * pucks that entered a station dock are gone, and nothing is scheduled yet.
 */
function settle(state: State): State {
  const packets: Partial<Record<PuckId, PuckState>> = {};
  for (const [id, p] of Object.entries(state.packets) as [
    PuckId,
    PuckState,
  ][]) {
    const at = p.path[p.path.length - 1];
    const inside = isAtDock(at);
    packets[id] = {
      ...p,
      path: [at],
      visible: p.visible && !inside,
      hideAfterSpan: false,
      span: [0, 1],
    };
  }
  const { rows } = state.pointer;
  const machines = { ...state.machines };
  for (const id of Object.keys(machines) as MachineId[]) {
    machines[id] = {
      tone: machines[id].tone,
      prevTone: machines[id].tone,
      at: 0,
    };
  }
  return {
    ...state,
    packets,
    marks: state.marks.map((mark) => ({
      verdict: mark.verdict,
      note: mark.note,
      prevVerdict: mark.verdict,
      prevNote: mark.note,
      at: 0,
    })),
    pointer: { ...state.pointer, rows: [rows[rows.length - 1]], times: [0, 1] },
    activeLinks: [],
    machines,
    layersPrevDim: state.layersDim,
    layersDimAt: 0,
    prevShowResponse: state.showResponse,
    responseAt: 0,
  };
}

/**
 * Builds a story one step at a time. Each step starts from where the last one
 * ended, so `change` only describes what happens in the new step.
 */
function story(caption: string, ready: State) {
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

/** Changes a machine's tone once a share `at` of the step's movement is done. */
function light(state: State, id: MachineId, tone: Tone, at = 0) {
  state.machines[id] = { ...state.machines[id], tone, at };
}

/** Moves a puck through `to`, from wherever it is, and shows it. */
function send(
  state: State,
  id: PuckId,
  to: Point3[],
  span: Span = [0, 1],
  hideAfterSpan = false,
) {
  const p = state.packets[id];
  if (!p) return;
  state.packets[id] = {
    ...p,
    path: [...p.path, ...to],
    visible: true,
    hideAfterSpan,
    span,
  };
}

/**
 * Moves the router's scanner down the table, pausing on each row in `stops`.
 * A row's verdict shows once the scanner has paused on it.
 */
function check(
  state: State,
  stops: { row: number; verdict: Verdict; note?: string }[],
) {
  let at = state.pointer.rows[0];
  const rows = [at];
  const units = [0];
  const decided: number[] = [];
  let t = 0;
  for (const stop of stops) {
    if (stop.row !== at) {
      t += 1;
      at = stop.row;
      rows.push(at);
      units.push(t);
    }
    t += 1;
    rows.push(at);
    units.push(t);
    decided.push(t);
  }
  state.pointer = { rows, times: units.map((u) => u / t), visible: true };
  stops.forEach(({ row, verdict, note }, i) => {
    const prev = state.marks[row];
    state.marks[row] = {
      ...prev,
      verdict,
      note,
      at: decided[i] / t,
    };
  });
  state.activeLinks = ["router-table"];
}

// ---------------------------------------------------------------------------
// Steps every story shares

const ARRIVE =
  "The request reaches the server. The router takes it first and compares it with its routes, one row at a time, from the top.";
const ROW_1 =
  "Row 1 is GET /products. The method fits, but the path does not, so the router moves on to the next row.";

function arrive(state: State) {
  send(state, "request", [WAYPOINTS.clientRail, WAYPOINTS.waitBeforeRouter]);
  state.activeLinks = ["client-router"];
  light(state, "router", "active", 1);
}

function handOff(state: State) {
  send(state, "request", [WAYPOINTS.controllerRail, WAYPOINTS.controllerDock]);
  state.activeLinks = ["router-controller"];
  light(state, "router", "neutral");
  light(state, "controller", "active", 1);
  state.showHandoff = true;
}

function callDown(state: State) {
  send(
    state,
    "call",
    [WAYPOINTS.controllerRail, WAYPOINTS.serviceRail, WAYPOINTS.serviceDock],
    [0, 0.5],
    true,
  );
  send(
    state,
    "query",
    [WAYPOINTS.serviceRail, WAYPOINTS.databaseRail, WAYPOINTS.databaseDock],
    [0.5, 1],
  );
  state.activeLinks = ["controller-service", "service-database"];
  light(state, "service", "active", 0.5);
  light(state, "database", "active", 1);
}

function callUp(state: State) {
  send(state, "result", [
    WAYPOINTS.databaseRail,
    WAYPOINTS.serviceRail,
    WAYPOINTS.controllerRail,
    WAYPOINTS.controllerDock,
  ]);
  state.activeLinks = ["service-database", "controller-service"];
}

function respond(state: State, tone: Tone) {
  send(state, "response", [
    WAYPOINTS.controllerRail,
    WAYPOINTS.waitBesideClient,
  ]);
  state.activeLinks = ["router-controller", "client-router"];
  light(state, "controller", tone);
  light(state, "service", "neutral");
  light(state, "database", "neutral");
  state.showResponse = true;
  state.responseAt = 1;
}

// ---------------------------------------------------------------------------
// The stories

function normalStory(): Step<State>[] {
  const { steps, add } = story(
    "The shopping app is about to ask for user 42 with GET /users/42. Press Play to follow the request through the server.",
    scene({
      request: hidden("GET /users/42", WAYPOINTS.clientDock),
      call: hidden(`findUser("42")`, WAYPOINTS.controllerDock),
      query: hidden(`findById("42")`, WAYPOINTS.serviceDock),
      result: hidden("user 42", WAYPOINTS.databaseDock),
      response: hidden("200 OK", WAYPOINTS.controllerDock, "success"),
    }),
  );

  add({ caption: ARRIVE, duration: SEND, tone: "active" }, arrive);
  add({ caption: ROW_1, duration: CHECK, tone: "active" }, (s) =>
    check(s, [{ row: 0, verdict: "no", note: "no match" }]),
  );
  add(
    {
      caption:
        "Row 2 is GET /users/me. Its path ends in the fixed word me, not 42, so this row does not fit either.",
      duration: CHECK,
      tone: "active",
    },
    (s) => check(s, [{ row: 1, verdict: "no", note: "no match" }]),
  );
  add(
    {
      caption:
        "Row 3 matches /users/42. The router takes 42 as the value of :id and stops at this first match.",
      duration: CHECK,
      tone: "success",
    },
    (s) => check(s, [{ row: 2, verdict: "match", note: "match, id = 42" }]),
  );
  add(
    {
      caption: `The router calls showUser, the controller for this route. Express puts the blank's value in req.params, so req.params.id is "42".`,
      duration: HANDOFF,
      tone: "active",
    },
    handOff,
  );
  add(
    {
      caption:
        "The controller asks the service for user 42, and the service asks the database. Each layer calls only the one below it.",
      duration: LAYERS,
      tone: "active",
    },
    callDown,
  );
  add(
    {
      caption:
        "The database finds user 42. The service passes it back up to the controller.",
      duration: LAYERS,
      tone: "active",
    },
    callUp,
  );
  add(
    {
      caption:
        "The controller turns the result into a response: 200 OK, with user 42 as JSON. Only the controller deals with HTTP.",
      duration: RESPOND,
      tone: "success",
    },
    (s) => respond(s, "success"),
  );
  return steps;
}

function noRouteStory(): Step<State>[] {
  const { steps, add } = story(
    "The app asks for order 7 with GET /orders/7, but this server has no route for orders. Press Play to see what the router does.",
    scene({
      request: hidden("GET /orders/7", WAYPOINTS.clientDock),
      response: hidden("404 Not Found", WAYPOINTS.routerDock, "failure"),
    }),
  );

  add({ caption: ARRIVE, duration: SEND, tone: "active" }, arrive);
  SCENARIOS["no-route"].routes.forEach(({ method, path }, row) => {
    add(
      {
        caption: method === "GET"
          ? `The router checks ${path}. The path /orders/7 does not match.`
          : `The last route accepts ${method} ${path}. Both the method and the path differ from GET /orders/7.`,
        duration: CHECK,
        tone: "active",
      },
      (s) => check(s, [{ row, verdict: "no", note: "no match" }]),
    );
  });
  add(
    {
      caption:
        "The router reaches the end of its table without a match. No controller runs, so the service and the database never see the request.",
      duration: CHECK,
      tone: "failure",
    },
    (s) => {
      check(s, [{ row: FALLBACK, verdict: "fallback" }]);
      const { times } = s.pointer;
      const lands = times[times.length - 2];
      const givesUp = s.marks[FALLBACK].at;
      send(
        s,
        "request",
        [WAYPOINTS.routerRail, WAYPOINTS.routerDock],
        [lands, givesUp],
      );
      s.layersDim = true;
      s.layersDimAt = givesUp;
    },
  );
  add(
    {
      caption:
        "The app gets 404 Not Found. Nothing crashed: the server has no route for /orders/7, so no controller could answer it.",
      duration: SEND,
      tone: "failure",
    },
    (s) => {
      send(s, "response", [WAYPOINTS.routerRail, WAYPOINTS.waitBesideClient]);
      s.activeLinks = ["client-router"];
      light(s, "router", "failure");
      s.showResponse = true;
      s.responseAt = 1;
    },
  );
  return steps;
}

function wrongOrderStory(): Step<State>[] {
  const { steps, add } = story(
    "Someone added GET /users/me below GET /users/:id. The app asks for your own profile with GET /users/me. Press Play to see which controller answers.",
    scene({
      request: hidden("GET /users/me", WAYPOINTS.clientDock),
      call: hidden(`findUser("me")`, WAYPOINTS.controllerDock),
      query: hidden(`findById("me")`, WAYPOINTS.serviceDock),
      result: hidden("no user", WAYPOINTS.databaseDock, "failure"),
      response: hidden("404 Not Found", WAYPOINTS.controllerDock, "failure"),
    }),
  );

  add({ caption: ARRIVE, duration: SEND, tone: "active" }, arrive);
  add({ caption: ROW_1, duration: CHECK, tone: "active" }, (s) =>
    check(s, [{ row: 0, verdict: "no", note: "no match" }]),
  );
  add(
    {
      caption:
        "Row 2 accepts me as the ID. The router stops before it checks the exact path /users/me.",
      duration: CHECK,
      tone: "failure",
    },
    (s) => {
      check(s, [{ row: 1, verdict: "wrong", note: "match, id = me" }]);
      const prev = s.marks[2];
      s.marks[2] = {
        ...prev,
        verdict: "skipped",
        note: "never checked",
        at: s.marks[1].at,
      };
    },
  );
  add(
    {
      caption: `The router calls showUser instead of showMyProfile. Express sets req.params.id to "me", as if me were a user's ID.`,
      duration: HANDOFF,
      tone: "failure",
    },
    handOff,
  );
  add(
    {
      caption:
        "The controller asks the service for the user whose ID is me, and the service asks the database.",
      duration: LAYERS,
      tone: "failure",
    },
    callDown,
  );
  add(
    {
      caption:
        "No user has the ID me, so the database finds nothing. The service passes back an empty result.",
      duration: LAYERS,
      tone: "failure",
    },
    callUp,
  );
  add(
    {
      caption:
        "The app gets 404 User not found, though the route it needed exists. Put /users/me above /users/:id so the router reaches it first.",
      duration: RESPOND,
      tone: "failure",
    },
    (s) => respond(s, "failure"),
  );
  return steps;
}

function buildSteps(scenario: ScenarioId): Step<State>[] {
  switch (scenario) {
    case "normal":
      return normalStory();
    case "no-route":
      return noRouteStory();
    case "wrong-order":
      return wrongOrderStory();
  }
}

// ---------------------------------------------------------------------------
// Helpers

function sampleScannerZ(
  rows: number[],
  times: number[],
  progress: number,
): number {
  if (rows.length === 0) return SCANNER_ROW_Z[0];
  if (rows.length === 1 || progress <= 0) return SCANNER_ROW_Z[rows[0]];
  if (progress >= 1) return SCANNER_ROW_Z[rows[rows.length - 1]];

  for (let i = 0; i < times.length - 1; i++) {
    const t0 = times[i];
    const t1 = times[i + 1];
    if (progress <= t1 || i === times.length - 2) {
      const span = t1 - t0;
      const local = span > 0 ? easeInOut((progress - t0) / span) : 1;
      return lerp(SCANNER_ROW_Z[rows[i]], SCANNER_ROW_Z[rows[i + 1]], local);
    }
  }
  return SCANNER_ROW_Z[rows[rows.length - 1]];
}

const PUCK_ORDER: readonly PuckId[] = [
  "request",
  "call",
  "query",
  "result",
  "response",
];

type RowRefs = {
  matchRect: SVGRectElement | null;
  wrongRect: SVGRectElement | null;
  skippedRect: SVGRectElement | null;
  textGroup: SVGGElement | null;
  noteText: SVGTextElement | null;
};

// ---------------------------------------------------------------------------
// Isometric Request Dispatch Console

function BenchBase({ geo }: { geo: BenchGeometry }) {
  const { base } = geo;
  return (
    <g>
      <path className="iso-halo" d={base.halo} />
      {base.feet.map((foot, i) => (
        <g key={i}>
          {foot.map((solid, j) => (
            <Solid key={j} paths={solid} tone="mid" crease="faint" />
          ))}
        </g>
      ))}
      <Solid paths={base.slab} tone="hi" crease="lo" />
      <Line d={base.groove} tone="faint" />
      <Line d={base.screwRings} tone="lo" />
      <Dots points={base.screws} size={0.85} tone="mid" />
      <Solid paths={base.label} tone="mid" crease="faint" />
      <Line d={base.labelLine} tone="faint" />
      <Line d={base.labelRule} tone="lo" />
      <Dots points={base.labelScrews} size={0.55} tone="mid" />
    </g>
  );
}

function routingFocus(state: State, scenario: Scenario): Focus {
  const request = state.packets.request!.label;
  const { handoff, response, routes } = scenario;
  if (state.showResponse) {
    return {
      heading: response.status,
      cells: [
        ["Request", request],
        ["Answered by", handoff?.handler ?? "Router"],
        [
          "Result",
          !handoff
            ? "No route"
            : response.tone === "success"
              ? "Ada · ID 42"
              : "No user with ID me",
        ],
      ],
    };
  }
  if (state.layersDim) {
    return {
      heading: "No route matched",
      cells: [
        ["Request", request],
        ["Controller", "Skipped"],
        ["Database", "Skipped"],
      ],
    };
  }
  if (state.showHandoff && handoff) {
    if (state.activeLinks.includes("service-database")) {
      const returning = state.activeLinks[0] === "service-database";
      const result = state.packets.result!.label;
      return returning
        ? {
            heading: "Return the lookup result",
            cells: [
              ["Database", result],
              ["Service", result],
              ["Controller", handoff.handler],
            ],
          }
        : {
            heading: "Find the requested user",
            cells: [
              ["Controller", handoff.handler],
              ["Service", state.packets.call!.label],
              ["Database", state.packets.query!.label],
            ],
          };
    }
    return {
      heading: "Pass the captured value to the controller",
      cells: [
        ["Path", request.split(" ")[1]],
        ["req.params.id", JSON.stringify(handoff.id)],
        ["Controller", handoff.handler],
      ],
    };
  }
  if (!state.pointer.visible) {
    return {
      heading: "Which route will handle this request?",
      cells: [
        ["Request", request],
        ["First route", routes[0].path],
        ["Controller", "Waiting"],
      ],
    };
  }
  const row = state.pointer.rows[state.pointer.rows.length - 1];
  const route = routes[row];
  const mark = state.marks[row];
  return {
    heading:
      mark.verdict === "wrong"
        ? "First match wins · /users/me gets skipped"
        : `Check route ${row + 1} of ${routes.length}`,
    cells: [
      ["Request", request],
      ["Route", `${route.method} ${route.path}`],
      ["Decision", mark.note ?? "No match"],
    ],
  };
}

function RouteDetails({
  state,
  scenario,
}: {
  state: State;
  scenario: Scenario;
}) {
  const matched = state.marks.some(
    (mark) => mark.verdict === "match" || mark.verdict === "wrong",
  );
  return (
    <div className={styles.details}>
      <strong>{state.packets.request!.label}</strong>
      <ol>
        {scenario.routes.map(({ method, path, handler }, i) => {
          const mark = state.marks[i];
          return (
            <li key={path} data-verdict={mark.verdict}>
              <code>
                {method} {path}
              </code>
              <span>{handler}</span>
              <span>{mark.note ?? (matched ? "Not checked" : "Waiting")}</span>
            </li>
          );
        })}
      </ol>
      {state.showResponse && (
        <code>
          {scenario.response.status} {scenario.response.body}
        </code>
      )}
    </div>
  );
}

export default function RoutingAndControllers() {
  const [scenarioId, setScenarioId] = useState<ScenarioId>("normal");
  const steps = useMemo(() => buildSteps(scenarioId), [scenarioId]);
  const sim = useSimulation(steps);
  const { state, move } = sim;
  const scenario = SCENARIOS[scenarioId];
  const { handoff, response } = scenario;

  const geo = useMemo(() => buildBenchGeometry(), []);

  // Refs for zero-re-render per-frame updates.
  const puckRefs = useRef<Partial<Record<PuckId, SVGGElement | null>>>({});
  const scannerRef = useRef<SVGGElement | null>(null);
  const lampRefs = useRef<Partial<Record<MachineId, SVGGElement | null>>>({});
  const rowRefs = useRef<Record<number, RowRefs>>({});
  const layersRef = useRef<SVGGElement | null>(null);
  const responseRef = useRef<SVGGElement | null>(null);

  const durationSeconds = typeof move.duration === "number" ? move.duration : 0;
  const { cameraRef, look } = useStageCamera(
    STAGE_W,
    STAGE_H,
    durationSeconds === 0,
    8,
  );
  const stepKey = `${scenarioId}:${sim.index}`;

  useStepAnimation(stepKey, durationSeconds, (progress) => {
    const P = geo.projection;
    const scannerZ = sampleScannerZ(
      state.pointer.rows,
      state.pointer.times,
      progress,
    );
    const checking = state.activeLinks.includes("router-table");
    const handingOff = state.showHandoff && !state.showResponse &&
      state.activeLinks.includes("router-controller");
    const arriving = !state.showResponse && state.activeLinks.includes("client-router");

    // Give the reader time to see the request before following it.
    if (sim.atStart) {
      look(null);
    } else if (arriving && progress < 0.35) {
      look(iso(WAYPOINTS.clientDock, P), AUTO_ZOOM);
    } else if (checking) {
      const [x, y] = iso([SCANNER_ORIGIN[0], SCANNER_ORIGIN[1], scannerZ], P);
      const matched = state.marks.some(mark =>
        mark.verdict === "match" || mark.verdict === "wrong"
      );
      // Read down the path column, then across to the selected handler.
      const across = matched ? easeInOut(Math.max(0, (progress - 0.45) / 0.55)) : 0;
      look([x + lerp(85, 220, across), y + lerp(17, 45, across)], AUTO_ZOOM);
    } else if (handingOff && progress > 0.55) {
      look(iso([363, 21, 73], P), AUTO_ZOOM);
    } else if (state.showResponse && progress > 0.82) {
      look([118, 48], AUTO_ZOOM);
    }

    // 1. Update 3D pucks along the assembly rail.
    for (const id of PUCK_ORDER) {
      const el = puckRefs.current[id] ?? null;
      const p = state.packets[id];
      if (!el) continue;
      if (!p || !p.visible) {
        moveGroupTo(el, geo.puckOrigin, geo.puckOrigin, P, false, 0);
        continue;
      }

      const [start, end] = p.span;
      if (progress < start) {
        const emerging = p.path.length > 1 && isAtDock(p.path[0]);
        moveGroupTo(
          el,
          geo.puckOrigin,
          p.path[0],
          P,
          !emerging,
          emerging ? 0 : 1,
        );
        continue;
      }

      if (p.hideAfterSpan && progress > end) {
        moveGroupTo(el, geo.puckOrigin, p.path[p.path.length - 1], P, false, 0);
        continue;
      }

      const local =
        end > start
          ? easeInOut(Math.min(1, (progress - start) / (end - start)))
          : 1;
      const pos = samplePath3(p.path, local);
      moveGroupTo(el, geo.puckOrigin, pos, P, true, 1);
      const following = (arriving && progress >= 0.35) ||
        (handingOff && progress <= 0.55) ||
        (state.showResponse && id === "response" && progress <= 0.82) ||
        (!state.showResponse && !handingOff && id !== "request");
      if (following && !checking) {
        const [x, y] = iso(pos, P);
        look([x, y - 24], AUTO_ZOOM);
      }
    }

    // 2. Update 3D route-scanner indicator on the Route Table Board.
    moveGroupTo(
      scannerRef.current,
      SCANNER_ORIGIN,
      [SCANNER_ORIGIN[0], SCANNER_ORIGIN[1], scannerZ],
      P,
      state.pointer.visible,
      state.pointer.visible ? 1 : 0,
    );

    // 3. Update machine status lamps right when the puck reaches them.
    for (const id of ["router", "controller", "service", "database"] as const) {
      const el = lampRefs.current[id];
      if (!el) continue;
      const m = state.machines[id];
      const activeTone = progress >= m.at ? m.tone : m.prevTone;
      el.setAttribute("data-tone", activeTone);
    }

    // 4. Update route row verdicts on the Route Table Board.
    for (let i = 0; i < state.marks.length; i++) {
      const mark = state.marks[i];
      const refs = rowRefs.current[i];
      if (!refs) continue;
      const verdict = progress >= mark.at ? mark.verdict : mark.prevVerdict;
      const note = progress >= mark.at ? mark.note : mark.prevNote;

      if (refs.matchRect) {
        refs.matchRect.setAttribute("opacity", verdict === "match" ? "1" : "0");
      }
      if (refs.wrongRect) {
        refs.wrongRect.setAttribute(
          "opacity",
          verdict === "wrong" || verdict === "fallback" ? "1" : "0",
        );
      }
      if (refs.skippedRect) {
        refs.skippedRect.setAttribute(
          "opacity",
          verdict === "skipped" ? "1" : "0",
        );
      }
      if (refs.textGroup) {
        refs.textGroup.setAttribute(
          "opacity",
          verdict === "no" && state.pointer.rows.at(-1) !== i ? String(DIM_TEXT) : "1",
        );
      }
      if (refs.noteText) {
        refs.noteText.textContent = note ?? "";
        refs.noteText.setAttribute("data-tone", NOTE_TONE[verdict]);
        refs.noteText.setAttribute("opacity", note ? "1" : "0");
      }
    }

    // 5. Dim downstream layers on 404 fallback once the router gives up.
    if (layersRef.current) {
      const dimmed =
        progress >= state.layersDimAt ? state.layersDim : state.layersPrevDim;
      layersRef.current.setAttribute("opacity", dimmed ? "0.36" : "1");
    }

    // 6. Reveal response readout card when the response puck arrives.
    if (responseRef.current) {
      const visible =
        progress >= state.responseAt
          ? state.showResponse
          : state.prevShowResponse;
      responseRef.current.setAttribute("opacity", visible ? "1" : "0");
    }
  });

  const toggle = (next: ScenarioId) =>
    setScenarioId((current) => (current === next ? "normal" : next));

  const isLinkActive = (id: LinkId) => state.activeLinks.includes(id);

  const bindRowRef = <K extends keyof RowRefs>(
    index: number,
    key: K,
    el: RowRefs[K],
  ) => {
    if (!rowRefs.current[index]) {
      rowRefs.current[index] = {
        matchRect: null,
        wrongRect: null,
        skippedRect: null,
        textGroup: null,
        noteText: null,
      };
    }
    rowRefs.current[index][key] = el;
  };

  return (
    <SimulationFrame
      sim={sim}
      focus={(i) => routingFocus(steps[i].state, scenario)}
      chapter={state.showResponse ? "Response" : state.showHandoff ? "Controller" : "Routing"}
      panel={<RouteDetails state={state} scenario={scenario} />}
      detailsLabel="Route table and response"
      title="Follow one request through the server"
      breakIt={
        <>
          <BreakItButton
            active={scenarioId === "no-route"}
            onClick={() => toggle("no-route")}
          >
            No matching route
          </BreakItButton>
          <BreakItButton
            active={scenarioId === "wrong-order"}
            onClick={() => toggle("wrong-order")}
          >
            Put /users/:id above /users/me
          </BreakItButton>
        </>
      }
    >
      <IsoSimulationStage
        cameraRef={cameraRef}
        width={STAGE_W}
        height={STAGE_H}
        label="Request Dispatch Console: isometric engineering bench tracing an HTTP request across the Shopping App Terminal, Router Console with Route Table Board, Controller Press, Service Gear-Box, and Database Vault"
      >
        {/* 1. Heavy beveled bench plinth */}
        <BenchBase geo={geo} />

        {/* 2. Raised Route Table Board & Handoff Plaque (rear of bench) */}
        <g>
          {geo.routeBoard.flanges.map((flange, i) => (
            <Solid key={i} paths={flange} tone="mid" crease="faint" />
          ))}
          {geo.routeBoard.stanchions.map((leg, i) => (
            <Solid key={i} paths={leg} tone="mid" crease="faint" />
          ))}
          <Line
            d={geo.routeBoard.routerBus}
            tone={isLinkActive("router-table") ? "blue" : "lo"}
            flow={isLinkActive("router-table")}
          />

          {/* Handoff Readout Plaque (to the right of the Route Table Board) */}
          <Solid
            paths={geo.handoffPlaque.stanchion}
            tone="mid"
            crease="faint"
          />
          <Line
            d={geo.handoffPlaque.busLine}
            tone={state.showHandoff ? "blue" : "faint"}
            dashed={!state.showHandoff}
          />
          <g className={state.showHandoff ? "iso-sim-live" : "iso-sim-dim"}>
            <Solid paths={geo.handoffPlaque.panel} tone="hi" crease="lo" />
            <Line d={geo.handoffPlaque.bezel} tone="faint" />
            {handoff && (
              <g transform={geo.handoffPlaque.faceTransform}>
                <text
                  x={6}
                  y={9}
                  className="iso-face-text"
                  data-tone="lo"
                  fontSize={4.8}
                >
                  HANDOFF TO CONTROLLER
                </text>
                <text
                  x={6}
                  y={19}
                  className="iso-face-text iso-sim-text"
                  data-tone={state.showHandoff ? handoff.tone : "lo"}
                  fontSize={6.2}
                >
                  {state.showHandoff
                    ? `calls ${handoff.handler}`
                    : "awaiting match"}
                </text>
                <text
                  x={6}
                  y={28}
                  className="iso-face-text iso-sim-text"
                  data-tone={state.showHandoff ? handoff.tone : "lo"}
                  fontSize={5.8}
                >
                  {state.showHandoff
                    ? `req.params.id = "${handoff.id}"`
                    : "req.params.id = ..."}
                </text>
              </g>
            )}
          </g>

          {/* Main Route Table Board cabinet */}
          <Solid paths={geo.routeBoard.panel} tone="hi" crease="lo" />
          <Line d={geo.routeBoard.bezel} tone="faint" />
          <Line d={geo.routeBoard.scannerRail} tone="mid" />

          {/* Ordered Route Table rows projected onto the front face of the board */}
          <g transform={geo.routeBoard.faceTransform}>
            <text
              x={6}
              y={9.5}
              className="iso-face-text"
              data-tone="lo"
              fontSize={4.8}
            >
              ROUTES · CHECKED TOP TO BOTTOM
            </text>

            {scenario.routes.map((route, i) => {
              const y = BOARD_ROW_V[i];
              return (
                <g
                  key={route.path}
                  style={{
                    transform: `translateY(${y}px)`,
                    transition: sim.reduceMotion
                      ? "none"
                      : "transform 250ms var(--ease-in-out)",
                  }}
                >
                  <rect
                    x={5}
                    y={-4.6}
                    width={geo.routeBoard.boardWidth - 10}
                    height={9.2}
                    rx={1.5}
                    className={styles.row}
                  />
                  <rect
                    ref={(el) => bindRowRef(i, "matchRect", el)}
                    x={5}
                    y={-4.6}
                    width={geo.routeBoard.boardWidth - 10}
                    height={9.2}
                    rx={1.5}
                    className={styles.match}
                    opacity={0}
                  />
                  <rect
                    ref={(el) => bindRowRef(i, "wrongRect", el)}
                    x={5}
                    y={-4.6}
                    width={geo.routeBoard.boardWidth - 10}
                    height={9.2}
                    rx={1.5}
                    className={styles.wrong}
                    opacity={0}
                  />
                  <rect
                    ref={(el) => bindRowRef(i, "skippedRect", el)}
                    x={5}
                    y={-4.6}
                    width={geo.routeBoard.boardWidth - 10}
                    height={9.2}
                    rx={1.5}
                    className={styles.wrong}
                    strokeDasharray="2 2"
                    opacity={0}
                  />
                  <g ref={(el) => bindRowRef(i, "textGroup", el)}>
                    <text
                      x={9}
                      y={1.8}
                      className="iso-face-text"
                      data-tone="hi"
                      fontSize={5.2}
                    >
                      {route.method}
                    </text>
                    <text
                      x={28}
                      y={1.8}
                      className="iso-face-text"
                      data-tone="hi"
                      fontSize={5.2}
                    >
                      {route.path}
                    </text>
                    <text
                      x={142}
                      y={1.8}
                      textAnchor="end"
                      className="iso-face-text"
                      data-tone="mid"
                      fontSize={4.8}
                    >
                      {route.handler}
                    </text>
                  </g>
                  <text
                    ref={(el) => bindRowRef(i, "noteText", el)}
                    x={geo.routeBoard.boardWidth - 8}
                    y={1.8}
                    textAnchor="end"
                    className="iso-face-text iso-sim-text"
                    fontSize={4.6}
                    opacity={0}
                  />
                </g>
              );
            })}

            {/* Row 4: 404 Fallback */}
            <g transform={`translate(0 ${BOARD_ROW_V[FALLBACK]})`}>
              <rect
                x={5}
                y={-4.6}
                width={geo.routeBoard.boardWidth - 10}
                height={9.2}
                rx={1.5}
                className={styles.fallback}
              />
              <rect
                ref={(el) => bindRowRef(FALLBACK, "wrongRect", el)}
                x={5}
                y={-4.6}
                width={geo.routeBoard.boardWidth - 10}
                height={9.2}
                rx={1.5}
                className={styles.wrong}
                opacity={0}
              />
              <g ref={(el) => bindRowRef(FALLBACK, "textGroup", el)}>
                <text
                  x={9}
                  y={1.8}
                  className="iso-face-text"
                  data-tone="lo"
                  fontSize={5}
                >
                  No route fits
                </text>
                <text
                  x={142}
                  y={1.8}
                  textAnchor="end"
                  className="iso-face-text"
                  data-tone="lo"
                  fontSize={4.8}
                >
                  404 Not Found
                </text>
              </g>
              <text
                ref={(el) => bindRowRef(FALLBACK, "noteText", el)}
                x={geo.routeBoard.boardWidth - 8}
                y={1.8}
                textAnchor="end"
                className="iso-face-text iso-sim-text"
                fontSize={4.6}
                opacity={0}
              />
            </g>
          </g>

          {/* 3D Route-Scanner Indicator sliding along the board's left rail */}
          <g
            ref={scannerRef}
            className="iso-sim-lamp"
            data-tone="active"
            opacity={0}
          >
            <Solid paths={geo.routeBoard.scanner} tone="hi" crease="faint" />
          </g>
        </g>

        {/* 3. Raised Assembly Rail & Station Spurs */}
        <g>
          <Solid paths={geo.railBed} tone="mid" crease="faint" />
          <Line d={geo.railTrack.ties} tone="faint" />
          <Line d={geo.railTrack.railA} tone="mid" />
          <Line d={geo.railTrack.railB} tone="mid" />
          <Line d={geo.spurs} tone="lo" />

          {(
            [
              "client-router",
              "router-controller",
              "controller-service",
              "service-database",
            ] as const
          ).map((linkId) =>
            isLinkActive(linkId) ? (
              <Line key={linkId} d={geo.linkPaths[linkId]} tone="blue" flow />
            ) : null,
          )}
        </g>

        {/* 4. Physical Stations (strictly left to right in painter's order) */}

        {/* Station 1: Shopping App Terminal */}
        <g>
          <Solid paths={geo.terminal.deck} tone="hi" crease="lo" />
          <Dots points={geo.terminal.keys} size={0.75} tone="mid" />
          <Solid paths={geo.terminal.monitor} tone="hi" crease="lo" />
          <Line d={geo.terminal.screenFrame} tone="mid" />
          <Line d={geo.terminal.screenLines} tone="lo" />
          <g className="iso-sim-lamp" data-tone="neutral">
            <Solid paths={geo.terminal.lamp} tone="mid" crease="faint" />
          </g>
          <FaceText
            transform={geo.terminal.labelTransform}
            size={6}
            tone="hi"
            anchor="middle"
          >
            SHOPPING APP
          </FaceText>
        </g>

        {/* Station 2: Router Console */}
        <g>
          <Solid paths={geo.router.chassis.body} tone="hi" crease="lo" />
          <Line d={geo.router.chassis.seam} tone="faint" />
          <Solid paths={geo.router.chassis.cap} tone="hi" crease="faint" />
          <Line d={geo.router.chassis.groove} tone="faint" />
          <Line d={geo.router.chassis.vents} tone="lo" />
          <Line d={geo.router.portFrame} tone="lo" />
          <Dots points={geo.router.ports} size={0.75} tone="mid" />
          <Dots points={geo.router.chassis.screws} size={0.65} tone="mid" />
          <g
            ref={(el) => {
              lampRefs.current.router = el;
            }}
            className="iso-sim-lamp"
            data-tone="neutral"
          >
            <Solid paths={geo.router.chassis.lamp} tone="mid" crease="faint" />
          </g>
          <FaceText
            transform={geo.router.labelTransform}
            size={6}
            tone="hi"
            anchor="middle"
          >
            ROUTER
          </FaceText>
        </g>

        {/* Stations 3, 4, 5: Downstream Layers (dim together on 404 fallback) */}
        <g
          ref={layersRef}
          style={{
            transition: sim.reduceMotion
              ? "none"
              : "opacity var(--duration-ui) var(--ease-out)",
          }}
        >
          {/* Station 3: Controller Press */}
          <g>
            <Solid paths={geo.controller.chassis.body} tone="hi" crease="lo" />
            <Line d={geo.controller.chassis.seam} tone="faint" />
            <Solid
              paths={geo.controller.chassis.cap}
              tone="hi"
              crease="faint"
            />
            <Line d={geo.controller.chassis.groove} tone="faint" />
            <Line d={geo.controller.chassis.vents} tone="lo" />
            <Dots
              points={geo.controller.chassis.screws}
              size={0.65}
              tone="mid"
            />
            {geo.controller.pillars.map((pillar, i) => (
              <Solid key={i} paths={pillar} tone="mid" crease="faint" />
            ))}
            <Solid paths={geo.controller.head} tone="hi" crease="lo" />
            <Line d={geo.controller.headGroove} tone="faint" />
            <g
              ref={(el) => {
                lampRefs.current.controller = el;
              }}
              className="iso-sim-lamp"
              data-tone="neutral"
            >
              <Solid
                paths={geo.controller.chassis.lamp}
                tone="mid"
                crease="faint"
              />
            </g>
            <FaceText
              transform={geo.controller.labelTransform}
              size={6}
              tone="hi"
              anchor="middle"
            >
              CONTROLLER
            </FaceText>
          </g>

          {/* Station 4: Service Gear-Box */}
          <g>
            <Solid paths={geo.service.chassis.body} tone="hi" crease="lo" />
            <Line d={geo.service.chassis.seam} tone="faint" />
            <Solid paths={geo.service.chassis.cap} tone="hi" crease="faint" />
            <Line d={geo.service.chassis.groove} tone="faint" />
            <Line d={geo.service.chassis.vents} tone="lo" />
            <Dots points={geo.service.chassis.screws} size={0.65} tone="mid" />
            <Solid paths={geo.service.gauge.bezel} tone="mid" crease="faint" />
            <Solid paths={geo.service.gauge.face} tone="lo" crease="faint" />
            <Line d={geo.service.gauge.rim} tone="lo" />
            <Line d={geo.service.gauge.minorTicks} tone="faint" />
            <Line d={geo.service.gauge.majorTicks} tone="mid" />
            <Solid paths={geo.service.gauge.hub} tone="hi" crease="faint" />
            <Solid paths={geo.service.gearHub} tone="mid" crease="faint" />
            <Line d={geo.service.gearRing} tone="lo" />
            <g
              ref={(el) => {
                lampRefs.current.service = el;
              }}
              className="iso-sim-lamp"
              data-tone="neutral"
            >
              <Solid
                paths={geo.service.chassis.lamp}
                tone="mid"
                crease="faint"
              />
            </g>
            <FaceText
              transform={geo.service.labelTransform}
              size={6}
              tone="hi"
              anchor="middle"
            >
              SERVICE
            </FaceText>
          </g>

          {/* Station 5: Database Vault */}
          <g>
            <Solid paths={geo.database.cabinet} tone="hi" crease="lo" />
            <Line d={geo.database.drawerSeams} tone="lo" />
            <Line d={geo.database.drawerFrames} tone="faint" />
            <Line d={geo.database.drawerHandles} tone="mid" />
            <Solid paths={geo.database.cap} tone="hi" crease="faint" />
            <Line d={geo.database.vents} tone="lo" />
            <Dots points={geo.database.screws} size={0.65} tone="mid" />
            <g
              ref={(el) => {
                lampRefs.current.database = el;
              }}
              className="iso-sim-lamp"
              data-tone="neutral"
            >
              <Solid paths={geo.database.lamp} tone="mid" crease="faint" />
            </g>
            <FaceText
              transform={geo.database.labelTransform}
              size={6}
              tone="hi"
              anchor="middle"
            >
              DATABASE
            </FaceText>
          </g>
        </g>

        {/* 5. Ref-driven 3D Pucks sliding along the raised rail */}
        {PUCK_ORDER.map((id) => {
          const p = state.packets[id];
          if (!p) return null;
          const [lx, ly] = geo.puckLabelPos;
          const pillW = Math.max(46, p.label.length * 6.5 + 14);
          return (
            <g
              key={id}
              ref={(el) => {
                puckRefs.current[id] = el;
              }}
              className="iso-sim-puck"
              data-tone={p.tone}
              opacity={0}
            >
              <path className="iso-halo" d={geo.puck.halo} />
              <Solid paths={geo.puck.box} tone="hi" crease="faint" />
              <Line d={geo.puck.stripe} tone="mid" />
              <Line d={geo.puck.label} tone="faint" />
              <g transform={`translate(${lx} ${ly - 6})`}>
                <rect
                  x={-pillW / 2}
                  y={-10}
                  width={pillW}
                  height={18}
                  rx={4}
                  className={styles.panel}
                />
                <text
                  x={0}
                  y={3}
                  textAnchor="middle"
                  className={styles.code}
                  data-tone={p.tone}
                >
                  {p.label}
                </text>
              </g>
            </g>
          );
        })}

        {/* 6. Response Readout Card (wired to Shopping App Terminal) */}
        <g
          ref={responseRef}
          opacity={0}
          style={{
            transition: sim.reduceMotion
              ? "none"
              : "opacity var(--duration-ui) var(--ease-out)",
          }}
        >
          <Wire
            from={[118, 80]}
            to={geo.clientWireAnchor}
            via={[[118, geo.clientWireAnchor[1]]]}
            tone={response.tone === "success" ? "green" : "red"}
            ends="both"
          />
          <rect
            x={16}
            y={14}
            width={204}
            height={66}
            rx={6}
            className={styles.panel}
          />
          <text x={26} y={32} className={styles.heading}>
            Response
          </text>
          <text
            x={26}
            y={50}
            className={styles.code}
            data-tone={response.tone}
            data-strong=""
          >
            {response.status}
          </text>
          <text x={26} y={68} className={styles.code}>
            {response.body}
          </text>
        </g>
      </IsoSimulationStage>
    </SimulationFrame>
  );
}
