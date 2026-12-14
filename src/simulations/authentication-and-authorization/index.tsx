import { iso } from "@/components/analogy/iso/iso-kit";
import * as React from "react";
import { useMemo, useRef, useState } from "react";
import {
  Dots,
  FaceText,
  Line,
  Solid,
} from "@/components/analogy/iso/react/draw";
import { BreakItButton, OptionGroup } from "@/components/simulation/controls";
import {
  IsoSimulationStage,
  easeInOut,
  moveGroupTo,
  samplePath3,
  useStageCamera,
  useStepAnimation,
} from "@/components/simulation/IsoSimulationStage";
import { GuidedStage, StepDetails } from "@/components/simulation/GuidedStage";
import {
  SimulationFrame,
  type Focus,
} from "@/components/simulation/SimulationFrame";
import {
  useSimulation,
  type Step,
  type Tone,
} from "@/components/simulation/useSimulation";
import {
  AUTHN_ART,
  AUTHZ_ART,
  BASE_ART,
  BOOKS_ART,
  BROWSER_ART,
  DECK_ART,
  HEIGHT,
  LOGIN_ART,
  P,
  PUCK_ART,
  PUCK_ORIGIN,
  PUCK_TEXT_AT,
  STATIONS,
  STORE_ART,
  TRACKS,
  WIDTH,
  type LinkId,
  type StationId,
} from "./geometry";

const SESSION_ID = "a81f…";
const SIGNATURE = "7Fk2…";
const FORGED_SIGNATURE = "Q9xa…";

const TRIP = 1200;
const HOP = 700;
const ONWARD = 1100;
const CHECK = 500;

type Mode = "session" | "jwt";
type Broken = "none" | "expired" | "role" | "tamper";
type Method = "GET" | "DELETE";
type NodeId = "login" | "store" | "authn" | "authz" | "books";
type Span = readonly [number, number];

type PacketState = {
  label: string;
  tone: Tone;
  path: StationId[];
  visible: boolean;
  span: Span;
};

type State = {
  packets: Record<string, PacketState>;
  activeLinks: LinkId[];
  tones: Record<NodeId, Tone>;
  loginDim: boolean;
  clock: string;
  savedHeader: string;
  savedLines: { text: string; tone?: Tone }[];
  screen: { text: string; tone: Tone };
  passwordOk: boolean;
  storeNoteTop?: { text: string; tone: Tone };
  storeNoteBot?: { text: string; tone: Tone };
  authnNote?: { text: string; tone: Tone };
  authzNote?: { text: string; tone: Tone };
  booksNote?: { text: string; tone: Tone };
};

const LOGIN_LINKS: LinkId[] = ["browser-login", "login-store"];
const INSIDE_STATIONS: StationId[] = [
  "browserTop",
  "browserBot",
  "login",
  "store",
  "authn",
  "authz",
  "books",
];

function mkPacket(
  label: string,
  at: StationId,
  tone: Tone = "active",
): PacketState {
  return { label, tone, path: [at], visible: false, span: [0, 1] };
}

function settle(state: State): State {
  const packets: Record<string, PacketState> = {};
  for (const [id, p] of Object.entries(state.packets)) {
    const at = p.path[p.path.length - 1];
    const inside = INSIDE_STATIONS.includes(at);
    packets[id] = {
      ...p,
      path: [at],
      visible: p.visible && !inside,
      span: [0, 1],
    };
  }
  return {
    ...state,
    packets,
    tones: { ...state.tones },
    savedLines: state.savedLines.map((l) => ({ ...l })),
    activeLinks: [],
  };
}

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

type Add = ReturnType<typeof storyFrom>["add"];

function send(state: State, id: string, to: StationId[], span: Span = [0, 1]) {
  const p = state.packets[id];
  p.path = [...p.path, ...to];
  p.visible = true;
  p.span = span;
}

