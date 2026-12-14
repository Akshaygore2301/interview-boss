import { useMemo, useRef, useState } from "react";
import { iso, type Point3 } from "@/components/analogy/iso/iso-kit";
import { Dots, FaceText, Line, Solid } from "@/components/analogy/iso/react/draw";
import { BreakItButton, OptionGroup } from "@/components/simulation/controls";
import {
  IsoSimulationStage,
  easeInOut,
  easeOut,
  lerp,
  moveGroupTo,
  samplePath3,
  useStageCamera,
  useStepAnimation,
} from "@/components/simulation/IsoSimulationStage";
import { SimulationFrame, type Focus } from "@/components/simulation/SimulationFrame";
import {
  StoryPanel,
  type ItemState,
  type StoryCard,
  type StoryData,
  type StoryMeter,
} from "@/components/simulation/StoryPanel";
import {
  useSimulation,
  type Step,
  type Tone,
} from "@/components/simulation/useSimulation";
import {
  BASE_ART,
  BROWSER_ART,
  BROWSER_DOCK_X,
  BROWSER_NOTE_ART,
  BROWSER_PORT_X,
  BROWSER_TEXT,
  EAVES_ART,
  EAVES_SCREEN_ART,
  LANE_Y,
  PROJECTION,
  PUCK_ART,
  PUCK_LABEL_AT,
  RAIL_Z,
  SERVER_ART,
  SERVER_DOCK_X,
  SERVER_EXTRA_SEAMS,
  SERVER_PORT_X,
  SERVER_TEXT,
  STATUS_PLAQUE_ART,
  TAP_ART,
  TAP_END,
  TAP_START,
  TRACK_ART,
  TRAPDOOR_ART,
  TRAPDOOR_X,
  VIEW_H,
  VIEW_W,
  WIFI_ART,
  WIFI_X,
} from "./geometry";

type LinkId = "browser-wifi" | "wifi-server" | "wifi-eavesdropper";
const ACROSS: LinkId[] = ["browser-wifi", "wifi-server"];
/** Traffic crossing the Wi-Fi while the eavesdropper copies it. */
const TAPPED: LinkId[] = [...ACROSS, "wifi-eavesdropper"];

/** One trip between browser and server, through the Wi-Fi, in ms at 1x. */
const TRIP = 1300;
/** Numbered packets move at one steady speed, in bench units per ms, so they never bunch up. */
const PACKET_SPEED = 0.086;
/** The gap between numbered packets leaving the server, in ms. */
const STAGGER = 240;
/** The gap between frames in a train, as a share of one trip. */
const FRAME_GAP = 0.1;
/** One round trip from New York to London over fibre, as the Lesson uses. */
const RTT_MS = 56;

const SERVER_IP = "203.0.113.10";
const BROWSER_IP = "192.168.1.5";
const CIPHERS = "AES-128-GCM, AES-256-GCM, ChaCha20";

const PAGE_FILES = ["index.html", "app.css", "app.js", "logo.png"] as const;
const SUB_FILES = [
  { name: "app.css", short: "css" },
  { name: "app.js", short: "js" },
  { name: "logo.png", short: "png" },
] as const;

/** Puck slots on the stage. One connection uses the center lane only. */
const PUCKS = 6;
const CENTER = 1;

type Lane = 0 | 1 | 2;
type Span = readonly [number, number];

interface PuckPhase {
  label: string;
  tone: Tone;
  path: Point3[];
  span: Span;
  stayAtEnd?: boolean;
  dropAtEnd?: boolean;
  /** Move at a steady speed, for packets that travel in a train. */
  linear?: boolean;
}

interface PuckSlot {
  parked?: { at: Point3; label: string; tone: Tone };
  phases: PuckPhase[];
}

interface TimedNote {
  text: string;
  tone: Tone;
  at: number;
}

interface EavesScreenState {
  line1: string;
  line2: string;
  tone: Tone;
  revealAt: number;
  fallbackLine1: string;
  fallbackLine2: string;
}

/** Where the stage camera looks: one puck, all of them, or a fixed spot. */
interface Camera {
  zoom: number;
  follow?: number | "all";
  at?: Point3;
}

interface State {
  camera?: Camera;
  story: StoryData;
  pucks: PuckSlot[];
  tapPuck?: PuckPhase;
  activeLinks: LinkId[];
  browserTone: Tone;
  serverTone: Tone;
  eavesdropperTone: Tone;
  eavesdropperDim: boolean;
  connectionNote?: TimedNote;
  securityNote?: TimedNote;
  dropAlert?: { text: string; at: number };
  browserNote?: TimedNote;
  eavesScreen: EavesScreenState;
}

type Version = "1.1" | "2" | "3";
type Transport = "tcp" | "quic" | "udp";
type Broken = "none" | "drop" | "no-tls";
type Story =
  | "http1"
  | "http2"
  | "http3"
  | "drop-tcp"
  | "drop-quic"
  | "drop-udp"
  | "no-tls";

const PAGE_CHAPTERS = ["Connect", "Secure", "Request", "Fetch files"];
const QUIC_CHAPTERS = ["Connect + secure", "Request", "Fetch files"];
const DROP_CHAPTERS = ["Lose", "Notice", "Recover"];
const UDP_CHAPTERS = ["Lose", "Notice"];
const PLAIN_CHAPTERS = ["Log in", "Sniff", "Reply"];

const CHAPTERS: Record<Story, string[]> = {
  http1: PAGE_CHAPTERS,
  http2: PAGE_CHAPTERS,
  http3: QUIC_CHAPTERS,
  "drop-tcp": DROP_CHAPTERS,
  "drop-quic": DROP_CHAPTERS,
  "drop-udp": UDP_CHAPTERS,
  "no-tls": PLAIN_CHAPTERS,
};

/** The whole track, slightly closer: both ends stay in view while packets travel. */
const TRACK_CAM: Camera = { zoom: 1.3, at: [WIFI_X, 74, RAIL_Z] };
const BROWSER_CAM: Camera = { zoom: 1.9, at: [BROWSER_DOCK_X, 60, RAIL_Z] };
const EAVES_CAM: Camera = { zoom: 1.9, at: TAP_END };

function lanePt(x: number, lane: Lane = CENTER, z = RAIL_Z): Point3 {
  return [x, LANE_Y[lane], z];
}

const TO_SERVER: Point3[] = [
  lanePt(BROWSER_PORT_X),
  lanePt(WIFI_X),
  lanePt(SERVER_PORT_X),
];
const TO_BROWSER: Point3[] = [...TO_SERVER].reverse();

/** A numbered packet's way from a server dock, along the center lane, to a browser dock. */
function dockToDock(lane: Lane): Point3[] {
  return [
    lanePt(SERVER_DOCK_X, lane),
    lanePt(SERVER_DOCK_X - 18),
    lanePt(WIFI_X),
    lanePt(BROWSER_DOCK_X + 18),
    lanePt(BROWSER_DOCK_X, lane),
  ];
}

function pathLength(points: Point3[]) {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += Math.hypot(
      points[i][0] - points[i - 1][0],
      points[i][1] - points[i - 1][1],
      points[i][2] - points[i - 1][2],
    );
  }
  return total;
}

function emptyPucks(): PuckSlot[] {
  return Array.from({ length: PUCKS }, () => ({ phases: [] }));
}

const roundTrips = (n: number): StoryMeter => ({
  label: "Round trips",
  value: String(n),
  detail: `≈ ${n * RTT_MS} ms`,
});

const noWire = (): StoryCard => ({
  kind: "rows",
  title: "On the wire",
  rows: [],
  empty: "Nothing in flight",
});

const wire = (
  rows: [string, string][],
  tone?: "failure" | "success",
): StoryCard => ({ kind: "rows", title: "On the wire", rows, tone });

const checklist = (
  title: string,
  items: [string, ItemState, string?][],
): StoryCard => ({
  kind: "checklist",
  title,
  items: items.map(([label, state, note]) => ({ label, state, note })),
});

const tcpConnection = (tcp: ItemState, tls: ItemState, http: ItemState) =>
  checklist("Connection", [
    ["TCP handshake", tcp],
    ["TLS handshake", tls],
    ["HTTP request", http],
  ]);

