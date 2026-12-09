"use client";

import { useMemo, useRef, useState } from "react";
import type { Point3 } from "@/components/analogy/iso/iso-kit";
import { Dots, FaceText, Line, Solid } from "@/components/analogy/iso/react/draw";
import { BreakItButton, OptionGroup } from "@/components/simulation/controls";
import {
  IsoSimulationStage,
  easeInOut,
  easeOut,
  lerp,
  moveGroupTo,
  samplePath3,
  useStepAnimation,
} from "@/components/simulation/IsoSimulationStage";
import { SimulationFrame } from "@/components/simulation/SimulationFrame";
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
  FILE_PANEL_ART,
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

/** One trip between browser and server, through the Wi-Fi, in ms at 1x. */
const TRIP = 1300;
/** One leg of a numbered packet's journey in the "Drop a packet" stories. */
const LEG = 500;
/** The gap between numbered packets leaving the server. */
const STAGGER = 240;

const PAGE_FILES = ["index.html", "app.css", "app.js", "logo.png"] as const;
const SUB_FILES = ["app.css", "app.js", "logo.png"] as const;
const ROW_STAGGER = [0, 50, 90];

type Span = readonly [number, number];

interface PuckPhase {
  label: string;
  tone: Tone;
  path: Point3[];
  span: Span;
  stayAtEnd?: boolean;
  dropAtEnd?: boolean;
}

interface LaneSlot {
  parked?: { at: Point3; label: string; tone: Tone };
  phases: PuckPhase[];
}

interface TimedNote {
  text: string;
  tone: Tone;
  at: number;
}

interface FileRowState {
  visible: boolean;
  visibleAt: number;
  done: boolean;
  doneAt: number;
}

interface EavesScreenState {
  line1: string;
  line2: string;
  tone: Tone;
  revealAt: number;
  fallbackLine1: string;
  fallbackLine2: string;
}

interface State {
  lanes: [LaneSlot, LaneSlot, LaneSlot];
  tapPuck?: PuckPhase;
  activeLinks: LinkId[];
  browserTone: Tone;
  wifiTone: Tone;
  serverTone: Tone;
  eavesdropperTone: Tone;
  eavesdropperDim: boolean;
  filePanelDim: boolean;
  files: [FileRowState, FileRowState, FileRowState, FileRowState];
  connectionNote?: TimedNote;
  securityNote?: TimedNote;
  dropAlert?: { text: string; at: number };
  browserNote?: TimedNote;
  eavesScreen: EavesScreenState;
}

type Version = "1.1" | "2";
type Transport = "tcp" | "udp";
type Broken = "none" | "drop" | "no-tls";
type Story = "http1" | "http2" | "drop-tcp" | "drop-udp" | "no-tls";

function lanePt(x: number, lane: 0 | 1 | 2, z = RAIL_Z): Point3 {
  return [x, LANE_Y[lane], z];
}

function emptyLanes(): [LaneSlot, LaneSlot, LaneSlot] {
  return [{ phases: [] }, { phases: [] }, { phases: [] }];
}

function defaultFiles(
  firstVisible: boolean,
): [FileRowState, FileRowState, FileRowState, FileRowState] {
  return [
    { visible: firstVisible, visibleAt: 0, done: false, doneAt: 0 },
    { visible: false, visibleAt: 0, done: false, doneAt: 0 },
    { visible: false, visibleAt: 0, done: false, doneAt: 0 },
    { visible: false, visibleAt: 0, done: false, doneAt: 0 },
  ];
}