function baseScene({
  mode,
  loggedIn,
  clock,
  method,
  screen,
  response,
  lookup,
}: {
  mode: Mode;
  loggedIn: boolean;
  clock: string;
  method: Method;
  screen: { text: string; tone: Tone };
  response: { label: string; tone: Tone; from: StationId };
  lookup?: [string, Tone];
}): State {
  const session = mode === "session";
  const token = session ? "cookie" : "JWT";
  const packets: Record<string, PacketState> = {
    login: mkPacket("POST", "browserTop"),
    loginReply: mkPacket("200", "login", "success"),
    request: mkPacket(`${method}`, "browserBot"),
    response: mkPacket(response.label, response.from, response.tone),
  };
  if (session) {
    const [answer, tone] = lookup ?? ["Sam", "active"];
    packets.write = mkPacket(SESSION_ID, "login");
    packets.lookup = mkPacket(SESSION_ID, "authn");
    packets.answer = mkPacket(answer, "store", tone);
  }

  const savedLines = !loggedIn
    ? [{ text: "Nothing yet" }]
    : session
      ? [{ text: `session=${SESSION_ID}` }]
      : [
          { text: "user: sam" },
          { text: "role: member" },
          { text: "exp: 11:00" },
          { text: `sig: ${SIGNATURE}` },
        ];

  return {
    packets,
    activeLinks: [],
    tones: {
      login: "neutral",
      store: "neutral",
      authn: "neutral",
      authz: "neutral",
      books: "neutral",
    },
    loginDim: loggedIn,
    clock,
    savedHeader: loggedIn ? `Saved: ${token}` : "Saved:",
    savedLines,
    screen,
    passwordOk: false,
    storeNoteTop: session
      ? {
          text: loggedIn ? `${SESSION_ID} → Sam, 11:00` : "No sessions yet",
          tone: "neutral",
        }
      : undefined,
  };
}

function sendRequest(add: Add, caption: string) {
  add({ caption, duration: TRIP, tone: "active" }, (s) => {
    send(s, "request", ["authn"]);
    s.activeLinks = ["browser-authn"];
  });
}

function checkWho(add: Add, mode: Mode, caption: string) {
  if (mode === "session") {
    add({ caption, duration: 2 * HOP, tone: "active" }, (s) => {
      s.tones.authn = "active";
      s.tones.store = "active";
      send(s, "lookup", ["store"], [0, 0.5]);
      send(s, "answer", ["authn"], [0.5, 1]);
      s.activeLinks = ["store-authn"];
    });
    return;
  }
  add({ caption, duration: CHECK, tone: "active" }, (s) => {
    s.tones.authn = "active";
    s.tones.store = "active";
    s.storeNoteTop = { text: `Expected: ${SIGNATURE}`, tone: "success" };
    s.storeNoteBot = { text: `On token: ${SIGNATURE}`, tone: "success" };
    s.activeLinks = ["store-authn"];
  });
}

function passWho(add: Add, caption: string) {
  add({ caption, duration: ONWARD, tone: "success" }, (s) => {
    s.tones.authn = "success";
    s.tones.store = "neutral";
    s.authnNote = { text: "Sam, member ✓", tone: "success" };
    send(s, "request", ["authz"], [0.25, 1]);
    s.activeLinks = ["authn-authz"];
  });
}