const quicConnection = (handshake: ItemState, http: ItemState) =>
  checklist("Connection", [
    ["QUIC + TLS handshake", handshake],
    ["HTTP request", http],
  ]);

const pageFiles = (states: ItemState[]) =>
  checklist(
    "Page files",
    PAGE_FILES.map((name, i) => [name, states[i] ?? "idle"]),
  );

const sees = (text: string, tone?: Tone): StoryCard => ({
  kind: "text",
  title: "Eavesdropper sees",
  text,
  tone,
});

const screenOf = (line1: string, line2: string): EavesScreenState => ({
  line1,
  line2,
  tone: "neutral",
  revealAt: 0,
  fallbackLine1: line1,
  fallbackLine2: line2,
});

/** Carry everything that stays put into the next step; moving things start fresh. */
function settleState(prev: State): State {
  const pucks = prev.pucks.map<PuckSlot>((slot) => {
    const last = slot.phases[slot.phases.length - 1];
    if (last) {
      return last.stayAtEnd && !last.dropAtEnd
        ? {
            parked: {
              at: last.path[last.path.length - 1],
              label: last.label,
              tone: last.tone,
            },
            phases: [],
          }
        : { phases: [] };
    }
    return slot.parked
      ? { parked: { ...slot.parked }, phases: [] }
      : { phases: [] };
  });

  return {
    ...prev,
    camera: undefined,
    pucks,
    tapPuck: undefined,
    activeLinks: [],
    connectionNote: prev.connectionNote
      ? { ...prev.connectionNote, at: 0 }
      : undefined,
    securityNote: prev.securityNote
      ? { ...prev.securityNote, at: 0 }
      : undefined,
    dropAlert: prev.dropAlert ? { ...prev.dropAlert, at: 0 } : undefined,
    browserNote: prev.browserNote ? { ...prev.browserNote, at: 0 } : undefined,
    eavesScreen: {
      ...prev.eavesScreen,
      revealAt: 0,
      fallbackLine1: prev.eavesScreen.line1,
      fallbackLine2: prev.eavesScreen.line2,
    },
  };
}

function storyFrom(caption: string, ready: State) {
  const steps: Step<State>[] = [{ caption, state: ready }];
  const add = (
    step: Omit<Step<State>, "state">,
    change: (state: State) => void,
  ) => {
    const next = settleState(steps[steps.length - 1].state);
    change(next);
    steps.push({ ...step, state: next });
  };
  return { steps, add };
}

/** One message from one end to the other on the center lane. */
function send(s: State, label: string, path: Point3[], tone: Tone = "active") {
  s.pucks[0].phases = [{ label, tone, path, span: [0, 1] }];
}

/** A request and its reply in one step: out in the first half, back in the second. */
function askAndAnswer(s: State, ask: string, answer: string) {
  s.pucks[0].phases = [
    { label: ask, tone: "active", path: TO_SERVER, span: [0, 0.5] },
    { label: answer, tone: "success", path: TO_BROWSER, span: [0.5, 1] },
  ];
}

/** The eavesdropper copies the packet as it crosses the Wi-Fi, then reads the copy. */
function tap(s: State, label: string, line1: string, line2: string) {
  s.tapPuck = {
    label,
    tone: "active",
    path: [TAP_START, TAP_END],
    span: [0.5, 1],
  };
  s.eavesScreen = { ...s.eavesScreen, line1, line2, revealAt: 1 };
}

/**
 * Three requests leave as a train of frames, one per stream. The server
 * answers once the last one lands, with two frames per stream, mixed
 * together on the same lane. The step lasts MULTIPLEX_TRIPS.
 */
const REPLY_AT = 1 + 2 * FRAME_GAP + 0.05;
const MULTIPLEX_TRIPS = REPLY_AT + 1 + 5 * FRAME_GAP;

function multiplex(s: State, streams: readonly number[]) {
  const total = MULTIPLEX_TRIPS;
  const span = (start: number): Span => [start / total, (start + 1) / total];
  SUB_FILES.forEach((file, i) => {
    s.pucks[i].phases = [
      {
        label: `S${streams[i]} GET`,
        tone: "active",
        path: TO_SERVER,
        span: span(FRAME_GAP * i),
        linear: true,
      },
    ];
  });
  for (let k = 0; k < 6; k++) {
    const file = k % 3;
    s.pucks[k].phases.push({
      label: `S${streams[file]} ${SUB_FILES[file].short}`,
      tone: "success",
      path: TO_BROWSER,
      span: span(REPLY_AT + FRAME_GAP * k),
      linear: true,
    });
  }
}

function pageReady(version: Version): State {
  const quic = version === "3";
  return {
    story: {
      chapter: -1,
      meter: roundTrips(0),
      cards: [
        noWire(),
        quic ? quicConnection("idle", "idle") : tcpConnection("idle", "idle", "idle"),
        pageFiles([]),
        sees("Listening on the Wi-Fi"),
      ],
    },
    pucks: emptyPucks(),
    activeLinks: [],
    browserTone: "neutral",
    serverTone: "neutral",
    eavesdropperTone: "neutral",
    eavesdropperDim: false,
    eavesScreen: screenOf("STANDBY", "Waiting on Wi-Fi"),
  };
}

const SCRAMBLED = "a9f3 8c1d e402";