function settleState(prev: State): State {
  const lanes = prev.lanes.map<LaneSlot>((slot) => {
    const last = slot.phases[slot.phases.length - 1];
    if (last) {
      if (last.stayAtEnd && !last.dropAtEnd) {
        return {
          parked: {
            at: last.path[last.path.length - 1],
            label: last.label,
            tone: last.tone,
          },
          phases: [],
        };
      }
      return { phases: [] };
    }
    return slot.parked ? { parked: { ...slot.parked }, phases: [] } : { phases: [] };
  }) as [LaneSlot, LaneSlot, LaneSlot];

  const files = prev.files.map((f) => ({
    visible: f.visible,
    visibleAt: 0,
    done: f.done,
    doneAt: 0,
  })) as [FileRowState, FileRowState, FileRowState, FileRowState];

  return {
    ...prev,
    lanes,
    tapPuck: undefined,
    activeLinks: [],
    files,
    connectionNote: prev.connectionNote
      ? { ...prev.connectionNote, at: 0 }
      : undefined,
    securityNote: prev.securityNote ? { ...prev.securityNote, at: 0 } : undefined,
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

/** The normal visit: TCP handshake, TLS handshake, then HTTP. */
function pageStory(version: Version): Step<State>[] {
  const ready: State = {
    lanes: emptyLanes(),
    activeLinks: [],
    browserTone: "neutral",
    wifiTone: "neutral",
    serverTone: "neutral",
    eavesdropperTone: "neutral",
    eavesdropperDim: false,
    filePanelDim: false,
    files: defaultFiles(true),
    eavesScreen: {
      line1: "STANDBY",
      line2: "Waiting on Wi-Fi",
      tone: "neutral",
      revealAt: 0,
      fallbackLine1: "STANDBY",
      fallbackLine2: "Waiting on Wi-Fi",
    },
  };

  const { steps, add } = storyFrom(
    `You open https://example.com on café Wi-Fi. First your browser and the server must set up a connection. Press Play to watch, using HTTP/${version}.`,
    ready,
  );

  const bToS = (lane: 0 | 1 | 2): Point3[] => [
    lanePt(BROWSER_PORT_X, lane),
    lanePt(WIFI_X, lane),
    lanePt(SERVER_PORT_X, lane),
  ];
  const sToB = (lane: 0 | 1 | 2): Point3[] => [
    lanePt(SERVER_PORT_X, lane),
    lanePt(WIFI_X, lane),
    lanePt(BROWSER_PORT_X, lane),
  ];

  add(
    {
      caption:
        "The TCP handshake starts. The browser sends SYN: I want to talk, and I will number my bytes starting from here.",
      duration: TRIP,
      tone: "active",
    },
    (s) => {
      s.lanes[1].phases = [
        { label: "SYN", tone: "active", path: bToS(1), span: [0, 1] },
      ];
      s.activeLinks = ACROSS;
    },
  );
  add(
    {
      caption: "The server replies SYN-ACK: got your number, and here is mine.",
      duration: TRIP,
      tone: "active",
    },
    (s) => {
      s.lanes[1].phases = [
        { label: "SYN-ACK", tone: "active", path: sToB(1), span: [0, 1] },
      ];
      s.activeLinks = ACROSS;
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
      s.lanes[1].phases = [
        { label: "ACK", tone: "active", path: bToS(1), span: [0, 1] },
      ];
      s.connectionNote = {
        text: "TCP connection open",
        tone: "success",
        at: 1,
      };
      s.activeLinks = ACROSS;
    },
  );
  add(
    {
      caption:
        "Now the TLS handshake. The browser says hello, lists the encryption methods it supports, and sends its key share.",
      duration: TRIP,
      tone: "active",
    },
    (s) => {
      s.lanes[1].phases = [
        { label: "Hello", tone: "active", path: bToS(1), span: [0, 1] },
      ];
      s.activeLinks = ACROSS;
    },
  );
  add(
    {
      caption:
        "The server sends its own key share and its certificate, proving it is really example.com. Both sides now hold the same secret, so anyone watching sees only scrambled bytes.",
      duration: TRIP,
      tone: "success",
    },
    (s) => {
      s.lanes[1].phases = [
        { label: "Hello + cert", tone: "active", path: sToB(1), span: [0, 1] },
      ];
      s.securityNote = {
        text: "Encrypted with TLS",
        tone: "success",
        at: 1,
      };
      s.eavesScreen = {
        line1: "a9f3 8c1d e402",
        line2: "Sees only scrambled bytes",
        tone: "neutral",
        revealAt: 1,
        fallbackLine1: "STANDBY",
        fallbackLine2: "Waiting on Wi-Fi",
      };
      s.activeLinks = ACROSS;
    },
  );
  add(
    {
      caption:
        "Now HTTP. The browser sends a request with method GET and path /. The server answers with status code 200 OK and the page's HTML.",
      duration: 2 * TRIP,
      tone: "active",
    },
    (s) => {
      s.lanes[1].phases = [
        { label: "GET /", tone: "active", path: bToS(1), span: [0, 0.5] },
        { label: "200 OK", tone: "success", path: sToB(1), span: [0.5, 1] },
      ];
      s.files[0].done = true;
      s.files[0].doneAt = 1;
      SUB_FILES.forEach((_, i) => {
        s.files[i + 1].visible = true;
        s.files[i + 1].visibleAt = Math.min(
          1,
          0.96 + ROW_STAGGER[i] / (2 * TRIP),
        );
      });
      s.activeLinks = ACROSS;
    },
  );

  if (version === "1.1") {
    const captions = [
      "The HTML needs three more files. One HTTP/1.1 connection carries one request at a time, so the browser asks for app.css and waits.",
      "Only once app.css has arrived can the browser ask for app.js.",
      "Then logo.png, after one more wait. Three files took three round trips, one after another.",
    ];
    SUB_FILES.forEach((file, i) => {
      add({ caption: captions[i], duration: 2 * TRIP, tone: "active" }, (s) => {
        s.lanes[1].phases = [
          {
            label: `GET /${file}`,
            tone: "active",
            path: bToS(1),
            span: [0, 0.5],
          },
          { label: file, tone: "success", path: sToB(1), span: [0.5, 1] },
        ];
        s.files[i + 1].done = true;
        s.files[i + 1].doneAt = 1;
        s.activeLinks = ACROSS;
      });
    });
    add(
      {
        caption:
          "The page is ready, but its files came one at a time. Browsers open up to six connections per site to work around this, each with its own handshakes.",
        duration: 400,
        tone: "success",
      },
      (s) => {
        s.browserTone = "success";
      },
    );
    return steps;
  }

  // HTTP/2: all three requests leave close together across the 3 parallel lanes,
  // and the responses return in parallel too. Times are in trips.
  const total = 2.8;
  add(
    {
      caption:
        "The HTML needs three more files. HTTP/2 sends all three requests at once on the same connection, and the responses share it too. This is multiplexing.",
      duration: total * TRIP,
      tone: "active",
    },
    (s) => {
      SUB_FILES.forEach((file, i) => {
        const lane = i as 0 | 1 | 2;
        const out = 0.2 * i;
        const back = 1.4 + 0.2 * i;
        s.lanes[lane].phases = [
          {
            label: `GET /${file}`,
            tone: "active",
            path: bToS(lane),
            span: [out / total, (out + 1) / total],
          },
          {
            label: file,
            tone: "success",
            path: sToB(lane),
            span: [back / total, (back + 1) / total],
          },
        ];
        s.files[i + 1].done = true;
        s.files[i + 1].doneAt = (back + 1) / total;
      });
      s.activeLinks = ACROSS;
    },
  );
  add(
    {
      caption:
        "The page is ready. The three files took one round trip instead of three, on one connection with one set of handshakes.",
      duration: 400,
      tone: "success",
    },
    (s) => {
      s.browserTone = "success";
    },
  );
  return steps;
}

/** Break it: one of three numbered packets is lost on the way. */
function dropStory(transport: Transport): Step<State>[] {
  const tcp = transport === "tcp";
  const ready: State = {
    lanes: [
      {
        parked: { at: lanePt(SERVER_DOCK_X, 0), label: "1", tone: "active" },
        phases: [],
      },
      {
        parked: { at: lanePt(SERVER_DOCK_X, 1), label: "2", tone: "active" },
        phases: [],
      },
      {
        parked: { at: lanePt(SERVER_DOCK_X, 2), label: "3", tone: "active" },
        phases: [],
      },
    ],
    activeLinks: [],
    browserTone: "neutral",
    wifiTone: "neutral",
    serverTone: "neutral",
    eavesdropperTone: "neutral",
    eavesdropperDim: true,
    filePanelDim: true,
    files: defaultFiles(false),
    connectionNote: tcp
      ? { text: "TCP connection open", tone: "success", at: 0 }
      : { text: "UDP: no connection", tone: "neutral", at: 0 },
    eavesScreen: {
      line1: "BYPASSED",
      line2: "Inactive in drop test",
      tone: "neutral",
      revealAt: 0,
      fallbackLine1: "BYPASSED",
      fallbackLine2: "Inactive in drop test",
    },
  };

  const { steps, add } = storyFrom(
    tcp
      ? "A TCP connection is open, and the server has three numbered packets to send. One will get lost on the way. Press Play."
      : "Now the same three packets go over UDP: no connection, no handshake, no acknowledgements. One will get lost on the way. Press Play.",
    ready,
  );

  const sending = 4 * LEG + 2 * STAGGER;
  const share = (ms: number) => ms / sending;
  const lostAt = share(STAGGER + 2 * LEG);

  add(
    {
      caption: tcp
        ? "The server sends packets 1, 2 and 3. Packet 2 is dropped at the café router, which happens when a network is busy or the signal is weak."
        : "The server sends packets 1, 2 and 3 straight away. Packet 2 is dropped at the café router.",
      duration: sending,
      tone: "failure",
    },
    (s) => {
      s.lanes[0].parked = undefined;
      s.lanes[0].phases = [
        {
          label: "1",
          tone: "active",
          path: [
            lanePt(SERVER_DOCK_X, 0),
            lanePt(WIFI_X, 0),
            lanePt(BROWSER_DOCK_X, 0),
          ],
          span: [0, share(4 * LEG)],
          stayAtEnd: true,
        },
      ];
      s.lanes[1].parked = undefined;
      s.lanes[1].phases = [
        {
          label: "2",
          tone: "failure",
          path: [lanePt(SERVER_DOCK_X, 1), lanePt(TRAPDOOR_X, 1)],
          span: [share(STAGGER), lostAt],
          dropAtEnd: true,
        },
      ];
      s.lanes[2].parked = undefined;
      s.lanes[2].phases = [
        {
          label: "3",
          tone: "active",
          path: [
            lanePt(SERVER_DOCK_X, 2),
            lanePt(WIFI_X, 2),
            lanePt(BROWSER_DOCK_X, 2),
          ],
          span: [share(2 * STAGGER), 1],
          stayAtEnd: true,
        },
      ];
      s.dropAlert = { text: "Packet 2 dropped here", at: lostAt };
      s.activeLinks = ACROSS;
    },
  );

  if (!tcp) {
    add(
      {
        caption:
          "The browser has 1 and 3, but not 2. UDP tells no one, so 2 never comes back. A video call can live with that. A web page cannot.",
        duration: 400,
        tone: "failure",
      },
      (s) => {
        s.browserNote = {
          text: "Has 1 and 3, not 2",
          tone: "failure",
          at: 0,
        };
        s.browserTone = "failure";
      },
    );
    return steps;
  }

  add(
    {
      caption:
        "The browser has 1 and 3, but not 2. Its acknowledgement tells the server what arrived, and 2 is not on the list.",
      duration: TRIP,
      tone: "active",
    },
    (s) => {
      s.browserNote = {
        text: "Has 1 and 3, not 2",
        tone: "failure",
        at: 0,
      };
      s.lanes[1].phases = [
        {
          label: "Got 1 and 3",
          tone: "active",
          path: [
            lanePt(BROWSER_PORT_X, 1),
            lanePt(WIFI_X, 1),
            lanePt(SERVER_PORT_X, 1),
          ],
          span: [0, 1],
        },
      ];
      s.activeLinks = ACROSS;
    },
  );
  add(
    {
      caption:
        "The server sees that 2 was never acknowledged and sends it again. This time it gets through.",
      duration: 3 * LEG,
      tone: "active",
    },
    (s) => {
      s.dropAlert = undefined;
      s.browserNote = undefined;
      s.lanes[1].phases = [
        {
          label: "2",
          tone: "active",
          path: [
            lanePt(SERVER_PORT_X, 1),
            lanePt(WIFI_X, 1),
            lanePt(BROWSER_DOCK_X, 1),
          ],
          span: [0, 1],
          stayAtEnd: true,
        },
      ];
      s.activeLinks = ACROSS;
    },
  );
  add(
    {
      caption:
        "All three packets are here. TCP hands over data only in order, so packet 3 had to wait for 2. That wait is head-of-line blocking.",
      duration: 400,
      tone: "success",
    },
    (s) => {
      for (const lane of s.lanes) {
        if (lane.parked) lane.parked.tone = "success";
      }
      s.browserNote = { text: "Has 1, 2 and 3", tone: "success", at: 0 };
      s.browserTone = "success";
    },
  );
  return steps;
}

/** Break it: the site uses plain HTTP, so the password travels as text. */
function plainStory(): Step<State>[] {
  const ready: State = {
    lanes: emptyLanes(),
    activeLinks: [],
    browserTone: "neutral",
    wifiTone: "neutral",
    serverTone: "neutral",
    eavesdropperTone: "neutral",
    eavesdropperDim: false,
    filePanelDim: true,
    files: defaultFiles(false),
    connectionNote: { text: "TCP connection open", tone: "success", at: 0 },
    securityNote: { text: "Not encrypted: no TLS", tone: "failure", at: 0 },
    eavesScreen: {
      line1: "SNIFFING...",
      line2: "Plain HTTP wire tap",
      tone: "neutral",
      revealAt: 0,
      fallbackLine1: "SNIFFING...",
      fallbackLine2: "Plain HTTP wire tap",
    },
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
      s.lanes[1].phases = [
        {
          label: "POST /login",
          tone: "active",
          path: [
            lanePt(BROWSER_PORT_X, 1),
            lanePt(WIFI_X, 1),
            lanePt(SERVER_PORT_X, 1),
          ],
          span: [0, 1],
        },
      ];
      s.tapPuck = {
        label: "POST /login",
        tone: "failure",
        path: [TAP_START, TAP_END],
        span: [0.5, 1],
      };
      s.activeLinks = [...ACROSS, "wifi-eavesdropper"];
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
      s.eavesdropperTone = "failure";
      s.eavesScreen = {
        line1: "password=hunter2",
        line2: "Reads plaintext copy",
        tone: "failure",
        revealAt: 0,
        fallbackLine1: "SNIFFING...",
        fallbackLine2: "Plain HTTP wire tap",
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
      s.lanes[1].phases = [
        {
          label: "200 OK",
          tone: "success",
          path: [
            lanePt(SERVER_PORT_X, 1),
            lanePt(WIFI_X, 1),
            lanePt(BROWSER_PORT_X, 1),
          ],
          span: [0, 1],
        },
      ];
      s.browserNote = { text: "Logged in", tone: "success", at: 1 };
      s.activeLinks = ACROSS;
    },
  );
  return steps;
}

function buildSteps(story: Story): Step<State>[] {
  switch (story) {
    case "http1":
      return pageStory("1.1");
    case "http2":
      return pageStory("2");
    case "drop-tcp":
      return dropStory("tcp");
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
  el: SVGGElement | null,
  labelEl: SVGTextElement | null,
  slot: LaneSlot,
  progress: number,
) {
  if (!el) return;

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
    return;
  }

  let active: PuckPhase | null = null;
  for (const phase of slot.phases) {
    if (progress >= phase.span[0]) {
      active = phase;
    }
  }

  if (!active) {
    moveGroupTo(el, PUCK_ART.origin, PUCK_ART.origin, PROJECTION, false, 0);
    return;
  }

  const [start, end] = active.span;
  const spanLen = Math.max(1e-4, end - start);
  const rawU = Math.min(1, Math.max(0, (progress - start) / spanLen));

  el.setAttribute("data-tone", active.tone);
  if (labelEl) {
    labelEl.textContent = active.label;
    labelEl.setAttribute("data-tone", active.tone);
  }

  if (active.dropAtEnd) {
    if (rawU >= 1) {
      moveGroupTo(el, PUCK_ART.origin, PUCK_ART.origin, PROJECTION, false, 0);
      return;
    }
    const travelU = Math.min(1, rawU / 0.78);
    const pos = samplePath3(active.path, easeInOut(travelU));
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
    return;
  }

  if (rawU >= 1 && !active.stayAtEnd) {
    moveGroupTo(el, PUCK_ART.origin, PUCK_ART.origin, PROJECTION, false, 0);
    return;
  }

  const pos = samplePath3(active.path, easeInOut(rawU));
  const opacity =
    !active.stayAtEnd && rawU > 0.92
      ? Math.max(0, (1 - rawU) / 0.08)
      : 1;
  moveGroupTo(el, PUCK_ART.origin, pos, PROJECTION, true, opacity);
}

function PuckGroup({
  groupRef,
  labelRef,
}: {
  groupRef: React.RefObject<SVGGElement | null>;
  labelRef: React.RefObject<SVGTextElement | null>;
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

export default function HttpAndProtocols() {
  const [version, setVersion] = useState<Version>("1.1");
  const [broken, setBroken] = useState<Broken>("none");
  const [transport, setTransport] = useState<Transport>("tcp");

  const story: Story =
    broken === "drop"
      ? transport === "udp"
        ? "drop-udp"
        : "drop-tcp"
      : broken === "no-tls"
        ? "no-tls"
        : version === "2"
          ? "http2"
          : "http1";
  const steps = useMemo(() => buildSteps(story), [story]);
  const sim = useSimulation(steps);
  const { state, move } = sim;

  const lane0Ref = useRef<SVGGElement | null>(null);
  const lane1Ref = useRef<SVGGElement | null>(null);
  const lane2Ref = useRef<SVGGElement | null>(null);
  const lane0LabelRef = useRef<SVGTextElement | null>(null);
  const lane1LabelRef = useRef<SVGTextElement | null>(null);
  const lane2LabelRef = useRef<SVGTextElement | null>(null);
  const tapPuckRef = useRef<SVGGElement | null>(null);
  const tapLabelRef = useRef<SVGTextElement | null>(null);

  const connNoteRef = useRef<SVGGElement | null>(null);
  const secNoteRef = useRef<SVGGElement | null>(null);
  const dropNoteRef = useRef<SVGGElement | null>(null);
  const dropLampRef = useRef<SVGGElement | null>(null);
  const browserNoteRef = useRef<SVGGElement | null>(null);
  const eavesLiveRef = useRef<SVGGElement | null>(null);
  const eavesFallbackRef = useRef<SVGGElement | null>(null);

  const fileRow0Ref = useRef<SVGGElement | null>(null);
  const fileRow1Ref = useRef<SVGGElement | null>(null);
  const fileRow2Ref = useRef<SVGGElement | null>(null);
  const fileRow3Ref = useRef<SVGGElement | null>(null);
  const fileCheck0Ref = useRef<SVGGElement | null>(null);
  const fileCheck1Ref = useRef<SVGGElement | null>(null);
  const fileCheck2Ref = useRef<SVGGElement | null>(null);
  const fileCheck3Ref = useRef<SVGGElement | null>(null);
  const fileLamp0Ref = useRef<SVGGElement | null>(null);
  const fileLamp1Ref = useRef<SVGGElement | null>(null);
  const fileLamp2Ref = useRef<SVGGElement | null>(null);
  const fileLamp3Ref = useRef<SVGGElement | null>(null);

  const durationSeconds = typeof move.duration === "number" ? move.duration : 0;
  const stepKey = `${story}:${sim.index}`;

  useStepAnimation(stepKey, durationSeconds, (progress) => {
    updatePuckEl(
      lane0Ref.current,
      lane0LabelRef.current,
      state.lanes[0],
      progress,
    );
    updatePuckEl(
      lane1Ref.current,
      lane1LabelRef.current,
      state.lanes[1],
      progress,
    );
    updatePuckEl(
      lane2Ref.current,
      lane2LabelRef.current,
      state.lanes[2],
      progress,
    );

    const tapSlot: LaneSlot = state.tapPuck
      ? { phases: [state.tapPuck] }
      : { phases: [] };
    updatePuckEl(tapPuckRef.current, tapLabelRef.current, tapSlot, progress);

    if (connNoteRef.current) {
      const show = Boolean(
        state.connectionNote && progress >= state.connectionNote.at,
      );
      connNoteRef.current.setAttribute("opacity", show ? "1" : "0");
    }
    if (secNoteRef.current) {
      const show = Boolean(
        state.securityNote && progress >= state.securityNote.at,
      );
      secNoteRef.current.setAttribute("opacity", show ? "1" : "0");
    }
    const dropShown = Boolean(
      state.dropAlert && progress >= state.dropAlert.at,
    );
    if (dropNoteRef.current) {
      dropNoteRef.current.setAttribute("opacity", dropShown ? "1" : "0");
    }
    if (dropLampRef.current) {
      dropLampRef.current.setAttribute(
        "data-tone",
        dropShown ? "failure" : "neutral",
      );
    }
    if (browserNoteRef.current) {
      const show = Boolean(
        state.browserNote && progress >= state.browserNote.at,
      );
      browserNoteRef.current.setAttribute("opacity", show ? "1" : "0");
    }

    const eavesRevealed = progress >= state.eavesScreen.revealAt;
    if (eavesLiveRef.current) {
      eavesLiveRef.current.setAttribute("opacity", eavesRevealed ? "1" : "0");
    }
    if (eavesFallbackRef.current) {
      eavesFallbackRef.current.setAttribute(
        "opacity",
        eavesRevealed ? "0" : "1",
      );
    }

    const rowRefs = [fileRow0Ref, fileRow1Ref, fileRow2Ref, fileRow3Ref];
    const checkRefs = [
      fileCheck0Ref,
      fileCheck1Ref,
      fileCheck2Ref,
      fileCheck3Ref,
    ];
    const lampRefs = [fileLamp0Ref, fileLamp1Ref, fileLamp2Ref, fileLamp3Ref];
    state.files.forEach((f, i) => {
      const rowShown = f.visible && progress >= f.visibleAt;
      const doneShown = f.done && progress >= f.doneAt;
      rowRefs[i].current?.setAttribute("opacity", rowShown ? "1" : "0");
      checkRefs[i].current?.setAttribute("opacity", doneShown ? "1" : "0");
      lampRefs[i].current?.setAttribute(
        "data-tone",
        doneShown ? "success" : rowShown ? "active" : "neutral",
      );
    });
  });

  const toggle = (next: Exclude<Broken, "none">) => {
    setBroken((current) => (current === next ? "none" : next));
    setTransport("tcp");
  };

  // The HTTP version only shapes the normal visit, so choosing one leaves any
  // "Break it" scenario.
  const chooseVersion = (next: Version) => {
    setVersion(next);
    setBroken("none");
  };

  const leftActive = state.activeLinks.includes("browser-wifi");
  const rightActive = state.activeLinks.includes("wifi-server");
  const tapActive = state.activeLinks.includes("wifi-eavesdropper");

  const rowRefs = [fileRow0Ref, fileRow1Ref, fileRow2Ref, fileRow3Ref];
  const checkRefs = [
    fileCheck0Ref,
    fileCheck1Ref,
    fileCheck2Ref,
    fileCheck3Ref,
  ];
  const lampRefs = [fileLamp0Ref, fileLamp1Ref, fileLamp2Ref, fileLamp3Ref];

  return (
    <SimulationFrame
      sim={sim}
      title="Open example.com over HTTPS"
      options={
        <OptionGroup
          label="HTTP version"
          value={version}
          options={[
            { value: "1.1", label: "1.1" },
            { value: "2", label: "2" },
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
                { value: "udp", label: "UDP" },
              ]}
              onChange={setTransport}
            />
          )}
        </>
      }
    >
      <IsoSimulationStage
        width={VIEW_W}
        height={VIEW_H}
        label="Protocol Test Tunnel isometric engineering bench showing Browser, Café Wi-Fi relay bridge, Eavesdropper tap console, and Server rack"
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

        {/* Browser status strip (Logged in / Has 1 and 3, not 2 / Has 1, 2 and 3) */}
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

        {/* 6. Moving packet pucks along the 3D rail (lanes 0, 1, 2) */}
        <PuckGroup groupRef={lane0Ref} labelRef={lane0LabelRef} />
        <PuckGroup groupRef={lane1Ref} labelRef={lane1LabelRef} />
        <PuckGroup groupRef={lane2Ref} labelRef={lane2LabelRef} />

        {/* 7. Café Wi-Fi front gantry pillar & overhead relay bridge (over pucks) */}
        <g>
          {WIFI_BRIDGE_BODY}
          <g
            className="iso-sim-lamp"
            data-tone={leftActive || rightActive ? "active" : state.wifiTone}
          >
            <Solid paths={WIFI_ART.bridge.lamp} tone="mid" crease="none" />
          </g>
          <Solid paths={TAP_ART.clamp} tone="mid" crease="faint" />
        </g>

        {/* 8. Tap-wire copied packet puck (plain HTTP) */}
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

        {/* 10. 4-row File Status Panel beside Browser */}
        <g className={state.filePanelDim ? "iso-sim-dim" : "iso-sim-live"}>
          <Solid paths={FILE_PANEL_ART.slab} tone="mid" crease="faint" />
          <Line d={FILE_PANEL_ART.groove} tone="faint" />
          <FaceText transform={FILE_PANEL_ART.header} size={2.8} tone="lo">
            PAGE FILES
          </FaceText>
          {FILE_PANEL_ART.rows.map((row, i) => (
            <g key={PAGE_FILES[i]}>
              <Line d={row.rule} tone="faint" />
              <g ref={rowRefs[i]} opacity="0">
                <g
                  ref={lampRefs[i]}
                  className="iso-sim-lamp"
                  data-tone="neutral"
                >
                  <Solid paths={row.lamp} tone="mid" crease="none" />
                </g>
                <FaceText transform={row.nameMatrix} size={3.4} tone="hi">
                  {PAGE_FILES[i]}
                </FaceText>
                <g ref={checkRefs[i]} opacity="0">
                  <text
                    className="iso-face-text iso-sim-text"
                    data-tone="success"
                    transform={row.checkMatrix}
                    fontSize={3.6}
                    textAnchor="end"
                  >
                    ✓
                  </text>
                </g>
              </g>
            </g>
          ))}
        </g>

        {/* 11. Eavesdropper tap console (front-center) with recessed readout display */}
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