function normalStory(mode: Mode): Step<State>[] {
  const session = mode === "session";
  const { steps, add } = storyFrom(
    session
      ? "Sam logs in to a library app that uses a session cookie. Press Play to see how the server knows who he is and what he may do."
      : "Sam logs in to a library app that uses a JWT. Press Play to see how the server knows who he is and what he may do.",
    baseScene({
      mode,
      loggedIn: false,
      clock: "10:00",
      method: "GET",
      screen: { text: "Log-in form", tone: "neutral" },
      response: { label: "200", tone: "success", from: "books" },
    }),
  );

  add(
    {
      caption:
        "Sam types his email and password, and the browser sends them to the server in a POST to /login.",
      duration: TRIP,
      tone: "active",
    },
    (s) => {
      send(s, "login", ["login"]);
      s.activeLinks = ["browser-login"];
    },
  );

  if (session) {
    add(
      {
        caption: `The password is right, so the server starts a session. It saves a random ID, ${SESSION_ID}, in the session store, next to Sam's name and role.`,
        duration: 2 * HOP,
        tone: "active",
      },
      (s) => {
        s.tones.login = "active";
        s.passwordOk = true;
        send(s, "write", ["store"], [0.3, 1]);
        s.storeNoteTop = {
          text: `${SESSION_ID} → Sam, 11:00`,
          tone: "active",
        };
        s.activeLinks = ["login-store"];
      },
    );
    add(
      {
        caption:
          "The server sends back a cookie holding only the session ID. The browser saves it and sends it with every request to this site.",
        duration: TRIP,
        tone: "success",
      },
      (s) => {
        s.tones.login = "neutral";
        send(s, "loginReply", ["browserTop"]);
        s.savedHeader = "Saved: cookie";
        s.savedLines = [{ text: `session=${SESSION_ID}` }];
        s.screen = { text: "Book list", tone: "neutral" };
        s.activeLinks = ["browser-login"];
      },
    );
  } else {
    add(
      {
        caption:
          "The password is right, so the server writes Sam's name, role and expiry time into a JWT. It signs it with a secret key only the server has.",
        duration: CHECK,
        tone: "active",
      },
      (s) => {
        s.tones.login = "active";
        s.tones.store = "active";
        s.passwordOk = true;
        s.storeNoteTop = { text: `Sig: ${SIGNATURE}`, tone: "active" };
        s.activeLinks = ["login-store"];
      },
    );
    add(
      {
        caption:
          "The server sends the JWT back and keeps no copy. The app saves it and sends it with every request to this site.",
        duration: TRIP,
        tone: "success",
      },
      (s) => {
        s.tones.login = "neutral";
        s.tones.store = "neutral";
        s.storeNoteTop = { text: `Sig: ${SIGNATURE}`, tone: "neutral" };
        send(s, "loginReply", ["browserTop"]);
        s.savedHeader = "Saved: JWT";
        s.savedLines = [
          { text: "user: sam" },
          { text: "role: member" },
          { text: "exp: 11:00" },
          { text: `sig: ${SIGNATURE}` },
        ];
        s.screen = { text: "Book list", tone: "neutral" };
        s.activeLinks = ["browser-login"];
      },
    );
  }

  add(
    {
      caption: session
        ? "Twenty minutes later, Sam opens book 42. The browser sends GET /books/42 and attaches the cookie by itself."
        : "Twenty minutes later, Sam opens book 42. The app sends GET /books/42 and puts the JWT in a header.",
      duration: TRIP,
      tone: "active",
    },
    (s) => {
      s.clock = "10:20";
      s.loginDim = true;
      send(s, "request", ["authn"]);
      s.activeLinks = ["browser-authn"];
    },
  );

  checkWho(
    add,
    mode,
    session
      ? `First, who is asking? The server looks up ${SESSION_ID} in the session store. It does this on every request.`
      : "First, who is asking? The server works out the signature again with its secret key. It matches the one on the token, so nobody changed it.",
  );

  passWho(
    add,
    session
      ? `The store says ${SESSION_ID} is Sam, a member. Now the server knows who is asking: that is authentication. The request moves on.`
      : "The token has not expired, so the server trusts what it says: Sam, a member. That is authentication, with no lookup. The request moves on.",
  );

  add(
    {
      caption:
        "Next, is Sam allowed? Any member may read a book, so the role check passes. That is authorization.",
      duration: ONWARD,
      tone: "success",
    },
    (s) => {
      s.tones.authz = "success";
      s.authzNote = { text: "Member may read ✓", tone: "success" };
      send(s, "request", ["books"], [0.25, 1]);
      s.activeLinks = ["authz-books"];
    },
  );

  add(
    {
      caption:
        "The route handler sends back 200 OK with book 42. On every request, the server runs both checks again.",
      duration: 1800,
      tone: "success",
    },
    (s) => {
      s.tones.books = "success";
      s.booksNote = { text: "Book 42 ✓", tone: "success" };
      send(s, "response", ["authz", "authn", "besideBrowser"], [0.15, 1]);
      s.screen = { text: "Book 42: Dracula", tone: "success" };
      s.activeLinks = ["authz-books", "authn-authz", "browser-authn"];
    },
  );

  return steps;
}

function expiredStory(mode: Mode): Step<State>[] {
  const session = mode === "session";
  const { steps, add } = storyFrom(
    session
      ? "Sam logged in at 10:00, and his session lasts one hour. It is now 11:15. Press Play to see what happens when he opens book 42."
      : "Sam logged in at 10:00, and his JWT expires after one hour. It is now 11:15. Press Play to see what happens when he opens book 42.",
    baseScene({
      mode,
      loggedIn: true,
      clock: "11:15",
      method: "GET",
      screen: { text: "Book list", tone: "neutral" },
      response: { label: "401", tone: "failure", from: "authn" },
      lookup: ["Expired", "failure"],
    }),
  );

  sendRequest(
    add,
    session
      ? "The browser sends GET /books/42 with the same cookie as before."
      : "The app sends GET /books/42 with the same JWT as before.",
  );

  checkWho(
    add,
    mode,
    session
      ? `First, who is asking? The server looks up ${SESSION_ID} in the session store.`
      : "First, who is asking? The server works out the signature again with its secret key. It matches, so nobody changed the token.",
  );

  add(
    {
      caption: session
        ? `The session expired at 11:00, so ${SESSION_ID} no longer counts. The server cannot tell who is asking, so authentication fails.`
        : "But the token says it expires at 11:00, and it is now 11:15. The server rejects it, so authentication fails.",
      duration: CHECK,
      tone: "failure",
    },
    (s) => {
      s.tones.authn = "failure";
      s.tones.store = "neutral";
      if (session && s.storeNoteTop) s.storeNoteTop.tone = "failure";
      if (!session && s.savedLines[2]) s.savedLines[2].tone = "failure";
      s.authnNote = {
        text: session ? "Session expired" : "Expired at 11:00",
        tone: "failure",
      };
    },
  );

  add(
    {
      caption: `The server answers 401 Unauthorized and never checks the role. The app sends Sam back to the log-in form to get a new ${session ? "session" : "JWT"}.`,
      duration: TRIP,
      tone: "failure",
    },
    (s) => {
      send(s, "response", ["besideBrowser"]);
      s.screen = { text: "Log-in form", tone: "failure" };
      s.activeLinks = ["browser-authn"];
    },
  );

  return steps;
}