/** The normal visit over HTTP/1.1 or HTTP/2: TCP handshake, TLS handshake, then HTTP. */
function tcpPageStory(version: "1.1" | "2"): Step<State>[] {
  const { steps, add } = storyFrom(
    `You open https://example.com on café Wi-Fi. First your browser and the server must set up a connection. Press Play to watch, using HTTP/${version}.`,
    pageReady(version),
  );

  add(
    {
      caption:
        "The TCP handshake starts. The browser sends SYN: I want to talk, and I will number my bytes starting from here.",
      duration: TRIP,
      tone: "active",
    },
    (s) => {
      s.story = {
        chapter: 0,
        meter: roundTrips(0),
        cards: [
          wire([
            ["Message", "SYN"],
            ["From", BROWSER_IP],
            ["To", `${SERVER_IP}:443`],
            ["Seq", "1000"],
          ]),
          tcpConnection("active", "idle", "idle"),
          pageFiles([]),
          sees(`SYN from ${BROWSER_IP} to ${SERVER_IP}, port 443`),
        ],
      };
      s.camera = TRACK_CAM;
      send(s, "SYN", TO_SERVER);
      tap(s, "SYN", `SYN to ${SERVER_IP}:443`, "Sees who you connect to");
      s.activeLinks = TAPPED;
    },
  );
  add(
    {
      caption: "The server replies SYN-ACK: got your number, and here is mine.",
      duration: TRIP,
      tone: "active",
    },
    (s) => {
      s.story = {
        chapter: 0,
        meter: roundTrips(0),
        cards: [
          wire([
            ["Message", "SYN-ACK"],
            ["From", `${SERVER_IP}:443`],
            ["Seq", "5000"],
            ["Ack", "1001"],
          ]),
          tcpConnection("active", "idle", "idle"),
          pageFiles([]),
          sees(`SYN-ACK from ${SERVER_IP}`),
        ],
      };
      s.camera = TRACK_CAM;
      send(s, "SYN-ACK", TO_BROWSER);
      s.activeLinks = TAPPED;
    },
  );
  add(
    {
      caption:
        "The browser sends ACK: got yours. Both sides know the other is there, so the connection is open.",
      duration: TRIP,
      tone: "success",
    },
    (s) => {
      s.story = {
        chapter: 0,
        meter: roundTrips(1),
        cards: [
          wire([
            ["Message", "ACK"],
            ["From", BROWSER_IP],
            ["Seq", "1001"],
            ["Ack", "5001"],
          ]),
          tcpConnection("active", "idle", "idle"),
          pageFiles([]),
          sees(`A connection to ${SERVER_IP} is open`),
        ],
      };
      s.camera = TRACK_CAM;
      send(s, "ACK", TO_SERVER);
      s.connectionNote = { text: "TCP connection open", tone: "success", at: 1 };
      s.activeLinks = TAPPED;
    },
  );
  add(
    {
      caption:
        "The browser starts TLS and shares key information. On this network, the observer can still see the site name.",
      duration: TRIP,
      tone: "active",
    },
    (s) => {
      s.story = {
        chapter: 1,
        meter: roundTrips(1),
        cards: [
          wire([
            ["Message", "ClientHello"],
            ["Ciphers", CIPHERS],
            ["Key", "client share"],
            ["Site", "example.com"],
          ]),
          tcpConnection("done", "active", "idle"),
          pageFiles([]),
          sees("Site name in the hello: example.com"),
        ],
      };
      s.camera = TRACK_CAM;
      send(s, "Hello", TO_SERVER);
      tap(s, "Hello", "Site: example.com", "Reads the site name");
      s.activeLinks = TAPPED;
    },
  );
  add(
    {
      caption:
        "The server sends its certificate and key share. Both sides can now calculate the keys that protect the request.",
      duration: TRIP,
      tone: "success",
    },
    (s) => {
      s.story = {
        chapter: 1,
        meter: roundTrips(1),
        cards: [
          wire([
            ["Message", "ServerHello"],
            ["Picked", "AES-128-GCM"],
            ["Key", "server share"],
            ["Cert", "example.com"],
            ["Then", "Finished"],
          ]),
          tcpConnection("done", "active", "idle"),
          pageFiles([]),
          sees(`${SCRAMBLED}… scrambled from here on`, "success"),
        ],
      };
      s.camera = TRACK_CAM;
      send(s, "Hello + cert", TO_BROWSER);
      s.securityNote = { text: "Encrypted with TLS", tone: "success", at: 1 };
      s.eavesScreen = {
        ...s.eavesScreen,
        line1: SCRAMBLED,
        line2: "Sees only scrambled bytes",
        revealAt: 1,
      };
      s.activeLinks = TAPPED;
    },
  );
  add(
    {
      caption:
        "The browser checks the certificate and requests the page. The server returns HTML. The observer sees encrypted data.",
      duration: 2 * TRIP,
      tone: "active",
    },
    (s) => {
      s.story = {
        chapter: 2,
        meter: roundTrips(2),
        cards: [
          wire(
            version === "2"
              ? [
                  ["Stream", "1"],
                  ["Request", "Finished, GET /"],
                  ["Reply", "200 OK + HTML"],
                ]
              : [
                  ["Request", "Finished, GET / HTTP/1.1"],
                  ["Host", "example.com"],
                  ["Reply", "200 OK + HTML"],
                ],
          ),
          tcpConnection("done", "done", "active"),
          pageFiles(["active"]),
          sees("Scrambled bytes only", "success"),
        ],
      };
      s.camera = TRACK_CAM;
      askAndAnswer(s, "GET /", "200 OK");
      s.activeLinks = TAPPED;
    },
  );

  if (version === "1.1") {
    const captions = [
      "The HTML needs three more files. One HTTP/1.1 connection carries one request at a time, so the browser asks for app.css and waits.",
      "The browser asks for app.js only after app.css arrives.",
      "Then logo.png, after one more wait. Three files took three round trips, one after another.",
    ];
    SUB_FILES.forEach((file, i) => {
      add({ caption: captions[i], duration: 2 * TRIP, tone: "active" }, (s) => {
        s.story = {
          chapter: 3,
          meter: roundTrips(3 + i),
          cards: [
            wire([
              ["Request", `GET /${file.name}`],
              ["Reply", "200 OK"],
              [
                "Waiting",
                SUB_FILES.slice(i + 1)
                  .map((f) => f.name)
                  .join(", ") || "nothing",
              ],
            ]),
            tcpConnection("done", "done", "active"),
            pageFiles(
              PAGE_FILES.map((_, n) =>
                n <= i ? "done" : n === i + 1 ? "active" : "idle",
              ),
            ),
            sees("Scrambled bytes only", "success"),
          ],
        };
        s.camera = TRACK_CAM;
        askAndAnswer(s, `GET /${file.name}`, file.name);
        s.activeLinks = TAPPED;
      });
    });
    add(
      {
        caption:
          "The browser fetched the three files in sequence. Try HTTP/2 with the same files and connection delay.",
        duration: 400,
        tone: "success",
      },
      (s) => {
        s.story = {
          chapter: 3,
          meter: roundTrips(6),
          cards: [
            noWire(),
            tcpConnection("done", "done", "done"),
            pageFiles(["done", "done", "done", "done"]),
            sees("Scrambled bytes only", "success"),
          ],
        };
        s.browserTone = "success";
      },
    );
    return steps;
  }

  add(
    {
      caption:
        "HTTP/2 gives each file a stream number. The server can mix pieces of all three files on one connection.",
      duration: MULTIPLEX_TRIPS * TRIP,
      tone: "active",
    },
    (s) => {
      s.story = {
        chapter: 3,
        meter: roundTrips(3),
        cards: [
          wire([
            ["Stream 3", "GET /app.css"],
            ["Stream 5", "GET /app.js"],
            ["Stream 7", "GET /logo.png"],
            ["Replies", "frames 3, 5, 7, 3, 5, 7"],
          ]),
          tcpConnection("done", "done", "active"),
          pageFiles(["done", "active", "active", "active"]),
          sees("Scrambled bytes only", "success"),
        ],
      };
      s.camera = TRACK_CAM;
      multiplex(s, [3, 5, 7]);
      s.activeLinks = TAPPED;
    },
  );
  add(
    {
      caption:
        "The three files shared one round trip. Try HTTP/3 to see how connection setup changes.",
      duration: 400,
      tone: "success",
    },
    (s) => {
      s.story = {
        chapter: 3,
        meter: roundTrips(4),
        cards: [
          noWire(),
          tcpConnection("done", "done", "done"),
          pageFiles(["done", "done", "done", "done"]),
          sees("Scrambled bytes only", "success"),
        ],
      };
      s.browserTone = "success";
    },
  );
  return steps;
}

/** The normal visit over HTTP/3: one QUIC handshake sets up the connection and TLS together. */
function quicPageStory(): Step<State>[] {
  const { steps, add } = storyFrom(
    "You open https://example.com on café Wi-Fi. First your browser and the server must set up a connection. Press Play to watch, using HTTP/3.",
    pageReady("3"),
  );

  add(
    {
      caption:
        "HTTP/3 runs on QUIC, over UDP, so there is no TCP handshake. The browser's first packet carries the TLS hello and its key share.",
      duration: TRIP,
      tone: "active",
    },
    (s) => {
      s.story = {
        chapter: 0,
        meter: roundTrips(0),
        cards: [
          wire([
            ["Message", "Initial (ClientHello)"],
            ["Over", "UDP, port 443"],
            ["Ciphers", CIPHERS],
            ["Key", "client share"],
            ["Site", "example.com"],
          ]),
          quicConnection("active", "idle"),
          pageFiles([]),
          sees(`QUIC to ${SERVER_IP}:443, site name example.com`),
        ],
      };
      s.camera = TRACK_CAM;
      send(s, "Initial", TO_SERVER);
      tap(s, "Initial", "Site: example.com", "Reads the site name");
      s.activeLinks = TAPPED;
    },
  );
  add(
    {
      caption:
        "The server sends its key share, certificate and Finished. Connection and encryption are ready after one round trip, not two.",
      duration: TRIP,
      tone: "success",
    },
    (s) => {
      s.story = {
        chapter: 0,
        meter: roundTrips(0),
        cards: [
          wire([
            ["Message", "Handshake"],
            ["Picked", "AES-128-GCM"],
            ["Key", "server share"],
            ["Cert", "example.com"],
            ["Then", "Finished"],
          ]),
          quicConnection("active", "idle"),
          pageFiles([]),
          sees(`${SCRAMBLED}… scrambled from here on`, "success"),
        ],
      };
      s.camera = TRACK_CAM;
      send(s, "Hello + cert", TO_BROWSER);
      s.connectionNote = { text: "QUIC connection open", tone: "success", at: 1 };
      s.securityNote = {
        text: "Encrypted with TLS 1.3",
        tone: "success",
        at: 1,
      };
      s.eavesScreen = {
        ...s.eavesScreen,
        line1: SCRAMBLED,
        line2: "Sees only scrambled bytes",
        revealAt: 1,
      };
      s.activeLinks = TAPPED;
    },
  );
  add(
    {
      caption:
        "The browser requests the page over QUIC. The server returns HTML. The observer sees encrypted data.",
      duration: 2 * TRIP,
      tone: "active",
    },
    (s) => {
      s.story = {
        chapter: 1,
        meter: roundTrips(1),
        cards: [
          wire([
            ["Stream", "0"],
            ["Request", "Finished, GET /"],
            ["Reply", "200 OK + HTML"],
          ]),
          quicConnection("done", "active"),
          pageFiles(["active"]),
          sees("Scrambled bytes only", "success"),
        ],
      };
      s.camera = TRACK_CAM;
      askAndAnswer(s, "GET /", "200 OK");
      s.activeLinks = TAPPED;
    },
  );
  add(
    {
      caption:
        "The HTML needs three more files. HTTP/3 sends all three at once, each on its own QUIC stream, like HTTP/2.",
      duration: MULTIPLEX_TRIPS * TRIP,
      tone: "active",
    },
    (s) => {
      s.story = {
        chapter: 2,
        meter: roundTrips(2),
        cards: [
          wire([
            ["Stream 4", "GET /app.css"],
            ["Stream 8", "GET /app.js"],
            ["Stream 12", "GET /logo.png"],
            ["Replies", "frames 4, 8, 12, 4, 8, 12"],
          ]),
          quicConnection("done", "active"),
          pageFiles(["done", "active", "active", "active"]),
          sees("Scrambled bytes only", "success"),
        ],
      };
      s.camera = TRACK_CAM;
      multiplex(s, [4, 8, 12]);
      s.activeLinks = TAPPED;
    },
  );
  add(
    {
      caption:
        "QUIC combines connection setup and encryption in one round trip. The browser saves a trip before requesting the page.",
      duration: 400,
      tone: "success",
    },
    (s) => {
      s.story = {
        chapter: 2,
        meter: roundTrips(3),
        cards: [
          noWire(),
          quicConnection("done", "done"),
          pageFiles(["done", "done", "done", "done"]),
          sees("Scrambled bytes only", "success"),
        ],
      };
      s.browserTone = "success";
    },
  );
  return steps;
}

