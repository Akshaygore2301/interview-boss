"use client";

import * as React from "react";
import { useMemo, useRef, useState } from "react";
import type { Point3 } from "@/components/analogy/iso/iso-kit";
import type { ChassisArt, PuckArt } from "@/components/analogy/iso/parts";
import { Dots, FaceText, Line, Solid } from "@/components/analogy/iso/react/draw";
import { BreakItButton } from "@/components/simulation/controls";
import {
  easeInOut,
  IsoSimulationStage,
  moveGroupTo,
  samplePath3,
  useStepAnimation,
} from "@/components/simulation/IsoSimulationStage";
import { SimulationFrame } from "@/components/simulation/SimulationFrame";
import type { Tone } from "@/components/simulation/useSimulation";
import {
  useSimulation,
  type Step,
} from "@/components/simulation/useSimulation";
import {
  ABOVE_LAPTOP,
  BASE_ART,
  BENCH_MARKINGS,
  BRIDGE_ART,
  CONDUIT_ART,
  DNS_ART,
  DNS_PORT,
  HEIGHT,
  HOME_ART,
  HOME_RAIL,
  ISP_ART,
  ISP_HUB,
  ISP_RAIL,
  ISP_TURN,
  JUNCTION_PADS,
  LAPTOP_ART,
  LAPTOP_CORNER,
  LAPTOP_RAIL,
  LAPTOP_SLOTS,
  LOW_1_RAIL,
  LOW_2_RAIL,
  LOW_ENTRY,
  LOW_EXIT,
  P,
  PUCK_ANSWER,
  PUCK_ORIGIN,
  PUCK_PIECE,
  PUCK_QUERY,
  PUCK_REQUEST,
  RELAY_ARTS,
  SERVER_ART,
  SERVER_HUB,
  SERVER_PORT,
  SERVER_SLOTS,
  SERVER_TOP_CENTER,
  SPUR_CONDUITS,
  TOP_1_RAIL,
  TOP_2_RAIL,
  TOP_ENTRY,
  TOP_EXIT,
  WIDTH,
  type LinkId,
} from "./geometry";

const IP = "203.0.113.10";

const LINK_IDS: LinkId[] = [
  "laptop-home",
  "home-isp",
  "isp-dns",
  "isp-top",
  "top-top",
  "top-server",
  "isp-low",
  "low-low",
  "low-server",
];

const TOP_ROUTE: LinkId[] = ["isp-top", "top-top", "top-server"];
const LOW_ROUTE: LinkId[] = ["isp-low", "low-low", "low-server"];
const TO_ISP: LinkId[] = ["laptop-home", "home-isp"];

const OUT_TO_ISP: Point3[] = [
  ABOVE_LAPTOP,
  LAPTOP_CORNER,
  LAPTOP_RAIL,
  HOME_RAIL,
  ISP_RAIL,
  ISP_TURN,
  ISP_HUB,
];
const BACK_FROM_ISP: Point3[] = [
  ISP_HUB,
  ISP_TURN,
  ISP_RAIL,
  HOME_RAIL,
  LAPTOP_RAIL,
  LAPTOP_CORNER,
];

const TOP_OUT: Point3[] = [TOP_ENTRY, TOP_1_RAIL, TOP_2_RAIL, TOP_EXIT];
const LOW_OUT: Point3[] = [LOW_ENTRY, LOW_1_RAIL, LOW_2_RAIL, LOW_EXIT];
const TOP_BACK: Point3[] = [TOP_EXIT, TOP_2_RAIL, TOP_1_RAIL, TOP_ENTRY];
const LOW_BACK: Point3[] = [LOW_EXIT, LOW_2_RAIL, LOW_1_RAIL, LOW_ENTRY];

type Packet = { path: Point3[]; visible: boolean; tone?: Tone };

type State = {
  query: Packet;
  answer: Packet;
  request: Packet;
  pieces: [Packet, Packet, Packet];
  /** Start delays for pieces 1-3, as a share of the step's movement. */
  pieceDelays: [number, number, number];
  activeLinks: LinkId[];
  knowsAddress: boolean;
  dnsTone: Tone;
  serverTone: Tone;
  laptopTone: Tone;
  laptopNote?: { text: string; tone: Tone };
  serverNote?: string;
};