function wrongRoleStory(mode: Mode): Step<State>[] {
  const session = mode === "session";
  const { steps, add } = storyFrom(
    "Sam is logged in as a member, and only admins may delete books. Press Play to see what happens when he tries to delete book 42.",
    baseScene({
      mode,
      loggedIn: true,
      clock: "10:20",
      method: "DELETE",
      screen: { text: "Book 42: Dracula", tone: "neutral" },
      response: { label: "403", tone: "failure", from: "authz" },
    }),
  );

  sendRequest(
    add,
    session
      ? "The browser sends DELETE /books/42, with Sam's cookie attached."
      : "The app sends DELETE /books/42, with Sam's JWT in a header.",
  );

  checkWho(
    add,
    mode,
    session
      ? `First, who is asking? The server looks up ${SESSION_ID} in the session store.`
      : "First, who is asking? The server works out the signature again with its secret key. It matches, so nobody changed the token.",
  );

  passWho(
    add,
    session
      ? `The store says ${SESSION_ID} is Sam, a member, and the session is still valid. Authentication passes, and the request moves on.`
      : "The token has not expired and says Sam, a member. Authentication passes, and the request moves on.",
  );

  add(
    {
      caption:
        "Next, is Sam allowed? Deleting a book needs the admin role, and Sam is a member. Authorization fails.",
      duration: CHECK,
      tone: "failure",
    },
    (s) => {
      s.tones.authz = "failure";
      s.authzNote = { text: "Admin only", tone: "failure" };
    },
  );

  add(
    {
      caption:
        "The server returns 403 Forbidden. Sam proved his identity, but his role does not allow deletion.",
      duration: 1400,
      tone: "failure",
    },
    (s) => {
      send(s, "response", ["authn", "besideBrowser"]);
      s.screen = { text: "Not allowed", tone: "failure" };
      s.activeLinks = ["authn-authz", "browser-authn"];
    },
  );

  return steps;
}

function tamperStory(): Step<State>[] {
  const { steps, add } = storyFrom(
    "Anyone can read what a JWT says. Sam's says role: member. Press Play to see what happens when he edits it to say admin.",
    baseScene({
      mode: "jwt",
      loggedIn: true,
      clock: "10:20",
      method: "DELETE",
      screen: { text: "Book 42: Dracula", tone: "neutral" },
      response: { label: "401", tone: "failure", from: "authn" },
    }),
  );

  add(
    {
      caption:
        "Sam changes role: member to role: admin in his saved JWT. The signature stays the same: a new one needs the server's secret key.",
      duration: CHECK,
      tone: "active",
    },
    (s) => {
      s.savedLines[1] = { text: "role: admin", tone: "failure" };
    },
  );

  sendRequest(
    add,
    "The app sends DELETE /books/42 with the edited JWT. Only admins may delete books, and the token now says Sam is one.",
  );

  add(
    {
      caption: `The server works out the signature again from what the token now says. It gets ${FORGED_SIGNATURE}, not the ${SIGNATURE} on the token, so someone changed it.`,
      duration: CHECK,
      tone: "failure",
    },
    (s) => {
      s.tones.authn = "failure";
      s.tones.store = "active";
      s.storeNoteTop = {
        text: `Expected: ${FORGED_SIGNATURE}`,
        tone: "failure",
      };
      s.storeNoteBot = { text: `On token: ${SIGNATURE}`, tone: "failure" };
      s.authnNote = { text: "Bad signature", tone: "failure" };
      s.activeLinks = ["store-authn"];
    },
  );

  add(
    {
      caption:
        "The server answers 401 Unauthorized and never checks the role. Anyone can read a JWT, but changing it breaks the signature.",
      duration: TRIP,
      tone: "failure",
    },
    (s) => {
      s.tones.store = "neutral";
      send(s, "response", ["besideBrowser"]);
      s.screen = { text: "Log-in form", tone: "failure" };
      s.activeLinks = ["browser-authn"];
    },
  );

  return steps;
}