const PACKET_FILES = ["app.css", "app.js", "logo.png"] as const;

function packets(
  states: [ItemState, ItemState, ItemState],
  notes: [string?, string?, string?] = [],
  resent?: ItemState,
): StoryCard {
  const items: [string, ItemState, string?][] = PACKET_FILES.map((file, i) => [
    `Packet ${i + 1}, ${file}`,
    states[i],
    notes[i],
  ]);
  if (resent) items.push(["Packet 4, app.js again", resent]);
  return checklist("Packets at the browser", items);
}

/** Break it: one of three numbered packets is lost on the way. */
function dropStory(transport: Transport): Step<State>[] {
  const tcp = transport === "tcp";
  const quic = transport === "quic";
  const ready: State = {
    pucks: emptyPucks().map((slot, i) =>
      i < 3
        ? {
            parked: {
              at: lanePt(SERVER_DOCK_X, i as Lane),
              label: String(i + 1),
              tone: "active",
            },
            phases: [],
          }
        : slot,
    ),
    activeLinks: [],
    browserTone: "neutral",
    serverTone: "neutral",
    eavesdropperTone: "neutral",
    eavesdropperDim: true,
    story: {
      chapter: -1,
      cards: [noWire(), packets(["idle", "idle", "idle"])],
    },
    connectionNote: tcp
      ? { text: "TCP connection open", tone: "success", at: 0 }
      : quic
        ? { text: "QUIC connection open", tone: "success", at: 0 }
        : { text: "UDP: no connection", tone: "neutral", at: 0 },
    eavesScreen: screenOf("BYPASSED", "Inactive in drop test"),
  };

  const { steps, add } = storyFrom(
    tcp
      ? "A TCP connection is open. The server sends app.css, app.js and logo.png in packets 1, 2 and 3. One will get lost. Press Play."
      : quic
        ? "Now the same three packets go over QUIC, as in HTTP/3. Each file travels on its own stream. One packet will get lost. Press Play."
        : "Now the same three packets go over plain UDP: no connection and no acknowledgements. One will get lost. Press Play.",
    ready,
  );

  // Every packet moves at one speed, so the train keeps its spacing.
  const travel = pathLength(dockToDock(0)) / PACKET_SPEED;
  const toTrap = [lanePt(SERVER_DOCK_X), lanePt(TRAPDOOR_X)];
  const fall = pathLength(toTrap) / PACKET_SPEED / 0.78;
  const sending = 2 * STAGGER + travel;
  const share = (ms: number) => ms / sending;
  const lostAt = share(STAGGER + fall);

  add(
    {
      caption: !tcp && !quic
        ? "The server sends packets 1, 2 and 3 straight away. Packet 2 is dropped at the café router."
        : "The server sends three packets. The café router drops packet 2.",
      duration: sending,
      tone: "failure",
    },
    (s) => {
      s.story = {
        chapter: 0,
        cards: [
          wire(
            [
              ["Packet 1", "app.css"],
              ["Packet 2", "app.js, lost at the café router"],
              ["Packet 3", "logo.png"],
            ],
            "failure",
          ),
          packets(["active", "active", "active"]),
        ],
      };
      s.camera = TRACK_CAM;
      for (const i of [0, 2] as const) {
        s.pucks[i].parked = undefined;
        s.pucks[i].phases = [
          {
            label: String(i + 1),
            tone: "active",
            path: dockToDock(i),
            span: [share(i * STAGGER), share(i * STAGGER + travel)],
            stayAtEnd: true,
            linear: true,
          },
        ];
      }
      s.pucks[1].parked = undefined;
      s.pucks[1].phases = [
        {
          label: "2",
          tone: "failure",
          path: toTrap,
          span: [share(STAGGER), lostAt],
          dropAtEnd: true,
          linear: true,
        },
      ];
      s.dropAlert = { text: "Packet 2 dropped here", at: lostAt };
      s.activeLinks = ACROSS;
    },
  );

  const delivered = (s: State, slots: number[]) => {
    for (const i of slots) {
      const parked = s.pucks[i].parked;
      if (parked) parked.tone = "success";
    }
  };

  if (!tcp && !quic) {
    add(
      {
        caption:
          "Packets 1 and 3 arrive. Plain UDP does not request the missing packet, so app.js stays missing.",
        duration: 400,
        tone: "failure",
      },
      (s) => {
        s.story = {
          chapter: 1,
          cards: [
            wire(
              [
                ["Browser", "has 1 and 3"],
                ["Missing", "packet 2"],
                ["Resend", "nobody asks"],
              ],
              "failure",
            ),
            packets(["done", "failed", "done"], [undefined, "lost for good"]),
          ],
        };
        s.camera = BROWSER_CAM;
        delivered(s, [0, 2]);
        s.browserNote = { text: "Has 1 and 3, never 2", tone: "failure", at: 0 };
        s.browserTone = "failure";
      },
    );
    return steps;
  }

  if (tcp) {
    add(
      {
        caption:
          "TCP holds the logo until the missing bytes arrive. The browser tells the server which bytes it expects next.",
        duration: TRIP,
        tone: "active",
      },
      (s) => {
        s.story = {
          chapter: 1,
          cards: [
            wire([
              ["Message", "ACK 2"],
              ["Means", "next I need packet 2"],
              ["Held", "packet 3, logo.png"],
            ]),
            packets(["done", "failed", "held"], [undefined, "lost", "waiting for 2"]),
          ],
        };
        s.camera = TRACK_CAM;
        delivered(s, [0]);
        const held = s.pucks[2].parked;
        if (held) held.tone = "neutral";
        s.browserNote = {
          text: "Gave app.css. Holding logo.png",
          tone: "active",
          at: 0,
        };
        s.pucks[1].phases = [
          { label: "ACK 2", tone: "active", path: TO_SERVER, span: [0, 1] },
        ];
        s.activeLinks = ACROSS;
      },
    );
  } else {
    add(
      {
        caption:
          "The logo has its own stream, so QUIC delivers it immediately. The browser acknowledges packets 1 and 3.",
        duration: TRIP,
        tone: "active",
      },
      (s) => {
        s.story = {
          chapter: 1,
          cards: [
            wire([
              ["Message", "ACK"],
              ["Got", "packets 1 and 3"],
              ["Missing", "packet 2"],
            ]),
            packets(["done", "failed", "done"], [undefined, "lost"]),
          ],
        };
        s.camera = TRACK_CAM;
        delivered(s, [0, 2]);
        s.browserNote = {
          text: "Gave app.css and logo.png",
          tone: "success",
          at: 0,
        };
        s.pucks[1].phases = [
          { label: "ACK 1, 3", tone: "active", path: TO_SERVER, span: [0, 1] },
        ];
        s.activeLinks = ACROSS;
      },
    );
  }

  const resend = [lanePt(SERVER_PORT_X), lanePt(WIFI_X), lanePt(BROWSER_DOCK_X)];
  add(
    {
      caption: tcp
        ? "The server detects the loss and sends packet 2 again."
        : "The server sends the app.js data again, in a new packet 4. QUIC never reuses a packet number.",
      duration: TRIP,
      tone: "active",
    },
    (s) => {
      s.story = {
        chapter: 2,
        cards: tcp
          ? [
              wire([
                ["Resent", "packet 2, app.js"],
                ["Why", "ACK 2 asked for it"],
              ]),
              packets(["done", "active", "held"], [undefined, "resent", "waiting for 2"]),
            ]
          : [
              wire([
                ["Resent", "app.js data"],
                ["In", "new packet 4"],
              ]),
              packets(["done", "failed", "done"], [undefined, "resent as 4"], "active"),
            ],
      };
      s.camera = TRACK_CAM;
      s.dropAlert = undefined;
      s.pucks[1].phases = [
        {
          label: tcp ? "2" : "4",
          tone: "active",
          path: resend,
          span: [0, 1],
          stayAtEnd: true,
        },
      ];
      s.activeLinks = ACROSS;
    },
  );
  add(
    {
      caption: tcp
        ? "TCP now releases both files. The missing bytes delayed the logo, even though its data arrived earlier."
        : "Packet 4 brings app.js, and only app.js waited for it. logo.png never waited. HTTP/3 has no head-of-line blocking between streams.",
      duration: 400,
      tone: "success",
    },
    (s) => {
      s.story = {
        chapter: 2,
        cards: [
          noWire(),
          tcp
            ? packets(["done", "done", "done"], [undefined, "resent", "waited for 2"])
            : packets(["done", "failed", "done"], [undefined, "resent as 4"], "done"),
        ],
      };
      s.camera = BROWSER_CAM;
      delivered(s, [0, 1, 2]);
      s.browserNote = {
        text: tcp ? "Gave app.js and logo.png" : "Gave app.js too",
        tone: "success",
        at: 0,
      };
      s.browserTone = "success";
    },
  );
  return steps;
}