type Scenario = "normal" | "cut" | "dns-down";

const hidden = (at: Point3): Packet => ({ path: [at], visible: false });

const start: State = {
  query: hidden(ABOVE_LAPTOP),
  answer: hidden(DNS_PORT),
  request: hidden(ABOVE_LAPTOP),
  pieces: [
    hidden(SERVER_TOP_CENTER),
    hidden(SERVER_TOP_CENTER),
    hidden(SERVER_TOP_CENTER),
  ],
  pieceDelays: [0, 0, 0],
  activeLinks: [],
  knowsAddress: false,
  dnsTone: "neutral",
  serverTone: "neutral",
  laptopTone: "neutral",
};

function buildSteps(scenario: Scenario): Step<State>[] {
  const dnsDown = scenario === "dns-down";
  const cut = scenario === "cut";
  const routeOut = cut ? LOW_OUT : TOP_OUT;
  const routeOutLinks = cut ? LOW_ROUTE : TOP_ROUTE;

  const ready: State = { ...start, dnsTone: dnsDown ? "failure" : "neutral" };

  const asking: State = {
    ...ready,
    query: {
      path: [...OUT_TO_ISP, DNS_PORT],
      visible: true,
      tone: dnsDown ? "failure" : "active",
    },
    activeLinks: [...TO_ISP, "isp-dns"],
    dnsTone: dnsDown ? "failure" : "active",
  };

  const steps: Step<State>[] = [
    {
      caption: dnsDown
        ? "The DNS server is down. Press Play to see what happens when you visit example.com anyway."
        : cut
          ? "A cable between two routers has been cut. Press Play to see whether your visit to example.com still works."
          : "You type example.com into your browser and press Enter. Press Play to follow what happens next.",
      state: ready,
    },
    {
      caption: dnsDown
        ? "Your laptop asks the DNS server for the IP address of example.com. But the DNS server is not answering."
        : "Computers find each other by number, not by name. So your laptop first asks a DNS server: what is the IP address of example.com?",
      state: asking,
      duration: 1800,
      tone: dnsDown ? "failure" : "active",
    },
  ];

  if (dnsDown) {
    const noAnswer: State = {
      ...asking,
      query: { path: [DNS_PORT], visible: false },
      activeLinks: [],
      laptopNote: { text: "Waiting for an answer…", tone: "neutral" },
    };
    steps.push(
      {
        caption:
          "No answer comes back. Without an IP address, your laptop has nowhere to send its request.",
        state: noAnswer,
        duration: 600,
        tone: "failure",
      },
      {
        caption: `The browser gives up and shows an error. The server at ${IP} was fine the whole time: only the name lookup failed.`,
        state: {
          ...noAnswer,
          laptopTone: "failure",
          laptopNote: { text: "This site can't be reached", tone: "failure" },
        },
        duration: 600,
        tone: "failure",
      },
    );
    return steps;
  }

  const answered: State = {
    ...asking,
    query: { path: [DNS_PORT], visible: false },
    answer: {
      path: [DNS_PORT, ...BACK_FROM_ISP, ABOVE_LAPTOP],
      visible: true,
      tone: "success",
    },
    activeLinks: [...TO_ISP, "isp-dns"],
    dnsTone: "neutral",
    knowsAddress: true,
  };

  const sent: State = {
    ...answered,
    answer: { path: [ABOVE_LAPTOP], visible: false },
    request: {
      path: [...OUT_TO_ISP, ...routeOut, SERVER_HUB, SERVER_PORT],
      visible: true,
      tone: "active",
    },
    activeLinks: [...TO_ISP, ...routeOutLinks],
  };

  const found: State = {
    ...sent,
    request: { path: [SERVER_PORT], visible: false },
    activeLinks: [],
    serverTone: "active",
    serverNote: "Found the page",
  };

  const split: State = {
    ...found,
    pieces: [
      { path: [SERVER_TOP_CENTER, SERVER_SLOTS[0]], visible: true, tone: "active" },
      { path: [SERVER_TOP_CENTER, SERVER_SLOTS[1]], visible: true, tone: "active" },
      { path: [SERVER_TOP_CENTER, SERVER_SLOTS[2]], visible: true, tone: "active" },
    ],
  };

  // On the normal map pieces 1 and 3 take the top route and piece 2 the
  // bottom one, starting first, so it arrives first. With the top cable cut,
  // all three go the bottom way and arrive in order.
  const back = (from: Point3, route: Point3[], slot: Point3): Packet => ({
    path: [from, SERVER_PORT, SERVER_HUB, ...route, ...BACK_FROM_ISP, slot],
    visible: true,
    tone: "active",
  });

  const travelled: State = {
    ...split,
    serverTone: "neutral",
    serverNote: undefined,
    pieces: cut
      ? [
          back(SERVER_SLOTS[0], LOW_BACK, LAPTOP_SLOTS[0]),
          back(SERVER_SLOTS[1], LOW_BACK, LAPTOP_SLOTS[1]),
          back(SERVER_SLOTS[2], LOW_BACK, LAPTOP_SLOTS[2]),
        ]
      : [
          back(SERVER_SLOTS[0], TOP_BACK, LAPTOP_SLOTS[1]),
          back(SERVER_SLOTS[1], LOW_BACK, LAPTOP_SLOTS[0]),
          back(SERVER_SLOTS[2], TOP_BACK, LAPTOP_SLOTS[2]),
        ],
    pieceDelays: cut ? [0, 0.12, 0.24] : [0.12, 0, 0.24],
    activeLinks: cut
      ? [...LOW_ROUTE, ...TO_ISP]
      : [...TOP_ROUTE, ...LOW_ROUTE, ...TO_ISP],
  };

  const done: Packet[] = LAPTOP_SLOTS.map((slot) => ({
    path: [slot],
    visible: true,
    tone: "success",
  }));
  const loaded: State = {
    ...travelled,
    pieces: [done[0], done[1], done[2]],
    pieceDelays: [0, 0, 0],
    activeLinks: [],
    laptopTone: "success",
    laptopNote: { text: "Page loaded", tone: "success" },
  };

  steps.push(
    {
      caption: `The DNS server replies with the address: ${IP}. Now your laptop knows where example.com lives.`,
      state: answered,
      duration: 1800,
      tone: "success",
    },
    {
      caption: cut
        ? "Your request heads for the server. The usual top route is broken, so the routers send it along the bottom route instead."
        : "Your laptop sends its request to that address. It hops from router to router, and each router only decides the next hop.",
      state: sent,
      duration: 2400,
      tone: "active",
    },
    {
      caption:
        "The server receives your request and finds the page you asked for.",
      state: found,
      duration: 400,
    },
    {
      caption:
        "The page is too big to send in one piece, so the server cuts it into numbered packets. Each one carries your laptop's address.",
      state: split,
      duration: 500,
      tone: "active",
    },
    {
      caption: cut
        ? "Every packet takes the bottom route around the broken cable. The trip is a little longer, but nothing is lost."
        : "Each packet travels on its own, so packets from the same page can take different routes and arrive out of order.",
      state: travelled,
      duration: 3600,
      tone: "active",
    },
    {
      caption: cut
        ? "Your laptop checks the numbers, finds every packet, and the page appears. The internet routed around the damage."
        : "Your laptop puts the packets back in order using their numbers, and the page appears. All of this took a fraction of a second.",
      state: loaded,
      duration: 500,
      tone: "success",
    },
  );
  return steps;
}