function buildSteps(mode: Mode, broken: Broken): Step<State>[] {
  switch (broken) {
    case "none":
      return normalStory(mode);
    case "expired":
      return expiredStory(mode);
    case "role":
      return wrongRoleStory(mode);
    case "tamper":
      return tamperStory();
  }
}

function toneClass(tone?: Tone) {
  return tone && tone !== "neutral" ? "iso-sim-text" : undefined;
}

const STATIC_BASE = (
  <g>
    <path className="iso-halo" d={BASE_ART.halo} />
    {BASE_ART.feet.map((parts, i) => (
      <g key={i}>
        {parts.map((paths, part) => (
          <Solid
            key={part}
            paths={paths}
            tone={part ? "mid" : "lo"}
            crease="faint"
          />
        ))}
      </g>
    ))}
    <Solid paths={BASE_ART.slab} tone="mid" crease="faint" />
    <Line d={BASE_ART.groove} tone="lo" />
    <Line d={BASE_ART.screwRings} tone="lo" />
    <Dots points={BASE_ART.screws} size={0.5} tone="mid" />
    <Solid paths={BASE_ART.label} tone="lo" crease="none" />
    <Line d={BASE_ART.labelLine} tone="faint" />
    <Line d={BASE_ART.labelRule} tone="lo" free />
    <Dots points={BASE_ART.labelScrews} size={0.45} tone="mid" />
    <Solid paths={DECK_ART.slab} tone="lo" crease="faint" />
    <Line d={DECK_ART.groove} tone="faint" />
    <FaceText transform={DECK_ART.titleMatrix} size={6} tone="mid" anchor="end">
      LIBRARY API SERVER
    </FaceText>
  </g>
);

function accessView(state: State, session: boolean) {
  const { packets, tones, authnNote, authzNote } = state;
  const login = !state.loginDim;
  const credential = session ? "Session cookie" : "JWT";
  const response = packets.response.visible
    ? packets.response.label
    : packets.loginReply.visible
      ? "200"
      : "Waiting";
  const request = login ? "POST /login" : `${packets.request.label} /books/42`;
  const denied = tones.authn === "failure";
  const identity =
    authnNote?.text ?? (tones.authn === "active" ? "Checking" : "Waiting");
  const permission = denied ? "Skipped" : (authzNote?.text ?? "Waiting");
  const readings = login
    ? [
        {
          label: "Password",
          value: state.passwordOk ? "Accepted" : "Pending",
          tone: tones.login,
        },
        {
          label: credential,
          value: packets.loginReply.visible
            ? "Saved"
            : state.passwordOk
              ? "Created"
              : "Pending",
          tone: tones.store,
        },
      ]
    : [
        { label: "Identity", value: identity, tone: tones.authn },
        { label: "Permission", value: permission, tone: tones.authz },
      ];
  const focus: Focus = {
    heading: login
      ? "How will the server recognise Sam?"
      : "Who made this request?",
    cells: login
      ? [
          ["Browser", "Sam"],
          [
            "Server",
            state.passwordOk
              ? session
                ? "Creates session"
                : "Signs JWT"
              : "Check password",
          ],
          ["App", packets.loginReply.visible ? credential : "Waiting"],
        ]
      : [
          ["Credential", credential],
          ["Check", session ? "Session lookup" : "JWT signature"],
          ["Identity", identity],
        ],
  };
  if (state.savedLines.some((line) => line.tone === "failure") && !authnNote) {
    focus.heading = "The role changed but the signature stayed the same";
    focus.cells = [
      ["Original role", "member"],
      ["Edited role", "admin"],
      ["Signature", SIGNATURE],
    ];
  }
  if (authnNote) {
    focus.heading = denied
      ? "Identity check failed"
      : packets.request.label === "DELETE"
        ? "Can Sam delete book 42?"
        : "Can Sam read book 42?";
    focus.cells = denied
      ? [
          ["Credential", credential],
          ["Problem", identity],
          ["Next step", "Log in again"],
        ]
      : [
          ["Sam’s role", "Member"],
          [
            "Required role",
            packets.request.label === "DELETE" ? "Admin" : "Member",
          ],
          [
            "Result",
            authzNote
              ? tones.authz === "success"
                ? "Allowed"
                : "Denied"
              : "Checking",
          ],
        ];
  }
  if (packets.response.visible) {
    focus.heading =
      response === "401"
        ? "401 · Log in again"
        : response === "403"
          ? "403 · Sam needs permission"
          : "200 · The app receives the book";
    focus.cells = [
      ["Request", request],
      ["Response", response],
      ["App", state.screen.text],
    ];
  }
  const rows: [string, string][] = [
    ["Time", state.clock],
    ["Saved in app", state.savedLines.map((line) => line.text).join(" · ")],
    [
      session ? "Session store" : "Signature",
      [state.storeNoteTop?.text, state.storeNoteBot?.text]
        .filter(Boolean)
        .join(" · ") || "Waiting",
    ],
    ["Identity", identity],
    ["Permission", permission],
    ["Book", state.booksNote?.text ?? "Not accessed"],
    ["App", state.screen.text],
  ];
  return {
    request,
    response,
    readings,
    focus,
    rows,
    activity: login
      ? "Log in"
      : packets.response.visible
        ? "Reply to app"
        : denied || !authnNote
          ? "Authentication"
          : "Authorization",
  };
}