/** Break it: the site uses plain HTTP, so the password travels as text. */
function plainStory(): Step<State>[] {
  const ready: State = {
    pucks: emptyPucks(),
    activeLinks: [],
    browserTone: "neutral",
    serverTone: "neutral",
    eavesdropperTone: "neutral",
    eavesdropperDim: false,
    story: {
      chapter: -1,
      cards: [
        noWire(),
        tcpConnection("done", "failed", "idle"),
        sees("Listening on the Wi-Fi"),
      ],
    },
    connectionNote: { text: "TCP connection open", tone: "success", at: 0 },
    securityNote: { text: "Not encrypted: no TLS", tone: "failure", at: 0 },
    eavesScreen: screenOf("SNIFFING...", "Plain HTTP wire tap"),
  };

  const { steps, add } = storyFrom(
    "This time the site uses plain http://, so there is no TLS. Someone on the café Wi-Fi is watching. Press Play to log in.",
    ready,
  );

  add(
    {
      caption:
        "You log in. The browser sends a POST request with your password. As it passes the café router, the eavesdropper copies it.",
      duration: TRIP,
      tone: "active",
    },
    (s) => {
      s.story = {
        chapter: 0,
        cards: [
          wire([
            ["Message", "POST /login"],
            ["Body", "password=hunter2"],
            ["Encrypted", "no"],
          ]),
          tcpConnection("done", "failed", "active"),
          sees("Copying the packet…"),
        ],
      };
      s.camera = TRACK_CAM;
      send(s, "POST /login", TO_SERVER);
      s.tapPuck = {
        label: "POST /login",
        tone: "failure",
        path: [TAP_START, TAP_END],
        span: [0.5, 1],
      };
      s.activeLinks = TAPPED;
    },
  );
  add(
    {
      caption:
        "Without TLS, the request is plain text. The eavesdropper reads your password, hunter2, straight off the copy.",
      duration: 400,
      tone: "failure",
    },
    (s) => {
      s.story = {
        chapter: 1,
        cards: [
          wire(
            [
              ["Message", "POST /login"],
              ["Body", "password=hunter2"],
              ["Encrypted", "no"],
            ],
            "failure",
          ),
          tcpConnection("done", "failed", "active"),
          sees("password=hunter2", "failure"),
        ],
      };
      s.camera = EAVES_CAM;
      s.eavesdropperTone = "failure";
      s.eavesScreen = {
        ...screenOf("password=hunter2", "Reads plaintext copy"),
        tone: "failure",
      };
    },
  );
  add(
    {
      caption:
        "The server answers 200 OK and you are logged in. Nothing looked wrong on your screen. With TLS, the copy would be scrambled bytes.",
      duration: TRIP,
      tone: "failure",
    },
    (s) => {
      s.story = {
        chapter: 2,
        cards: [
          wire([
            ["Message", "200 OK"],
            ["You", "logged in"],
          ]),
          tcpConnection("done", "failed", "done"),
          sees("password=hunter2", "failure"),
        ],
      };
      s.camera = TRACK_CAM;
      send(s, "200 OK", TO_BROWSER, "success");
      s.browserNote = { text: "Logged in", tone: "success", at: 1 };
      s.activeLinks = ACROSS;
    },
  );
  return steps;
}

function buildSteps(story: Story): Step<State>[] {
  switch (story) {
    case "http1":
      return tcpPageStory("1.1");
    case "http2":
      return tcpPageStory("2");
    case "http3":
      return quicPageStory();
    case "drop-tcp":
      return dropStory("tcp");
    case "drop-quic":
      return dropStory("quic");
    case "drop-udp":
      return dropStory("udp");
    case "no-tls":
      return plainStory();
  }
}

const BENCH_BASE = (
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
    <Dots points={BASE_ART.screws} size={0.55} tone="mid" />
    <Solid paths={BASE_ART.label} tone="lo" crease="none" />
    <Line d={BASE_ART.labelLine} tone="faint" />
    <Line d={BASE_ART.labelRule} tone="lo" free />
    <Dots points={BASE_ART.labelScrews} size={0.45} tone="mid" />
  </g>
);

const STATUS_PLAQUE_BASE = (
  <g>
    <Solid paths={STATUS_PLAQUE_ART.slab} tone="mid" crease="faint" />
    <Line d={STATUS_PLAQUE_ART.groove} tone="faint" />
    <Dots points={STATUS_PLAQUE_ART.screws} size={0.45} tone="mid" />
  </g>
);

const TRACK_BED_BASE = (
  <g>
    <Solid paths={TRACK_ART.bed} tone="lo" crease="faint" />
    <Line d={TRACK_ART.bedGroove} tone="faint" />
    {TRACK_ART.docks.map((pad, i) => (
      <Solid key={i} paths={pad} tone="faint" crease="none" />
    ))}
  </g>
);

const TRAPDOOR_BASE = (
  <g>
    <Solid paths={TRAPDOOR_ART.frame} tone="mid" crease="faint" />
    <Line d={TRAPDOOR_ART.chuteOutline} tone="hi" />
    <Line d={TRAPDOOR_ART.chuteHatch} tone="lo" />
    <FaceText
      transform={TRAPDOOR_ART.labelMatrix}
      size={2.7}
      tone="lo"
      anchor="middle"
    >
      DROP SLOT
    </FaceText>
  </g>
);

const WIFI_BACK = (
  <Solid
    paths={WIFI_ART.backPillar}
    tone="mid"
    crease="faint"
    inner={<Line d={WIFI_ART.backPillarSeam} tone="faint" />}
  />
);