function ChassisUnit({
  art,
  lampTone = "neutral",
  children,
}: {
  art: ChassisArt;
  lampTone?: Tone;
  children?: React.ReactNode;
}) {
  return (
    <g>
      <Solid paths={art.body} tone="hi" crease="faint" />
      <Line d={art.seam} tone="faint" />
      <Solid paths={art.cap} tone="hi" crease="lo" />
      <Line d={art.groove} tone="faint" />
      {art.vents ? <Line d={art.vents} tone="lo" /> : null}
      <Dots points={art.screws} size={0.55} tone="mid" />
      <g className="iso-sim-lamp" data-tone={lampTone}>
        <Solid paths={art.lamp} tone="hi" crease="none" />
      </g>
      {children}
    </g>
  );
}

function PuckSprite({
  puckRef,
  art,
  textTransform,
  label,
  tone = "active",
}: {
  puckRef: React.RefObject<SVGGElement | null>;
  art: PuckArt;
  textTransform: string;
  label: string;
  tone?: Tone;
}) {
  return (
    <g ref={puckRef} className="iso-sim-puck" data-tone={tone} opacity="0">
      <path className="iso-halo" d={art.halo} />
      <Solid paths={art.box} tone="hi" crease="lo" />
      <Line d={art.label} tone="faint" />
      <FaceText transform={textTransform} size={6.2} tone="hi" anchor="middle">
        {label}
      </FaceText>
    </g>
  );
}