export default function AuthenticationAndAuthorization() {
  const [mode, setMode] = useState<Mode>("session");
  const [broken, setBroken] = useState<Broken>("none");
  const steps = useMemo(() => buildSteps(mode, broken), [mode, broken]);
  const sim = useSimulation(steps);
  const { state, move } = sim;
  const durationSec = typeof move.duration === "number" ? move.duration : 0;
  const { cameraRef, look } = useStageCamera(
    WIDTH,
    HEIGHT,
    durationSec === 0,
    8,
  );
  const session = mode === "session";

  const view = accessView(state, session);
  const puckRefs = useRef<Record<string, SVGGElement | null>>({});
  const stepKey = `${mode}:${broken}:${sim.index}`;

  useStepAnimation(stepKey, durationSec, (progress) => {
    const target: StationId =
      state.tones.authz !== "neutral"
        ? "authz"
        : state.tones.authn !== "neutral"
          ? "authn"
          : state.passwordOk
            ? "login"
            : "browserBot";
    let center = STATIONS[target];
    for (const [id, p] of Object.entries(state.packets)) {
      const el = puckRefs.current[id];
      if (!el) continue;
      if (!p.visible) {
        moveGroupTo(el, PUCK_ORIGIN, PUCK_ORIGIN, P, false);
        continue;
      }
      const [start, end] = p.span;
      const local =
        end > start
          ? Math.min(1, Math.max(0, (progress - start) / (end - start)))
          : 1;
      const pts = p.path.map((s) => STATIONS[s]);
      const pos = samplePath3(pts, easeInOut(local));
      if (progress >= start && progress <= end) center = pos;
      moveGroupTo(
        el,
        PUCK_ORIGIN,
        pos,
        P,
        progress >= start && progress <= end,
      );
    }
    const [x, y] = iso(center, P);
    look(sim.atStart ? null : [x, y - 22], 3);
  });

  const toggle = (next: Exclude<Broken, "none">) => {
    setBroken((current) => (current === next ? "none" : next));
    if (next === "tamper") setMode("jwt");
  };

  const chooseMode = (next: Mode) => {
    setMode(next);
    if (next === "session") {
      setBroken((current) => (current === "tamper" ? "none" : current));
    }
  };

  const trackTone = (id: LinkId) =>
    state.activeLinks.includes(id) ? "blue" : "lo";

  return (
    <SimulationFrame
      sim={sim}
      focus={(i) => accessView(steps[i].state, session).focus}
      chapter={session ? "Session cookie" : "JWT"}
      meter={state.clock}
      panel={<StepDetails rows={view.rows} />}
      detailsLabel="Credential and access checks"
      title="Log in to a library app, then make a request"
      options={
        <OptionGroup
          label="Stay logged in with"
          value={mode}
          options={[
            { value: "session", label: "Session cookie" },
            { value: "jwt", label: "JWT" },
          ]}
          onChange={chooseMode}
        />
      }
      breakIt={
        <>
          <BreakItButton
            active={broken === "expired"}
            onClick={() => toggle("expired")}
          >
            Expired token
          </BreakItButton>
          <BreakItButton
            active={broken === "role"}
            onClick={() => toggle("role")}
          >
            Wrong role
          </BreakItButton>
          <BreakItButton
            active={broken === "tamper"}
            onClick={() => toggle("tamper")}
          >
            Tampered JWT
          </BreakItButton>
        </>
      }
    >
      <GuidedStage
        request={view.request}
        response={view.response}
        readings={view.readings}
        activity={view.activity}
      >
        <IsoSimulationStage
          cameraRef={cameraRef}
          width={WIDTH}
          height={HEIGHT}
          label="An isometric identity and access gate bench showing Sam's browser, login station, session store or secret key, authentication gate, authorization gate, and books vault."
        >
          {STATIC_BASE}

          {(Object.keys(TRACKS) as LinkId[]).map((id) => (
            <g
              key={id}
              className={
                state.loginDim && LOGIN_LINKS.includes(id)
                  ? "iso-sim-dim"
                  : "iso-sim-live"
              }
            >
              <Line d={TRACKS[id].ties} tone="faint" />
              <Line d={TRACKS[id].railA} tone={trackTone(id)} />
              <Line d={TRACKS[id].railB} tone={trackTone(id)} />
            </g>
          ))}

          <g className={state.loginDim ? "iso-sim-dim" : "iso-sim-live"}>
            <Solid
              paths={LOGIN_ART.body}
              tone="mid"
              crease="faint"
              inner={<Line d={LOGIN_ART.seam} tone="faint" />}
            />
            <Solid paths={LOGIN_ART.cap} tone="mid" crease="faint" />
            <Line d={LOGIN_ART.groove} tone="faint" />
            <Line d={LOGIN_ART.vents} tone="faint" />
            <Dots points={LOGIN_ART.screws} size={0.45} tone="mid" />
            <g className="iso-sim-lamp" data-tone={state.tones.login}>
              <Solid paths={LOGIN_ART.lamp} tone="hi" crease="none" />
            </g>
            <FaceText transform={LOGIN_ART.labelAt} size={6.5} tone="hi">
              Log in
            </FaceText>
            <FaceText transform={LOGIN_ART.subAt} size={5} tone="mid">
              POST /login
            </FaceText>
            {state.passwordOk && (
              <text
                className="iso-face-text iso-sim-text"
                data-tone="success"
                transform={LOGIN_ART.noteAt}
                fontSize={6}
              >
                Password ✓
              </text>
            )}
          </g>

          <g>
            <Solid
              paths={STORE_ART.body}
              tone="mid"
              crease="faint"
              inner={<Line d={STORE_ART.seam} tone="faint" />}
            />
            <Solid paths={STORE_ART.cap} tone="mid" crease="faint" />
            <Line d={STORE_ART.groove} tone="faint" />
            <Solid paths={STORE_ART.dial} tone="hi" crease="faint" />
            <Dots points={STORE_ART.screws} size={0.45} tone="mid" />
            <g className="iso-sim-lamp" data-tone={state.tones.store}>
              <Solid paths={STORE_ART.lamp} tone="hi" crease="none" />
            </g>
            <FaceText transform={STORE_ART.labelAt} size={6} tone="hi">
              {session ? "Session store" : "Secret key"}
            </FaceText>
            <FaceText transform={STORE_ART.subAt} size={4.8} tone="mid">
              {session ? "ID → user" : "server secret"}
            </FaceText>
            {state.storeNoteTop && (
              <text
                className={`iso-face-text ${toneClass(state.storeNoteTop.tone) ?? ""}`}
                data-tone={state.storeNoteTop.tone}
                transform={STORE_ART.noteTopAt}
                fontSize={5.8}
              >
                {state.storeNoteTop.text}
              </text>
            )}
            {state.storeNoteBot && (
              <text
                className={`iso-face-text ${toneClass(state.storeNoteBot.tone) ?? ""}`}
                data-tone={state.storeNoteBot.tone}
                transform={STORE_ART.noteBotAt}
                fontSize={5.8}
              >
                {state.storeNoteBot.text}
              </text>
            )}
          </g>

          <g>
            <Solid paths={AUTHN_ART.body} tone="mid" crease="faint" />
            <Solid paths={AUTHN_ART.cap} tone="mid" crease="faint" />
            <Solid paths={AUTHN_ART.postBack} tone="mid" crease="faint" />
            <FaceText transform={AUTHN_ART.labelAt} size={6} tone="hi">
              Who are you?
            </FaceText>
            <FaceText transform={AUTHN_ART.subAt} size={4.8} tone="mid">
              authentication
            </FaceText>

            <Solid paths={AUTHZ_ART.body} tone="mid" crease="faint" />
            <Solid paths={AUTHZ_ART.cap} tone="mid" crease="faint" />
            <Solid paths={AUTHZ_ART.postBack} tone="mid" crease="faint" />
            <FaceText transform={AUTHZ_ART.labelAt} size={6} tone="hi">
              Allowed?
            </FaceText>
            <FaceText transform={AUTHZ_ART.subAt} size={4.8} tone="mid">
              authorization
            </FaceText>

            <Solid
              paths={BOOKS_ART.body}
              tone="mid"
              crease="faint"
              inner={<Line d={BOOKS_ART.drawers} tone="lo" />}
            />
            <Solid paths={BOOKS_ART.cap} tone="mid" crease="faint" />
            <Line d={BOOKS_ART.groove} tone="faint" />
            <Dots points={BOOKS_ART.screws} size={0.45} tone="mid" />
            <g className="iso-sim-lamp" data-tone={state.tones.books}>
              <Solid paths={BOOKS_ART.lamp} tone="hi" crease="none" />
            </g>
            <FaceText transform={BOOKS_ART.labelAt} size={6.5} tone="hi">
              Books
            </FaceText>
            <FaceText transform={BOOKS_ART.subAt} size={4.8} tone="mid">
              route handler
            </FaceText>
            {state.booksNote && (
              <text
                className={`iso-face-text ${toneClass(state.booksNote.tone) ?? ""}`}
                data-tone={state.booksNote.tone}
                transform={BOOKS_ART.noteAt}
                fontSize={6}
              >
                {state.booksNote.text}
              </text>
            )}
          </g>

          {Object.entries(state.packets).map(([id, p]) => (
            <g
              key={id}
              ref={(el) => {
                puckRefs.current[id] = el;
              }}
              className="iso-sim-puck"
              data-tone={p.tone}
              opacity={0}
            >
              <path className="iso-halo" d={PUCK_ART.halo} />
              <Solid paths={PUCK_ART.box} tone="hi" crease="faint" />
              <Line d={PUCK_ART.label} tone="faint" />
              <FaceText
                transform={PUCK_TEXT_AT}
                size={5.2}
                tone="hi"
                anchor="middle"
              >
                {p.label}
              </FaceText>
            </g>
          ))}

          <g>
            <Solid paths={AUTHN_ART.beam} tone="hi" crease="faint" />
            <Solid paths={AUTHN_ART.postFront} tone="mid" crease="faint" />
            <g className="iso-sim-lamp" data-tone={state.tones.authn}>
              <Solid paths={AUTHN_ART.lamp} tone="hi" crease="none" />
            </g>
            {state.authnNote && (
              <text
                className={`iso-face-text ${toneClass(state.authnNote.tone) ?? ""}`}
                data-tone={state.authnNote.tone}
                transform={AUTHN_ART.noteAt}
                fontSize={5.8}
              >
                {state.authnNote.text}
              </text>
            )}

            <Solid paths={AUTHZ_ART.beam} tone="hi" crease="faint" />
            <Solid paths={AUTHZ_ART.postFront} tone="mid" crease="faint" />
            <g className="iso-sim-lamp" data-tone={state.tones.authz}>
              <Solid paths={AUTHZ_ART.lamp} tone="hi" crease="none" />
            </g>
            {state.authzNote && (
              <text
                className={`iso-face-text ${toneClass(state.authzNote.tone) ?? ""}`}
                data-tone={state.authzNote.tone}
                transform={AUTHZ_ART.noteAt}
                fontSize={5.8}
              >
                {state.authzNote.text}
              </text>
            )}
          </g>

          <g>
            <Solid paths={BROWSER_ART.body} tone="mid" crease="faint" />
            <Solid paths={BROWSER_ART.bezel} tone="hi" crease="faint" />
            <Line d={BROWSER_ART.groove} tone="faint" />
            <Line d={BROWSER_ART.divider1} tone="faint" />
            <Line d={BROWSER_ART.divider2} tone="faint" />
            <Dots points={BROWSER_ART.screws} size={0.5} tone="mid" />
            <FaceText transform={BROWSER_ART.titleAt} size={7} tone="hi">
              {"Sam's browser"}
            </FaceText>
            <FaceText transform={BROWSER_ART.clockAt} size={5.8} tone="mid">
              {`Time: ${state.clock}`}
            </FaceText>
            <FaceText
              transform={BROWSER_ART.savedHeaderAt}
              size={5.8}
              tone="hi"
            >
              {state.savedHeader}
            </FaceText>
            {state.savedLines.map((line, i) => (
              <text
                key={`${i}-${line.text}`}
                className={`iso-face-text ${toneClass(line.tone) ?? ""}`}
                data-tone={line.tone ?? "mid"}
                transform={BROWSER_ART.savedLinesAt[i]}
                fontSize={5.4}
              >
                {line.text}
              </text>
            ))}
            <FaceText
              transform={BROWSER_ART.screenHeaderAt}
              size={5.5}
              tone="mid"
            >
              On screen
            </FaceText>
            <text
              className={`iso-face-text ${toneClass(state.screen.tone) ?? ""}`}
              data-tone={state.screen.tone}
              transform={BROWSER_ART.screenValAt}
              fontSize={6.2}
            >
              {state.screen.text}
            </text>
          </g>
        </IsoSimulationStage>
      </GuidedStage>
    </SimulationFrame>
  );
}