const WIFI_BRIDGE_BODY = (
  <g>
    <Solid
      paths={WIFI_ART.frontPillar}
      tone="mid"
      crease="faint"
      inner={<Line d={WIFI_ART.frontPillarSeam} tone="faint" />}
    />
    <Solid
      paths={WIFI_ART.bridge.body}
      tone="mid"
      crease="faint"
      inner={<Line d={WIFI_ART.bridge.seam} tone="faint" />}
    />
    <Solid paths={WIFI_ART.bridge.cap} tone="hi" crease="faint" />
    <Line d={WIFI_ART.bridge.groove} tone="lo" />
    <Line d={WIFI_ART.bridge.vents} tone="faint" />
    <Dots points={WIFI_ART.bridge.screws} size={0.45} tone="mid" />
    {WIFI_ART.antennas.map((ant, i) => (
      <g key={i}>
        <Solid paths={ant.base} tone="mid" crease="none" />
        <Solid paths={ant.mast} tone="hi" crease="none" />
        <Solid paths={ant.tip} tone="hi" crease="none" />
      </g>
    ))}
    <FaceText
      transform={WIFI_ART.titleMatrix}
      size={4.3}
      tone="hi"
      anchor="middle"
    >
      CAFÉ WI-FI
    </FaceText>
    <FaceText
      transform={WIFI_ART.subMatrix}
      size={3.1}
      tone="mid"
      anchor="middle"
    >
      router
    </FaceText>
  </g>
);


function updatePuckEl(
  el: SVGGElement | null | undefined,
  labelEl: SVGTextElement | null | undefined,
  slot: PuckSlot,
  progress: number,
): Point3 | null {
  if (!el) return null;

  if (slot.phases.length === 0) {
    if (slot.parked) {
      el.setAttribute("data-tone", slot.parked.tone);
      if (labelEl) {
        labelEl.textContent = slot.parked.label;
        labelEl.setAttribute("data-tone", slot.parked.tone);
      }
      moveGroupTo(el, PUCK_ART.origin, slot.parked.at, PROJECTION, true, 1);
    } else {
      moveGroupTo(el, PUCK_ART.origin, PUCK_ART.origin, PROJECTION, false, 0);
    }
    return slot.parked?.at ?? null;
  }

  let active: PuckPhase | null = null;
  for (const phase of slot.phases) {
    if (progress >= phase.span[0]) {
      active = phase;
    }
  }

  if (!active) {
    moveGroupTo(el, PUCK_ART.origin, PUCK_ART.origin, PROJECTION, false, 0);
    return null;
  }

  const [start, end] = active.span;
  const spanLen = Math.max(1e-4, end - start);
  const rawU = Math.min(1, Math.max(0, (progress - start) / spanLen));
  const ease = active.linear ? (u: number) => u : easeInOut;

  el.setAttribute("data-tone", active.tone);
  if (labelEl) {
    labelEl.textContent = active.label;
    labelEl.setAttribute("data-tone", active.tone);
  }

  if (active.dropAtEnd) {
    if (rawU >= 1) {
      moveGroupTo(el, PUCK_ART.origin, PUCK_ART.origin, PROJECTION, false, 0);
      return null;
    }
    const travelU = Math.min(1, rawU / 0.78);
    const pos = samplePath3(active.path, ease(travelU));
    let z = pos[2];
    let opacity = 1;
    if (rawU > 0.78) {
      const dropU = easeOut((rawU - 0.78) / 0.22);
      z = lerp(pos[2], -9, dropU);
      opacity = Math.max(0, 1 - dropU);
    }
    moveGroupTo(
      el,
      PUCK_ART.origin,
      [pos[0], pos[1], z],
      PROJECTION,
      true,
      opacity,
    );
    return [pos[0], pos[1], z];
  }

  if (rawU >= 1 && !active.stayAtEnd) {
    moveGroupTo(el, PUCK_ART.origin, PUCK_ART.origin, PROJECTION, false, 0);
    return null;
  }

  const pos = samplePath3(active.path, ease(rawU));
  const opacity =
    !active.stayAtEnd && rawU > 0.92 ? Math.max(0, (1 - rawU) / 0.08) : 1;
  moveGroupTo(el, PUCK_ART.origin, pos, PROJECTION, true, opacity);
  return pos;
}

function PuckGroup({
  groupRef,
  labelRef,
}: {
  groupRef: React.Ref<SVGGElement>;
  labelRef: React.Ref<SVGTextElement>;
}) {
  return (
    <g ref={groupRef} className="iso-sim-puck" data-tone="active" opacity="0">
      <path className="iso-halo" d={PUCK_ART.halo} />
      <Solid paths={PUCK_ART.box} tone="hi" crease="faint" />
      <Line d={PUCK_ART.stripe} tone="mid" />
      <Line d={PUCK_ART.label} tone="faint" />
      <text
        ref={labelRef}
        className="iso-face-text iso-sim-text"
        data-tone="active"
        x={PUCK_LABEL_AT[0]}
        y={PUCK_LABEL_AT[1]}
        fontSize={10.5}
        textAnchor="middle"
      />
    </g>
  );
}

function storyFor(
  broken: Broken,
  transport: Transport,
  version: Version,
): Story {
  if (broken === "drop") return `drop-${transport}`;
  if (broken === "no-tls") return "no-tls";
  return version === "3" ? "http3" : version === "2" ? "http2" : "http1";
}

function protocolFocus(
  story: Story,
  data: StoryData,
  finished: boolean,
): Focus {
  const { chapter, cards } = data;
  if (story === "no-tls")
    return {
      heading:
        chapter < 0
          ? "Who can read the login?"
          : "What the Wi-Fi observer can read",
      parallel: true,
      cells: [
        ["Browser", "POST /login"],
        ["Without TLS", chapter < 1 ? "Plain text" : "Password readable"],
        ["With TLS", "Encrypted bytes"],
      ],
    };
  if (story.startsWith("drop-")) {
    const tcp = story === "drop-tcp";
    const udp = story === "drop-udp";
    const recovered = finished && !udp;
    if (chapter < 0)
      return {
        heading: "What if packet 2 goes missing?",
        parallel: true,
        cells: PACKET_FILES.map((file, i) => [`Packet ${i + 1}`, file]),
      };
    return {
      heading:
        finished && udp
          ? "UDP leaves the file missing"
          : recovered
            ? "All files available"
            : chapter === 2
              ? "Recover the missing data"
              : "Packet 2 lost · Can the logo load?",
      parallel: true,
      cells: [
        ["Received", recovered ? (tcp ? "1, 3, 2" : "1, 3, 4") : "1 and 3"],
        [
          "app.js",
          recovered
            ? "Available"
            : chapter === 2
              ? tcp
                ? "Resend 2"
                : "New packet 4"
              : "Missing",
        ],
        [
          "logo.png",
          chapter === 0
            ? "Received"
            : tcp && !recovered
              ? "Held by TCP"
              : "Available",
        ],
      ],
    };
  }
  const quic = story === "http3";
  const version = quic ? "3" : story === "http2" ? "2" : "1.1";
  if (chapter < 0)
    return {
      heading: `HTTP/${version} · How does the page load?`,
      cells: [
        ["Browser", "example.com"],
        ["Wi-Fi", "Observer present"],
        ["Server", "Waiting"],
      ],
    };
  const files = cards[2];
  if (files.kind === "checklist" && files.items[0].state === "done") {
    return {
      heading: finished
        ? "Page ready"
        : story === "http1"
          ? "One file at a time"
          : "Three streams on one connection",
      parallel: true,
      cells: files.items
        .slice(1)
        .map(({ label, state }) => [
          label,
          state === "done"
            ? "Received"
            : state === "active"
              ? "In transit"
              : "Waiting",
        ]),
    };
  }
  if (chapter === (quic ? 1 : 2))
    return {
      heading: "The browser and server can read the request",
      cells: [
        ["Browser", "GET /"],
        ["Wi-Fi observer", "Encrypted bytes"],
        ["Server", "GET /"],
      ],
    };
  const wireCard = cards[0];
  const message = wireCard.kind === "rows" ? wireCard.rows[0][1] : "";
  const reply = ["SYN-ACK", "ServerHello", "Handshake"].includes(message);
  const secure = quic || chapter === 1;
  return {
    heading: secure
      ? quic
        ? "Connect and agree on keys together"
        : "Agree on encryption keys"
      : "Open a TCP connection",
    cells: [
      ["From", reply ? "Server" : "Browser"],
      [
        "Message",
        secure
          ? reply
            ? "Certificate + key share"
            : "Hello + key share"
          : message,
      ],
      ["To", reply ? "Browser" : "Server"],
    ],
  };
}