export default function HowTheInternetWorks() {
  const [scenario, setScenario] = useState<Scenario>("normal");
  const steps = useMemo(() => buildSteps(scenario), [scenario]);
  const sim = useSimulation(steps);
  const { state, move } = sim;

  const queryRef = useRef<SVGGElement>(null);
  const answerRef = useRef<SVGGElement>(null);
  const requestRef = useRef<SVGGElement>(null);
  const piece0Ref = useRef<SVGGElement>(null);
  const piece1Ref = useRef<SVGGElement>(null);
  const piece2Ref = useRef<SVGGElement>(null);

  const durationSeconds = typeof move.duration === "number" ? move.duration : 0;
  const stepKey = `${scenario}-${sim.index}`;

  useStepAnimation(stepKey, durationSeconds, (raw) => {
    const t = easeInOut(raw);
    moveGroupTo(
      queryRef.current,
      PUCK_ORIGIN,
      samplePath3(state.query.path, t),
      P,
      state.query.visible,
    );
    moveGroupTo(
      answerRef.current,
      PUCK_ORIGIN,
      samplePath3(state.answer.path, t),
      P,
      state.answer.visible,
    );
    moveGroupTo(
      requestRef.current,
      PUCK_ORIGIN,
      samplePath3(state.request.path, t),
      P,
      state.request.visible,
    );

    const refs = [piece0Ref.current, piece1Ref.current, piece2Ref.current];
    for (let i = 0; i < 3; i++) {
      const piece = state.pieces[i];
      const delay = state.pieceDelays[i];
      const local =
        raw >= 1
          ? 1
          : delay < 1
            ? Math.min(1, Math.max(0, (raw - delay) / (1 - delay)))
            : 1;
      moveGroupTo(
        refs[i],
        PUCK_ORIGIN,
        samplePath3(piece.path, easeInOut(local)),
        P,
        piece.visible,
      );
    }
  });

  const toggle = (next: Scenario) =>
    setScenario((current) => (current === next ? "normal" : next));

  const cut = scenario === "cut";
  const dnsDown = scenario === "dns-down";

  const linkState = (id: LinkId) =>
    cut && id === "top-top"
      ? "broken"
      : state.activeLinks.includes(id)
        ? "active"
        : "idle";

  const homeTone: Tone =
    state.activeLinks.includes("laptop-home") ||
    state.activeLinks.includes("home-isp")
      ? "active"
      : "neutral";
  const ispTone: Tone = state.activeLinks.some(
    (id) =>
      id === "home-isp" ||
      id === "isp-dns" ||
      id === "isp-top" ||
      id === "isp-low",
  )
    ? "active"
    : "neutral";
  const top1Tone: Tone = cut
    ? "failure"
    : state.activeLinks.includes("isp-top") ||
        state.activeLinks.includes("top-top")
      ? "active"
      : "neutral";
  const top2Tone: Tone = cut
    ? "failure"
    : state.activeLinks.includes("top-top") ||
        state.activeLinks.includes("top-server")
      ? "active"
      : "neutral";
  const low1Tone: Tone =
    state.activeLinks.includes("isp-low") ||
    state.activeLinks.includes("low-low")
      ? "active"
      : "neutral";
  const low2Tone: Tone =
    state.activeLinks.includes("low-low") ||
    state.activeLinks.includes("low-server")
      ? "active"
      : "neutral";

  return (
    <SimulationFrame
      sim={sim}
      title="Follow one visit to example.com"
      breakIt={
        <>
          <BreakItButton
            active={scenario === "cut"}
            onClick={() => toggle("cut")}
          >
            Cut a cable
          </BreakItButton>
          <BreakItButton
            active={scenario === "dns-down"}
            onClick={() => toggle("dns-down")}
          >
            DNS down
          </BreakItButton>
        </>
      }
    >
      <IsoSimulationStage
        width={WIDTH}
        height={HEIGHT}
        label="Network Switching Bench isometric simulation showing how a browser request travels from your laptop through DNS and routers to example.com"
      >
        {/* 1. Bench plinth */}
        <path className="iso-halo" d={BASE_ART.halo} />
        {BASE_ART.feet.map((foot, i) => (
          <g key={i}>
            <Solid paths={foot[0]} tone="mid" crease="faint" />
            <Solid paths={foot[1]} tone="mid" crease="faint" />
          </g>
        ))}
        <Solid paths={BASE_ART.slab} tone="hi" crease="lo" />
        <Line d={BASE_ART.groove} tone="faint" />
        <Line d={BENCH_MARKINGS.zoneLines} tone="faint" dashed />
        <Line d={BASE_ART.screwRings} tone="faint" />
        <Dots points={BASE_ART.screws} size={0.7} tone="mid" />
        <Solid paths={BASE_ART.label} tone="mid" crease="faint" />
        <Line d={BASE_ART.labelLine} tone="faint" />
        <Dots points={BASE_ART.labelScrews} size={0.5} tone="mid" />
        <FaceText transform={BENCH_MARKINGS.plateText} size={5.2} tone="mid">
          SWITCHING BENCH
        </FaceText>

        {/* 2. Raised conduit rail network */}
        <Line d={SPUR_CONDUITS} tone="lo" />
        {LINK_IDS.map((id) => {
          const track = CONDUIT_ART[id];
          const status = linkState(id);
          const railTone =
            status === "broken" ? "red" : status === "active" ? "blue" : "lo";
          const tieTone =
            status === "broken"
              ? "red"
              : status === "active"
                ? "blue"
                : "faint";
          return (
            <g key={id}>
              <Line d={track.ties} tone={tieTone} />
              <Line
                d={track.railA}
                tone={railTone}
                dashed={status === "broken"}
              />
              <Line
                d={track.railB}
                tone={railTone}
                dashed={status === "broken"}
              />
              {status === "active" ? (
                <Line d={track.center} tone="blue" flow />
              ) : null}
            </g>
          );
        })}
        {JUNCTION_PADS.map((pad, i) => (
          <Solid key={i} paths={pad} tone="mid" crease="faint" />
        ))}

        {/* 3. Back-left: Laptop 3-slot receiving bay */}
        <g>
          <Solid paths={LAPTOP_ART.tray} tone="mid" crease="faint" />
          {LAPTOP_ART.traySlots.map((slot, i) => (
            <Line key={i} d={slot} tone="lo" />
          ))}
          {LAPTOP_ART.trayLabels.map((tx, i) => (
            <FaceText key={i} transform={tx} size={5.5} tone="lo" anchor="middle">
              {String(i + 1)}
            </FaceText>
          ))}
        </g>

        {/* 4. Back-center: Raised DNS lookup drum / server */}
        <g className={dnsDown ? "iso-sim-dim" : "iso-sim-live"}>
          <ChassisUnit art={DNS_ART.chassis} lampTone={state.dnsTone}>
            <Solid paths={DNS_ART.drum} tone="hi" crease="lo" />
            <Line d={DNS_ART.drumKnurl} tone="faint" />
            <Line d={DNS_ART.drumBand} tone="lo" />
            <Solid paths={DNS_ART.drumCap} tone="hi" crease="faint" />
            <Line d={DNS_ART.drumRing} tone="lo" />
          </ChassisUnit>
        </g>
        <FaceText transform={DNS_ART.label} size={6.5} tone="hi">
          DNS SERVER
        </FaceText>
        <FaceText transform={DNS_ART.sublabel} size={5.2} tone="mid">
          NAMES -&gt; IP
        </FaceText>

        {/* 5. Upper 2-hop router rail + physical bridge gate */}
        <g>
          <ChassisUnit art={RELAY_ARTS.top1.chassis} lampTone={top1Tone} />
          <FaceText transform={RELAY_ARTS.top1.label} size={5.8} tone="mid">
            ROUTER
          </FaceText>

          {/* Physical bridge gate between TOP_1 and TOP_2 */}
          <g>
            <Line d={BRIDGE_ART.trench} tone={cut ? "red" : "lo"} />
            <Line d={BRIDGE_ART.trenchHatch} tone={cut ? "red" : "faint"} />
            <Solid paths={BRIDGE_ART.pierLeft} tone="hi" crease="faint" />
            <g className="iso-sim-lamp" data-tone={cut ? "failure" : "neutral"}>
              <Solid paths={BRIDGE_ART.tripLamp} tone="hi" crease="none" />
            </g>
            {cut ? (
              <g>
                <Line d={BRIDGE_ART.cutGapLine} tone="red" dashed />
                <g className="iso-solid">
                  <path className="iso-fill" d={BRIDGE_ART.openLeft.fill} />
                  <path className="iso-shade" data-shade="1" d={BRIDGE_ART.openLeft.front} />
                  <path className="iso-top" d={BRIDGE_ART.openLeft.top} />
                  <path
                    className="iso-line iso-edge"
                    data-tone="red"
                    d={BRIDGE_ART.openLeft.outline}
                  />
                </g>
                <g className="iso-solid">
                  <path className="iso-fill" d={BRIDGE_ART.openRight.fill} />
                  <path className="iso-shade" data-shade="1" d={BRIDGE_ART.openRight.front} />
                  <path className="iso-top" d={BRIDGE_ART.openRight.top} />
                  <path
                    className="iso-line iso-edge"
                    data-tone="red"
                    d={BRIDGE_ART.openRight.outline}
                  />
                </g>
                <text
                  className="iso-face-text iso-sim-text"
                  data-tone="failure"
                  transform={BRIDGE_ART.cutLabel}
                  fontSize={5.5}
                >
                  CUT
                </text>
              </g>
            ) : (
              <g>
                <Solid paths={BRIDGE_ART.closedLeft} tone="hi" crease="faint" />
                <Solid paths={BRIDGE_ART.closedRight} tone="hi" crease="faint" />
                <Line
                  d={BRIDGE_ART.closedRails}
                  tone={state.activeLinks.includes("top-top") ? "blue" : "lo"}
                />
              </g>
            )}
            <Solid paths={BRIDGE_ART.pierRight} tone="hi" crease="faint" />
          </g>

          <ChassisUnit art={RELAY_ARTS.top2.chassis} lampTone={top2Tone} />
          <FaceText transform={RELAY_ARTS.top2.label} size={5.8} tone="mid">
            ROUTER
          </FaceText>
        </g>

        {/* 6. Main trunk: Laptop console, Home router, ISP router */}
        <g>
          <ChassisUnit art={LAPTOP_ART.chassis} lampTone={state.laptopTone}>
            <Line d={LAPTOP_ART.keyboard} tone="lo" />
            <g className="iso-solid">
              <path className="iso-fill" d={LAPTOP_ART.lidFill} />
              <path className="iso-shade" data-shade="2" d={LAPTOP_ART.lidFill} />
              <path className="iso-top" d={LAPTOP_ART.lidScreen} />
              <path className="iso-line" data-tone="lo" d={LAPTOP_ART.lidScreen} />
              <path className="iso-line" data-tone="mid" d={LAPTOP_ART.lidLines} />
              <path
                className="iso-line iso-edge"
                data-tone="hi"
                d={LAPTOP_ART.lidFill}
              />
            </g>
          </ChassisUnit>
          <FaceText transform={LAPTOP_ART.label} size={6.5} tone="hi">
            YOUR LAPTOP
          </FaceText>
          {state.knowsAddress ? (
            <text
              className="iso-face-text iso-sim-text"
              data-tone="success"
              transform={LAPTOP_ART.ipNote}
              fontSize={6}
            >
              {`example.com = ${IP}`}
            </text>
          ) : null}
          {state.laptopNote ? (
            <text
              className="iso-face-text iso-sim-text"
              data-tone={state.laptopNote.tone}
              transform={LAPTOP_ART.statusNote}
              fontSize={6.2}
            >
              {state.laptopNote.text}
            </text>
          ) : null}

          <ChassisUnit art={HOME_ART.chassis} lampTone={homeTone}>
            <Line d={HOME_ART.antennas} tone="hi" />
            <Dots points={HOME_ART.antennaTips} size={1.1} tone="hi" />
          </ChassisUnit>
          <FaceText transform={HOME_ART.label} size={6.2} tone="hi">
            HOME ROUTER
          </FaceText>
          <FaceText transform={HOME_ART.sublabel} size={5.2} tone="mid">
            YOUR WI-FI
          </FaceText>

          <ChassisUnit art={ISP_ART.chassis} lampTone={ispTone} />
          <FaceText transform={ISP_ART.label} size={6.2} tone="hi">
            ISP ROUTER
          </FaceText>
          <FaceText transform={ISP_ART.sublabel} size={5.2} tone="mid">
            YOUR PROVIDER
          </FaceText>
        </g>

        {/* 7. Far-right: example.com server rack with 3 top receiving slots */}
        <g>
          <ChassisUnit art={SERVER_ART.chassis} lampTone={state.serverTone}>
            <Line d={SERVER_ART.rackSeams} tone="faint" />
            {SERVER_ART.slots.map((slot, i) => (
              <Line key={i} d={slot} tone="lo" />
            ))}
            {SERVER_ART.slotLabels.map((tx, i) => (
              <FaceText key={i} transform={tx} size={4.8} tone="lo">
                {String(i + 1)}
              </FaceText>
            ))}
          </ChassisUnit>
          <FaceText transform={SERVER_ART.label} size={6.5} tone="hi">
            EXAMPLE.COM
          </FaceText>
          <FaceText transform={SERVER_ART.sublabel} size={5.5} tone="mid">
            {IP}
          </FaceText>
          {state.serverNote ? (
            <text
              className="iso-face-text iso-sim-text"
              data-tone="active"
              transform={SERVER_ART.note}
              fontSize={6}
            >
              {state.serverNote}
            </text>
          ) : null}
        </g>

        {/* 8. Lower 2-hop router rail */}
        <g>
          <ChassisUnit art={RELAY_ARTS.low1.chassis} lampTone={low1Tone} />
          <FaceText transform={RELAY_ARTS.low1.label} size={5.8} tone="mid">
            ROUTER
          </FaceText>

          <ChassisUnit art={RELAY_ARTS.low2.chassis} lampTone={low2Tone} />
          <FaceText transform={RELAY_ARTS.low2.label} size={5.8} tone="mid">
            ROUTER
          </FaceText>
        </g>

        {/* 9. Moving packet pucks (ref-driven, zero per-frame React re-renders) */}
        <PuckSprite
          puckRef={queryRef}
          art={PUCK_QUERY}
          textTransform={PUCK_QUERY.text}
          label="?"
          tone={state.query.tone}
        />
        <PuckSprite
          puckRef={answerRef}
          art={PUCK_ANSWER}
          textTransform={PUCK_ANSWER.text}
          label="IP"
          tone={state.answer.tone}
        />
        <PuckSprite
          puckRef={requestRef}
          art={PUCK_REQUEST}
          textTransform={PUCK_REQUEST.text}
          label="GET"
          tone={state.request.tone}
        />
        <PuckSprite
          puckRef={piece0Ref}
          art={PUCK_PIECE}
          textTransform={PUCK_PIECE.text}
          label="1"
          tone={state.pieces[0].tone}
        />
        <PuckSprite
          puckRef={piece1Ref}
          art={PUCK_PIECE}
          textTransform={PUCK_PIECE.text}
          label="2"
          tone={state.pieces[1].tone}
        />
        <PuckSprite
          puckRef={piece2Ref}
          art={PUCK_PIECE}
          textTransform={PUCK_PIECE.text}
          label="3"
          tone={state.pieces[2].tone}
        />
      </IsoSimulationStage>
    </SimulationFrame>
  );
}