export default function HttpAndProtocols() {
  const [version, setVersion] = useState<Version>("1.1");
  const [broken, setBroken] = useState<Broken>("none");
  const [transport, setTransport] = useState<Transport>("tcp");

  const [previousRun, setPreviousRun] = useState<string>();
  const story = storyFor(broken, transport, version);
  const steps = useMemo(() => buildSteps(story), [story]);
  const stories = useMemo(() => steps.map((s) => s.state.story), [steps]);
  const sim = useSimulation(steps);
  const { state, move } = sim;
  const { svgRef, look, inspect } = useStageCamera(VIEW_W, VIEW_H, sim.reduceMotion);

  const puckRefs = useRef<(SVGGElement | null)[]>([]);
  const labelRefs = useRef<(SVGTextElement | null)[]>([]);
  const tapPuckRef = useRef<SVGGElement | null>(null);
  const tapLabelRef = useRef<SVGTextElement | null>(null);

  const connNoteRef = useRef<SVGGElement | null>(null);
  const secNoteRef = useRef<SVGGElement | null>(null);
  const dropNoteRef = useRef<SVGGElement | null>(null);
  const dropLampRef = useRef<SVGGElement | null>(null);
  const browserNoteRef = useRef<SVGGElement | null>(null);
  const eavesLiveRef = useRef<SVGGElement | null>(null);
  const eavesFallbackRef = useRef<SVGGElement | null>(null);

  const durationSeconds = typeof move.duration === "number" ? move.duration : 0;
  const stepKey = `${story}:${sim.index}`;

  useStepAnimation(stepKey, durationSeconds, (progress) => {
    const positions = state.pucks.map((slot, i) =>
      updatePuckEl(puckRefs.current[i], labelRefs.current[i], slot, progress),
    );

    const cam = state.camera;
    if (cam) {
      const seen = positions.filter((p): p is Point3 => p !== null);
      let at = cam.at;
      if (cam.follow === "all" && seen.length) {
        at = [
          seen.reduce((n, p) => n + p[0], 0) / seen.length,
          seen.reduce((n, p) => n + p[1], 0) / seen.length,
          seen.reduce((n, p) => n + p[2], 0) / seen.length,
        ];
      } else if (typeof cam.follow === "number") {
        at = positions[cam.follow] ?? at;
      }
      look(at ? iso(at, PROJECTION) : null, cam.zoom);
    } else {
      look(null);
    }

    updatePuckEl(
      tapPuckRef.current,
      tapLabelRef.current,
      state.tapPuck ? { phases: [state.tapPuck] } : { phases: [] },
      progress,
    );

    const showAt = (
      el: SVGGElement | null,
      note: { at: number } | undefined,
    ) => {
      el?.setAttribute("opacity", note && progress >= note.at ? "1" : "0");
      return Boolean(note && progress >= note.at);
    };
    showAt(connNoteRef.current, state.connectionNote);
    showAt(secNoteRef.current, state.securityNote);
    showAt(browserNoteRef.current, state.browserNote);
    const dropShown = showAt(dropNoteRef.current, state.dropAlert);
    dropLampRef.current?.setAttribute(
      "data-tone",
      dropShown ? "failure" : "neutral",
    );

    const eavesRevealed = progress >= state.eavesScreen.revealAt;
    eavesLiveRef.current?.setAttribute("opacity", eavesRevealed ? "1" : "0");
    eavesFallbackRef.current?.setAttribute(
      "opacity",
      eavesRevealed ? "0" : "1",
    );
  });

  const toggle = (next: Exclude<Broken, "none">) => {
    setBroken((current) => (current === next ? "none" : next));
    setTransport(version === "3" ? "quic" : "tcp");
  };

  // The HTTP version shapes only the normal visit, so choosing one leaves
  // any "Break it" scenario.
  const total = state.story.meter?.value;
  const result = `HTTP/${version} · ${total} trips · ${Number(total) * RTT_MS} ms`;
  const chooseVersion = (next: Version) => {
    if (broken === "none" && sim.atEnd && next !== version) setPreviousRun(result);
    setVersion(next);
    setBroken("none");
  };

  const leftActive = state.activeLinks.includes("browser-wifi");
  const rightActive = state.activeLinks.includes("wifi-server");
  const tapActive = state.activeLinks.includes("wifi-eavesdropper");

  return (
    <SimulationFrame
      sim={sim}
      inspect={inspect}
      chapter={CHAPTERS[story][state.story.chapter]}
      meter={total && `${total} round ${total === "1" ? "trip" : "trips"}`}
      focus={protocolFocus(story, state.story, sim.atEnd)}
      summary={broken === "none" && (previousRun || sim.atEnd) && (
        <>
          <div>One connection · {RTT_MS} ms per round trip in this example</div>
          {previousRun && <div>Previous run · {previousRun}</div>}
          {sim.atEnd && <div>{result} ({version === "3" ? 1 : 2} setup + 1 HTML + {version === "1.1" ? 3 : 1} for files)</div>}
        </>
      )}
      title={broken === "no-tls" ? "Log in without encryption" : broken === "drop" ? "Follow a missing packet" : "Open example.com over HTTPS"}
      options={
        <OptionGroup
          label="HTTP version"
          value={broken === "none" ? version : null}
          options={[
            { value: "1.1", label: "1.1" },
            { value: "2", label: "2" },
            { value: "3", label: "3" },
          ]}
          onChange={chooseVersion}
        />
      }
      breakIt={
        <>
          <BreakItButton
            active={broken === "no-tls"}
            onClick={() => toggle("no-tls")}
          >
            Skip TLS
          </BreakItButton>
          <BreakItButton
            active={broken === "drop"}
            onClick={() => toggle("drop")}
          >
            Drop a packet
          </BreakItButton>
          {/* Last in the row, so showing it never moves another control. */}
          {broken === "drop" && (
            <OptionGroup
              label="Send over"
              value={transport}
              options={[
                { value: "tcp", label: "TCP" },
                { value: "quic", label: "QUIC" },
                { value: "udp", label: "UDP" },
              ]}
              onChange={setTransport}
            />
          )}
        </>
      }
      panel={
        <StoryPanel
          chapters={CHAPTERS[story]}
          story={state.story}
          all={stories}
          runKey={stepKey}
        />
      }
    >
      <IsoSimulationStage
        svgRef={svgRef}
        width={VIEW_W}
        height={VIEW_H}
        label="Protocol test bench: a browser, a café Wi-Fi router with an eavesdropper tapping it, and the example.com server, joined by one connection lane"
      >
        {/* 1. Heavy beveled bench plinth */}
        {BENCH_BASE}

        {/* 2. Engraved bench status plaque (back edge) */}
        <g>
          {STATUS_PLAQUE_BASE}
          <g ref={connNoteRef} opacity="0">
            <text
              className="iso-face-text iso-sim-text"
              data-tone={state.connectionNote?.tone ?? "neutral"}
              transform={STATUS_PLAQUE_ART.connectionMatrix}
              fontSize={3.6}
              textAnchor="middle"
            >
              {state.connectionNote?.text ?? ""}
            </text>
          </g>
          <g ref={secNoteRef} opacity="0">
            <text
              className="iso-face-text iso-sim-text"
              data-tone={state.securityNote?.tone ?? "neutral"}
              transform={STATUS_PLAQUE_ART.securityMatrix}
              fontSize={3.4}
              textAnchor="middle"
            >
              {state.securityNote?.text ?? ""}
            </text>
          </g>
        </g>

        {/* 3. Main 3-lane rail bed, conduit tracks, drop-packet trapdoor slot, tap wire */}
        {TRACK_BED_BASE}
        <Line d={TRACK_ART.leftRails} tone={leftActive ? "blue" : "lo"} />
        <Line d={TRACK_ART.leftTies} tone="faint" />
        {leftActive ? (
          <Line d={TRACK_ART.leftCenterFlow} tone="blue" flow />
        ) : null}

        <Line d={TRACK_ART.rightRails} tone={rightActive ? "blue" : "lo"} />
        <Line d={TRACK_ART.rightTies} tone="faint" />
        {rightActive ? (
          <Line d={TRACK_ART.rightCenterFlow} tone="blue" flow />
        ) : null}

        {TRAPDOOR_BASE}
        <g ref={dropLampRef} className="iso-sim-lamp" data-tone="neutral">
          <Solid paths={TRAPDOOR_ART.lamp} tone="mid" crease="none" />
        </g>

        {/* Drop alert readout plate right beside the trapdoor slot */}
        <g ref={dropNoteRef} opacity="0">
          <Solid paths={TRAPDOOR_ART.notePlate} tone="lo" crease="none" />
          <Line d={TRAPDOOR_ART.noteOutline} tone="red" />
          <text
            className="iso-face-text iso-sim-text"
            data-tone="failure"
            transform={TRAPDOOR_ART.noteMatrix}
            fontSize={3.2}
            textAnchor="middle"
          >
            {state.dropAlert?.text ?? ""}
          </text>
        </g>

        {/* Physical tap-clamp wire connecting Wi-Fi bridge to Eavesdropper */}
        <g className={state.eavesdropperDim ? "iso-sim-dim" : "iso-sim-live"}>
          <Line d={TAP_ART.rails} tone={tapActive ? "red" : "lo"} />
          <Line d={TAP_ART.ties} tone="faint" />
          {tapActive ? <Line d={TAP_ART.flow} tone="red" flow /> : null}
        </g>

        {/* 4. Browser console (left) */}
        <g>
          <Solid
            paths={BROWSER_ART.body}
            tone="mid"
            crease="faint"
            inner={<Line d={BROWSER_ART.seam} tone="faint" />}
          />
          <Solid paths={BROWSER_ART.cap} tone="hi" crease="faint" />
          <Line d={BROWSER_ART.groove} tone="lo" />
          <Line d={BROWSER_ART.vents} tone="faint" />
          <Dots points={BROWSER_ART.screws} size={0.45} tone="mid" />
          <g className="iso-sim-lamp" data-tone={state.browserTone}>
            <Solid paths={BROWSER_ART.lamp} tone="mid" crease="none" />
          </g>
          <FaceText
            transform={BROWSER_TEXT.title}
            size={4.5}
            tone="hi"
            anchor="middle"
          >
            BROWSER
          </FaceText>
          <FaceText
            transform={BROWSER_TEXT.sub}
            size={3.1}
            tone="mid"
            anchor="middle"
          >
            your laptop
          </FaceText>
        </g>

        {/* Browser status strip: what the browser gave the page so far */}
        <g ref={browserNoteRef} opacity="0">
          <Solid paths={BROWSER_NOTE_ART.plate} tone="lo" crease="none" />
          <Line d={BROWSER_NOTE_ART.outline} tone="faint" />
          <text
            className="iso-face-text iso-sim-text"
            data-tone={state.browserNote?.tone ?? "neutral"}
            transform={BROWSER_NOTE_ART.text}
            fontSize={3.3}
            textAnchor="middle"
          >
            {state.browserNote?.text ?? ""}
          </text>
        </g>

        {/* 5. Café Wi-Fi back gantry pillar (behind moving pucks) */}
        {WIFI_BACK}

        {/* 6. Packet pucks, back lane first so nearer ones draw on top */}
        {Array.from({ length: PUCKS }, (_, i) => (
          <PuckGroup
            key={i}
            groupRef={(el) => {
              puckRefs.current[i] = el;
            }}
            labelRef={(el) => {
              labelRefs.current[i] = el;
            }}
          />
        ))}

        {/* 7. Café Wi-Fi front gantry pillar & overhead relay bridge (over pucks) */}
        <g>
          {WIFI_BRIDGE_BODY}
          <g
            className="iso-sim-lamp"
            data-tone={leftActive || rightActive ? "active" : "neutral"}
          >
            <Solid paths={WIFI_ART.bridge.lamp} tone="mid" crease="none" />
          </g>
          <Solid paths={TAP_ART.clamp} tone="mid" crease="faint" />
        </g>

        {/* 8. The eavesdropper's copy of a packet, on the tap wire */}
        <PuckGroup groupRef={tapPuckRef} labelRef={tapLabelRef} />

        {/* 9. Server rack (right, example.com) */}
        <g>
          <Solid
            paths={SERVER_ART.body}
            tone="mid"
            crease="faint"
            inner={
              <>
                <Line d={SERVER_ART.seam} tone="faint" />
                <Line d={SERVER_EXTRA_SEAMS} tone="faint" />
              </>
            }
          />
          <Solid paths={SERVER_ART.cap} tone="hi" crease="faint" />
          <Line d={SERVER_ART.groove} tone="lo" />
          <Line d={SERVER_ART.vents} tone="faint" />
          <Dots points={SERVER_ART.screws} size={0.45} tone="mid" />
          <g
            className="iso-sim-lamp"
            data-tone={rightActive ? "active" : state.serverTone}
          >
            <Solid paths={SERVER_ART.lamp} tone="mid" crease="none" />
          </g>
          <FaceText
            transform={SERVER_TEXT.title}
            size={4.5}
            tone="hi"
            anchor="middle"
          >
            SERVER
          </FaceText>
          <FaceText
            transform={SERVER_TEXT.sub}
            size={3.2}
            tone="mid"
            anchor="middle"
          >
            example.com
          </FaceText>
        </g>

        {/* 10. Eavesdropper tap console (front-center) with recessed readout display */}
        <g className={state.eavesdropperDim ? "iso-sim-dim" : "iso-sim-live"}>
          <Solid
            paths={EAVES_ART.body}
            tone="mid"
            crease="faint"
            inner={<Line d={EAVES_ART.seam} tone="faint" />}
          />
          <Solid paths={EAVES_ART.cap} tone="hi" crease="faint" />
          <Line d={EAVES_ART.groove} tone="lo" />
          <Dots points={EAVES_ART.screws} size={0.45} tone="mid" />
          <g className="iso-sim-lamp" data-tone={state.eavesdropperTone}>
            <Solid paths={EAVES_ART.lamp} tone="mid" crease="none" />
          </g>

          {/* Recessed readout display */}
          <Solid paths={EAVES_SCREEN_ART.bezel} tone="mid" crease="faint" />
          <Line
            d={EAVES_SCREEN_ART.glass}
            tone={state.eavesdropperTone === "failure" ? "red" : "lo"}
          />
          <g ref={eavesFallbackRef} opacity="0">
            <text
              className="iso-face-text"
              data-tone="mid"
              transform={EAVES_SCREEN_ART.line1Matrix}
              fontSize={3.6}
              textAnchor="middle"
            >
              {state.eavesScreen.fallbackLine1}
            </text>
            <text
              className="iso-face-text"
              data-tone="lo"
              transform={EAVES_SCREEN_ART.line2Matrix}
              fontSize={2.8}
              textAnchor="middle"
            >
              {state.eavesScreen.fallbackLine2}
            </text>
          </g>
          <g ref={eavesLiveRef} opacity="1">
            <text
              className="iso-face-text iso-sim-text"
              data-tone={state.eavesScreen.tone}
              transform={EAVES_SCREEN_ART.line1Matrix}
              fontSize={3.7}
              textAnchor="middle"
            >
              {state.eavesScreen.line1}
            </text>
            <text
              className="iso-face-text iso-sim-text"
              data-tone={state.eavesScreen.tone}
              transform={EAVES_SCREEN_ART.line2Matrix}
              fontSize={2.8}
              textAnchor="middle"
            >
              {state.eavesScreen.line2}
            </text>
          </g>

          <FaceText
            transform={EAVES_SCREEN_ART.titleMatrix}
            size={3.6}
            tone="hi"
            anchor="middle"
          >
            EAVESDROPPER
          </FaceText>
        </g>
      </IsoSimulationStage>
    </SimulationFrame>
  );
}
