import * as React from "react";
import { useMemo, useRef, useState } from "react";
import { iso, type Point3 } from "@/components/analogy/iso/iso-kit";
import type { ChassisArt, PuckArt } from "@/components/analogy/iso/parts";
import { Dots, FaceText, Line, Solid } from "@/components/analogy/iso/react/draw";
import { BreakItButton, OptionGroup } from "@/components/simulation/controls";
import {
  easeInOut,
  IsoSimulationStage,
  moveGroupTo,
  samplePath3,
  useStageCamera,
  useStepAnimation,
} from "@/components/simulation/IsoSimulationStage";
import { SimulationFrame, type Focus } from "@/components/simulation/SimulationFrame";
import {
  StoryPanel,
  type StoryCard,
  type StoryData,
} from "@/components/simulation/StoryPanel";
import {
  useSimulation,
  type Step,
  type Tone,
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
  LAPTOP_QUEUE,
  LAPTOP_RAIL,
  LAPTOP_SLOTS,
  LOW_1_RAIL,
  LOW_2_RAIL,
  LOW_ENTRY,
  LOW_EXIT,
  NS_ARTS,
  NS_CENTER,
  NS_IDS,
  NS_LINKS,
  NS_ROUTES,
  P,
  PUCK_ANSWER,
  PUCK_ORIGIN,
  PUCK_PACKET,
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
  type NsId,
} from "./geometry";

const IP = "203.0.113.10";
const NAME = "example.com";
/** The laptop's address inside the home network. */
const LAPTOP_IP = "192.168.1.5";
/** The home's public address: what the internet sees past the home router. */
const HOME_IP = "198.51.100.7";

const CHAPTERS = ["Type", "Look up", "Request", "Respond", "Assemble"];

const LINK_IDS: LinkId[] = [
  "dns-a",
  "dns-b",
  "dns-c",
  "ns-auth",
  "ns-tld",
  "ns-root",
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
const ISP_TO_LAPTOP_RAIL: Point3[] = [
  ISP_HUB,
  ISP_TURN,
  ISP_RAIL,
  HOME_RAIL,
  LAPTOP_RAIL,
];
const BACK_FROM_ISP: Point3[] = [...ISP_TO_LAPTOP_RAIL, LAPTOP_CORNER];

const TOP_OUT: Point3[] = [TOP_ENTRY, TOP_1_RAIL, TOP_2_RAIL, TOP_EXIT];
const LOW_OUT: Point3[] = [LOW_ENTRY, LOW_1_RAIL, LOW_2_RAIL, LOW_EXIT];
const TOP_BACK: Point3[] = [TOP_EXIT, TOP_2_RAIL, TOP_1_RAIL, TOP_ENTRY];
const LOW_BACK: Point3[] = [LOW_EXIT, LOW_2_RAIL, LOW_1_RAIL, LOW_ENTRY];

/** Anything that moves on the stage: a question, an answer, the request or a numbered packet. */
type Puck = {
  path: Point3[];
  visible: boolean;
  tone?: Tone;
  /** The share of the step it moves in. It shows only inside this span. */
  span?: [number, number];
};

type Note = { text: string; tone: Tone };

/** What a step shows. The focal label is built from it. */
type Beat =
  | "ready"
  | "typed"
  | "skip"
  | "ask"
  | "chain"
  | "no-answer"
  | "failed"
  | "answer"
  | "send"
  | "route"
  | "found"
  | "split"
  | "travel"
  | "arrive"
  | "sorted"
  | "loaded";

type State = {
  beat: Beat;
  query: Puck;
  /** The resolver's own question to a name server, and that server's reply. */
  ask: Puck;
  reply: Puck;
  replyLabel: string;
  answer: Puck;
  request: Puck;
  /** The numbered packets 1, 2 and 3. */
  packets: [Puck, Puck, Puck];
  /** Start delays for packets 1-3, as a share of the step's movement. */
  packetDelays: [number, number, number];
  /** The packet numbers in the laptop's slots, left to right. */
  order: number[];
  activeLinks: LinkId[];
  knowsAddress: boolean;
  dnsTone: Tone;
  /** The name server being asked in this step, if any. */
  asking?: NsId;
  serverTone: Tone;
  laptopTone: Tone;
  laptopNote?: Note;
  serverNote?: string;
  ispNote?: Note;
  /** Where the stage camera looks. Leave out for the full bench. */
  camera?: Camera;
  story: StoryData;
};

type Camera = {
  zoom: number;
  /** Look at a fixed spot, or follow whatever is moving. */
  at?: Point3;
  follow?: "query" | "answer" | "request" | "packets";
};

type Visit = "first" | "again";
type Broken = "none" | "cut" | "dns-down";

const hidden = (at: Point3): Puck => ({ path: [at], visible: false });

function three<T>(make: (i: number) => T): [T, T, T] {
  return [make(0), make(1), make(2)];
}

/* The resolver walks the chain: root, then .com, then example.com's own DNS server. */

const CHAIN: {
  id: NsId;
  /** The server's name in the focal label. */
  label: string;
  /** The server's name in the panel, after "Resolver asks the". */
  title: string;
  reply: string;
  replyLabel: string;
  caption: string;
}[] = [
  {
    id: "root",
    label: "Root server",
    title: "root server",
    reply: "Ask the .com servers",
    replyLabel: "NEXT",
    caption:
      "The resolver has not saved this name yet, so it asks a root server. The root server replies: ask the .com servers.",
  },
  {
    id: "tld",
    label: ".com server",
    title: ".com server",
    reply: "Ask example.com's DNS server",
    replyLabel: "NEXT",
    caption:
      "The resolver asks a .com server. It replies: ask example.com's own DNS server.",
  },
  {
    id: "auth",
    label: "example.com DNS",
    title: "example.com DNS server",
    reply: IP,
    replyLabel: "IP",
    caption: `The DNS server for example.com holds the answer: ${IP}. The resolver saves it for a set time, called the TTL.`,
  },
];

/* Story cards under the stage */

type BrowserCard = Extract<StoryCard, { kind: "browser" }>;

const browser = (
  card: Omit<BrowserCard, "kind" | "title" | "url"> & { url?: string },
): StoryCard => ({ kind: "browser", title: "Browser", url: NAME, ...card });

const wire = (
  title: string,
  rows: [string, string][],
  tone?: Tone,
): StoryCard => ({ kind: "rows", title, rows, tone });

const NOTHING_IN_FLIGHT: StoryCard = {
  kind: "rows",
  title: "On the wire",
  rows: [],
  empty: "Nothing in flight",
};

/** The address the browser saved on the first visit. */
const BROWSER_CACHE = wire(
  "Browser cache",
  [
    [NAME, IP],
    ["Saved", "1 minute ago"],
    ["Kept for", "5 minutes (TTL)"],
  ],
  "success",
);

const arrived = (order: number[], sorted = false): StoryCard => ({
  kind: "slots",
  title: sorted ? "In reading order" : "Arrived at the laptop",
  slots: [0, 1, 2].map((i) => (order[i] ? `Packet ${order[i]}` : "")),
});

const story = (
  chapter: number,
  browserCard: StoryCard,
  inFlight: StoryCard = NOTHING_IN_FLIGHT,
  slots: StoryCard = arrived([]),
): StoryData => ({ chapter, cards: [browserCard, inFlight, slots] });

const start: State = {
  beat: "ready",
  query: hidden(ABOVE_LAPTOP),
  ask: hidden(NS_ROUTES.auth[0]),
  reply: hidden(NS_ROUTES.auth[0]),
  replyLabel: "IP",
  answer: hidden(DNS_PORT),
  request: hidden(ABOVE_LAPTOP),
  packets: three(() => hidden(SERVER_TOP_CENTER)),
  packetDelays: [0, 0, 0],
  order: [],
  activeLinks: [],
  knowsAddress: false,
  dnsTone: "neutral",
  serverTone: "neutral",
  laptopTone: "neutral",
  story: story(-1, browser({ url: "", status: "idle" })),
};

const LAPTOP_CAM: Camera = { zoom: 2, at: ABOVE_LAPTOP };
const SERVER_CAM: Camera = { zoom: 2, at: SERVER_TOP_CENTER };
const DNS_CAM: Camera = { zoom: 1.7, at: NS_CENTER };

const lift = ([x, y, z]: Point3, by: number): Point3 => [x, y, z + by];
/**
 * A packet leaving the server's top first slides one packet width toward the
 * port side, so it never brushes a packet still waiting in the next slot.
 */
const towardPort = ([x, y, z]: Point3): Point3 => [x - 15, y, z];

function buildSteps(visit: Visit, broken: Broken): Step<State>[] {
  const again = visit === "again";
  const dnsDown = broken === "dns-down";
  const cut = broken === "cut";
  const routeOut = cut ? LOW_OUT : TOP_OUT;
  const routeOutLinks = cut ? LOW_ROUTE : TOP_ROUTE;

  // A repeat visit starts with the saved address on the laptop and in the panel.
  const ready: State = {
    ...start,
    knowsAddress: again,
    dnsTone: dnsDown ? "failure" : "neutral",
    story: story(
      -1,
      browser({ url: "", status: "idle" }),
      again ? BROWSER_CACHE : NOTHING_IN_FLIGHT,
    ),
  };

  const typed: State = {
    ...ready,
    beat: "typed",
    camera: LAPTOP_CAM,
    story: story(
      0,
      browser({ typing: true, status: "idle" }),
      again ? BROWSER_CACHE : NOTHING_IN_FLIGHT,
    ),
  };

  const steps: Step<State>[] = [
    {
      caption: cut
        ? "The cable between the two top routers is cut. Press Play to see if your visit to example.com still works."
        : dnsDown
          ? again
            ? "The DNS resolver is down, but you visited example.com a minute ago. Press Play to see what happens."
            : "The DNS resolver is down. Press Play to see what happens when you visit example.com."
          : again
            ? "You visited example.com a minute ago. Press Play to see what a second visit skips."
            : "Press Play to follow one visit to example.com, from the first keystroke to the page on screen.",
      state: ready,
    },
    {
      caption: again
        ? "You type example.com again and press Enter. The browser still has the address from the first visit."
        : "You type example.com and press Enter. The browser knows the name, but not the address of the server.",
      state: typed,
      duration: 1400,
      tone: "active",
    },
  ];

  // The address, however the laptop learned it.
  let known: State;

  if (again) {
    known = {
      ...typed,
      beat: "skip",
      laptopNote: { text: "Lookup skipped", tone: "success" },
      story: story(
        1,
        browser({ ip: IP, status: "loading", message: "Connecting…" }),
        BROWSER_CACHE,
      ),
    };
    steps.push({
      caption: dnsDown
        ? "The resolver is down, but the browser saved the address a minute ago. It skips DNS, so the fault does not matter."
        : "The browser saved the address a minute ago, so it skips the DNS lookup. The saved address stays valid for 5 minutes.",
      state: known,
      duration: 600,
      tone: "success",
    });
  } else {
    const asking: State = {
      ...typed,
      beat: "ask",
      camera: { zoom: 1.4, follow: "query" },
      query: {
        path: [...OUT_TO_ISP, DNS_PORT],
        visible: true,
        tone: dnsDown ? "failure" : "active",
      },
      activeLinks: [...TO_ISP, "isp-dns"],
      dnsTone: dnsDown ? "failure" : "active",
      story: story(
        1,
        browser({ status: "loading", message: "Looking up…" }),
        wire(
          "DNS question",
          [
            ["From", `${HOME_IP} (home)`],
            ["To", "DNS resolver"],
            ["Asks", "IP of example.com?"],
          ],
          dnsDown ? "failure" : undefined,
        ),
      ),
    };
    steps.push({
      caption: dnsDown
        ? "The browser asks your provider's DNS resolver for the address of example.com. The resolver is down, so nothing answers."
        : "The browser asks your provider's DNS resolver for the address of example.com. Your home router forwards the question.",
      state: asking,
      duration: 1800,
      tone: dnsDown ? "failure" : "active",
    });

    if (dnsDown) {
      const noAnswer: State = {
        ...asking,
        beat: "no-answer",
        camera: LAPTOP_CAM,
        query: { path: [DNS_PORT], visible: false },
        activeLinks: [],
        laptopNote: { text: "Waiting for an answer…", tone: "neutral" },
        story: story(
          1,
          browser({ status: "loading", message: "Waiting for DNS…" }),
          wire("DNS answer", [["Received", "nothing"]], "failure"),
        ),
      };
      steps.push(
        {
          caption:
            "No answer arrives. The browser waits, but without an address it cannot send the website request.",
          state: noAnswer,
          duration: 600,
          tone: "failure",
        },
        {
          caption:
            "The server works, but the browser has no address for it. Press DNS down again, then press Play to replay this visit.",
          state: {
            ...noAnswer,
            beat: "failed",
            laptopTone: "failure",
            laptopNote: { text: "This site can't be reached", tone: "failure" },
            story: story(
              1,
              browser({
                status: "error",
                message: "This site can't be reached (ERR_NAME_NOT_RESOLVED)",
              }),
              wire(
                "Website request",
                [
                  ["To", "unknown address"],
                  ["Sent", "never"],
                ],
                "failure",
              ),
            ),
          },
          duration: 600,
          tone: "failure",
        },
      );
      return steps;
    }

    // Each question goes out and its reply comes back in one step.
    for (const hop of CHAIN) {
      const route = NS_ROUTES[hop.id];
      const final = hop.id === "auth";
      steps.push({
        caption: hop.caption,
        state: {
          ...asking,
          beat: "chain",
          camera: DNS_CAM,
          query: hidden(DNS_PORT),
          ask: { path: route, visible: true, tone: "active", span: [0, 0.5] },
          reply: {
            path: [...route].reverse(),
            visible: true,
            tone: final ? "success" : "active",
            span: [0.5, 1],
          },
          replyLabel: hop.replyLabel,
          asking: hop.id,
          activeLinks: NS_LINKS[hop.id],
          story: story(
            1,
            browser({ status: "loading", message: "Looking up…" }),
            wire(
              `Resolver asks the ${hop.title}`,
              [
                ["Question", "IP of example.com?"],
                ["Reply", hop.reply],
                ...(final
                  ? ([["Saved for", "5 minutes (TTL)"]] as [string, string][])
                  : []),
              ],
              final ? "success" : undefined,
            ),
          ),
        },
        duration: 2000,
        tone: final ? "success" : "active",
      });
    }

    known = {
      ...asking,
      beat: "answer",
      camera: { zoom: 1.4, follow: "answer" },
      query: hidden(DNS_PORT),
      answer: {
        path: [DNS_PORT, ...BACK_FROM_ISP, ABOVE_LAPTOP],
        visible: true,
        tone: "success",
      },
      activeLinks: [...TO_ISP, "isp-dns"],
      dnsTone: "neutral",
      knowsAddress: true,
      story: story(
        1,
        browser({ ip: IP, status: "loading", message: "Connecting…" }),
        wire(
          "DNS answer",
          [
            [NAME, IP],
            ["To", `${HOME_IP} (home)`],
          ],
          "success",
        ),
      ),
    };
    steps.push({
      caption:
        "The resolver returns the address, and the browser saves it. The page has not arrived yet.",
      state: known,
      duration: 1800,
      tone: "success",
    });
  }

  const requestRows: [string, string][] = [
    ["From", `${HOME_IP} (home)`],
    ["To", IP],
    ["Asks", "GET /"],
  ];
  const waiting = browser({
    ip: IP,
    status: "loading",
    message: "Waiting for example.com…",
  });

  const toIsp: State = {
    ...known,
    beat: "send",
    camera: { zoom: 1.4, follow: "request" },
    answer: hidden(ABOVE_LAPTOP),
    request: { path: OUT_TO_ISP, visible: true, tone: "active" },
    activeLinks: TO_ISP,
    dnsTone: dnsDown ? "failure" : "neutral",
    laptopNote: undefined,
    story: story(2, waiting, wire("HTTP request", requestRows)),
  };

  const routed: State = {
    ...toIsp,
    beat: "route",
    request: {
      path: [ISP_HUB, ...routeOut, SERVER_HUB, SERVER_PORT],
      visible: true,
      tone: "active",
    },
    activeLinks: routeOutLinks,
    ispNote: {
      text: cut ? "Next hop: bottom" : "Next hop: top",
      tone: "active",
    },
    story: story(
      2,
      waiting,
      wire("ISP router's routing table", [
        ["Packet to", IP],
        ["Top route", cut ? "cut" : "working"],
        ["Next hop", cut ? "bottom router" : "top router"],
      ]),
    ),
  };

  const found: State = {
    ...routed,
    beat: "found",
    camera: SERVER_CAM,
    request: hidden(SERVER_PORT),
    activeLinks: [],
    ispNote: undefined,
    serverTone: "active",
    serverNote: "Found the page",
    story: story(
      3,
      waiting,
      wire("On the server", [
        ["Found", "the home page"],
        ["Size", "4.2 KB"],
      ]),
    ),
  };

  const split: State = {
    ...found,
    beat: "split",
    packets: three((i) => ({
      path: [SERVER_TOP_CENTER, SERVER_SLOTS[i]],
      visible: true,
      tone: "active",
    })),
    story: story(
      3,
      waiting,
      wire("Page split into 3 packets", [
        ["Each holds", "up to ~1,500 bytes"],
        ["Numbered", "1, 2, 3"],
        ["Goes to", `${HOME_IP} (home)`],
      ]),
    ),
  };

  // On the normal map packets 1 and 3 take the top route and packet 2 the
  // bottom one, starting first, so it arrives first. With the top cable cut,
  // all three go the bottom way and arrive in order. Each packet stops in the
  // queue beside the laptop at its place in the arrival order, then the
  // arrival steps bring them in one at a time.
  const routes = cut
    ? [LOW_BACK, LOW_BACK, LOW_BACK]
    : [TOP_BACK, LOW_BACK, TOP_BACK];
  const arrival = cut ? [1, 2, 3] : [2, 1, 3];
  /** Packet i's place in the arrival order: its spot in the queue and its slot. */
  const place = (i: number) => arrival.indexOf(i + 1);

  const travelled: State = {
    ...split,
    beat: "travel",
    camera: { zoom: 1.3, follow: "packets" },
    serverTone: "neutral",
    serverNote: undefined,
    packets: three((i) => ({
      path: [
        SERVER_SLOTS[i],
        towardPort(SERVER_SLOTS[i]),
        SERVER_PORT,
        SERVER_HUB,
        ...routes[i],
        ...ISP_TO_LAPTOP_RAIL,
        LAPTOP_QUEUE[place(i)],
      ],
      visible: true,
      tone: "active",
    })),
    packetDelays: cut ? [0, 0.12, 0.24] : [0.12, 0, 0.24],
    activeLinks: cut
      ? [...LOW_ROUTE, ...TO_ISP]
      : [...TOP_ROUTE, ...LOW_ROUTE, ...TO_ISP],
    story: story(
      3,
      waiting,
      wire(
        "Packets in flight",
        cut
          ? [
              ["All three", "bottom route"],
              ["Home router", `sends them to ${LAPTOP_IP}`],
            ]
          : [
              ["Packets 1, 3", "top route"],
              ["Packet 2", "bottom route"],
              ["Home router", `sends them to ${LAPTOP_IP}`],
            ],
      ),
    ),
  };

  const arrivalCaption = (k: number, n: number) =>
    k === 0
      ? cut
        ? "Packet 1 arrives first. The laptop now has the start of the page."
        : "Packet 2 arrives first. The laptop keeps it and waits for packet 1, the start of the page."
      : k === 1
        ? `Packet ${n} arrives second. The laptop now has two of the three packets.`
        : cut
          ? "Packet 3 arrives last. On this single route, the packets arrive in order 1, 2, 3."
          : "Packet 3 arrives last, so the arrival order is 2, 1, 3. The network does not promise order.";

  // One packet moves from the queue into the next free slot; the others hold still.
  const arrivals = arrival.map((n, k): Step<State> => {
    const order = arrival.slice(0, k + 1);
    return {
      caption: arrivalCaption(k, n),
      state: {
        ...travelled,
        beat: "arrive",
        camera: LAPTOP_CAM,
        order,
        packets: three((i) => {
          const p = place(i);
          const slot = LAPTOP_SLOTS[p];
          const path =
            p < k
              ? [slot]
              : p > k
                ? [LAPTOP_QUEUE[p]]
                : p === 0
                  ? [LAPTOP_CORNER, slot]
                  : [LAPTOP_QUEUE[p], LAPTOP_CORNER, slot];
          return { path, visible: true, tone: "active" };
        }),
        packetDelays: [0, 0, 0],
        activeLinks: [],
        story: story(4, waiting, NOTHING_IN_FLIGHT, arrived(order)),
      },
      duration: 700,
      tone: "active",
    };
  });

  // Each packet moves from the slot it landed in to the slot of its own number.
  // Packet 2 lifts higher than packet 1 and is drawn after it, so the two pass
  // over each other, not through.
  const LIFTS = [4, 15, 0];
  const sorted: State = {
    ...arrivals[arrivals.length - 1].state,
    beat: "sorted",
    order: [1, 2, 3],
    packets: three((i) => {
      const from = LAPTOP_SLOTS[place(i)];
      const slot = LAPTOP_SLOTS[i];
      const path =
        from === slot
          ? [slot]
          : [from, lift(from, LIFTS[i]), lift(slot, LIFTS[i]), slot];
      return { path, visible: true, tone: "success" };
    }),
    laptopNote: { text: "In order", tone: "success" },
    story: story(4, waiting, NOTHING_IN_FLIGHT, arrived([1, 2, 3], true)),
  };

  // The packets stay in their slots while the page appears.
  const loaded: State = {
    ...sorted,
    beat: "loaded",
    packets: three((i) => ({
      path: [LAPTOP_SLOTS[i]],
      visible: true,
      tone: "success",
    })),
    laptopTone: "success",
    laptopNote: { text: "Page loaded", tone: "success" },
    story: story(
      4,
      browser({
        ip: IP,
        secure: true,
        status: "loaded",
        message: "Example Domain is on screen",
      }),
      NOTHING_IN_FLIGHT,
      arrived([1, 2, 3], true),
    ),
  };

  steps.push(
    {
      caption: `The browser now contacts the website. It sends the request GET / to the same address, ${IP}.`,
      state: toIsp,
      duration: 1600,
      tone: "active",
    },
    {
      caption: cut
        ? "Routers tell each other about broken links, so this router knows the top route is cut. It chooses the bottom route."
        : "Your provider's router reads the destination address and chooses the top route. Each router on the way chooses the next stop.",
      state: routed,
      duration: 2400,
      tone: "active",
    },
    {
      caption: "The server receives GET / and finds the home page: 4.2 KB of HTML.",
      state: found,
      duration: 400,
    },
    {
      caption:
        "The server splits the page into three numbered packets. The numbers give the correct reading order.",
      state: split,
      duration: 500,
      tone: "active",
    },
    {
      caption: cut
        ? "Every packet takes the bottom route around the broken cable. The trip is longer, but the network loses no packets."
        : "Each packet travels separately, so packets from one page can take different routes. Packet 2 takes the bottom route.",
      state: travelled,
      duration: 3600,
      tone: "active",
    },
    ...arrivals,
    {
      caption: cut
        ? "The laptop checks the numbers. The packets are already in order: 1, 2, 3."
        : "TCP on the laptop sorts the packets by their numbers. Now they are in reading order: 1, 2, 3.",
      state: sorted,
      duration: cut ? 500 : 900,
      tone: "active",
    },
    {
      caption: cut
        ? "The browser shows the same page. The bottom route carried every packet around the broken cable."
        : "The browser reads the HTML in order and shows the page. The whole visit takes less than a second.",
      state: loaded,
      duration: 400,
      tone: "success",
    },
  );
  return steps;
}

type Cell = [string, string];
/** A focal label with exactly three cells. */
type VisitFocus = Omit<Focus, "cells"> & { cells: [Cell, Cell, Cell] };

const PLACES = ["First", "Second", "Third"];

/** The packets in the laptop's slots, left to right. */
const slotCells = (order: number[]): [Cell, Cell, Cell] =>
  three((k) => [PLACES[k], order[k] ? `Packet ${order[k]}` : "Waiting"]);

/**
 * The focal label for one step, built only from that step's state and the
 * scenario, so every step's label can be drawn at once.
 */
function visitFocus(
  state: State,
  again: boolean,
  cut: boolean,
  down: boolean,
): VisitFocus {
  switch (state.beat) {
    case "ready":
      return {
        heading: [
          again ? "Repeat visit" : "First visit",
          cut ? "Top cable cut" : down ? "DNS resolver down" : "",
        ]
          .filter(Boolean)
          .join(" · "),
        parallel: true,
        cells: [
          ["Name", NAME],
          again ? ["Saved address", IP] : ["Address", "Unknown"],
          cut
            ? ["Top cable", "Cut"]
            : down
              ? ["DNS resolver", "Down"]
              : ["Website", "Not contacted"],
        ],
      };
    case "typed":
      return {
        heading: again ? "Name typed · Address saved" : "Name typed · Address unknown",
        parallel: true,
        cells: [
          ["Browser", NAME],
          again ? ["Saved address", IP] : ["Address", "Unknown"],
          ["Website", "Not contacted"],
        ],
      };
    case "skip":
      return {
        heading: down
          ? "Lookup skipped · DNS down does not matter"
          : "Lookup skipped · Address saved on the first visit",
        parallel: true,
        cells: [
          ["First visit", "Asked DNS"],
          ["Repeat visit", "Used saved address"],
          ["Saved address", IP],
        ],
      };
    case "ask":
      return {
        heading: down
          ? "The browser asks DNS · The resolver is down"
          : "The browser asks DNS for the address",
        cells: [
          ["Browser", "Waiting for address"],
          ["Question", `Address of ${NAME}?`],
          ["DNS resolver", down ? "Down" : "Received"],
        ],
      };
    case "chain": {
      const hop = CHAIN.find((h) => h.id === state.asking) ?? CHAIN[0];
      return {
        heading: `The resolver asks the ${hop.title}`,
        cells: [
          ["DNS resolver", `Asks for ${NAME}`],
          [hop.label, "Received"],
          ["Reply", hop.reply],
        ],
      };
    }
    case "no-answer":
      return {
        heading: "No answer from the DNS resolver",
        parallel: true,
        cells: [
          ["Browser", "Waiting for address"],
          ["DNS resolver", "Down"],
          ["Website", "Not contacted"],
        ],
      };
    case "failed":
      return {
        heading: "Address unknown · Website request never sent",
        parallel: true,
        cells: [
          ["Browser", "Cannot reach the site"],
          ["DNS resolver", "Down"],
          ["Website", "Working"],
        ],
      };
    case "answer":
      return {
        heading: "Address found · The page has not arrived yet",
        cells: [
          ["DNS resolver", "Sends the answer"],
          ["Answer", `${NAME} = ${IP}`],
          ["Browser", "Saves the address"],
        ],
      };
    case "send":
      return {
        heading: "The browser contacts the website",
        cells: [
          ["Browser", "Sends GET /"],
          ["Home router", "Forwards it"],
          ["Destination", IP],
        ],
      };
    case "route":
      return {
        heading: cut
          ? "Top cable cut · The bottom route still works"
          : "The ISP router chooses the top route",
        cells: [
          ["ISP router", cut ? "Avoids the cut" : "Reads the address"],
          ["Next stop", cut ? "Bottom router" : "Top router"],
          ["Destination", IP],
        ],
      };
    case "found":
      return {
        heading: "The server finds the page",
        cells: [
          ["Request", "GET /"],
          ["Server", "Finds the home page"],
          ["Page", "4.2 KB of HTML"],
        ],
      };
    case "split":
      return {
        heading: "The server splits the page into packets",
        cells: [
          ["Server", "Splits the page"],
          ["Packets", "Numbered 1, 2, 3"],
          ["Destination", "Your home"],
        ],
      };
    case "travel": {
      const top = cut ? "Bottom route" : "Top route";
      return {
        heading: cut
          ? "Every packet takes the bottom route"
          : "Packets take different routes",
        parallel: true,
        cells: [
          ["Packet 1", top],
          ["Packet 2", "Bottom route"],
          ["Packet 3", top],
        ],
      };
    }
    case "arrive":
      return {
        heading: "Arrival order at the laptop",
        parallel: true,
        cells: slotCells(state.order),
      };
    case "sorted":
      return {
        heading: cut ? "Reading order · Already correct" : "Reading order",
        parallel: true,
        cells: slotCells(state.order),
      };
    case "loaded":
      return {
        heading: cut
          ? "Same page loaded · Bottom route"
          : again
            ? "Page loaded · No DNS lookup"
            : "Page loaded",
        parallel: true,
        cells: [
          ["Name", NAME],
          ["Address", IP],
          ["Page", "On screen"],
        ],
      };
  }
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

/** Where a puck with a span sits at step progress `raw`, or null when it is off stage. */
function placeInSpan(puck: Puck, raw: number): Point3 | null {
  const [s0, s1] = puck.span ?? [0, 1];
  if (!puck.visible || raw < s0 || (raw > s1 && s1 < 1)) return null;
  const local = Math.min(1, Math.max(0, (raw - s0) / (s1 - s0)));
  return samplePath3(puck.path, easeInOut(local));
}

export default function HowTheInternetWorks() {
  const [visit, setVisit] = useState<Visit>("first");
  const [broken, setBroken] = useState<Broken>("none");
  const steps = useMemo(() => buildSteps(visit, broken), [visit, broken]);
  const stories = useMemo(() => steps.map((s) => s.state.story), [steps]);
  const sim = useSimulation(steps);
  const { state, move } = sim;

  const queryRef = useRef<SVGGElement>(null);
  const askRef = useRef<SVGGElement>(null);
  const replyRef = useRef<SVGGElement>(null);
  const answerRef = useRef<SVGGElement>(null);
  const requestRef = useRef<SVGGElement>(null);
  const packet0Ref = useRef<SVGGElement>(null);
  const packet1Ref = useRef<SVGGElement>(null);
  const packet2Ref = useRef<SVGGElement>(null);
  const durationSeconds = typeof move.duration === "number" ? move.duration : 0;
  const { cameraRef, look } = useStageCamera(WIDTH, HEIGHT, durationSeconds === 0);
  const stepKey = `${visit}-${broken}-${sim.index}`;

  useStepAnimation(stepKey, durationSeconds, (raw) => {
    const t = easeInOut(raw);
    const cam = state.camera;
    let camAt: Point3 | undefined = cam?.at;

    const singles: [React.RefObject<SVGGElement | null>, Puck, Camera["follow"]][] = [
      [queryRef, state.query, "query"],
      [askRef, state.ask, undefined],
      [replyRef, state.reply, undefined],
      [answerRef, state.answer, "answer"],
      [requestRef, state.request, "request"],
    ];
    for (const [ref, puck, name] of singles) {
      const at = puck.span ? placeInSpan(puck, raw) : samplePath3(puck.path, t);
      moveGroupTo(ref.current, PUCK_ORIGIN, at ?? puck.path[0], P, at !== null && puck.visible);
      if (name && cam?.follow === name && at) camAt = at;
    }

    const refs = [packet0Ref.current, packet1Ref.current, packet2Ref.current];
    const sum: Point3 = [0, 0, 0];
    for (let i = 0; i < 3; i++) {
      const packet = state.packets[i];
      const delay = state.packetDelays[i];
      const local =
        raw >= 1
          ? 1
          : delay < 1
            ? Math.min(1, Math.max(0, (raw - delay) / (1 - delay)))
            : 1;
      const at = samplePath3(packet.path, easeInOut(local));
      sum[0] += at[0] / 3;
      sum[1] += at[1] / 3;
      sum[2] += at[2] / 3;
      moveGroupTo(refs[i], PUCK_ORIGIN, at, P, packet.visible);
    }
    if (cam?.follow === "packets") camAt = sum;

    look(cam && camAt ? iso(camAt, P) : null, cam?.zoom);
  });

  const toggle = (next: Exclude<Broken, "none">) =>
    setBroken((current) => (current === next ? "none" : next));

  const cut = broken === "cut";
  const dnsDown = broken === "dns-down";
  const active = (id: LinkId) => state.activeLinks.includes(id);

  const linkState = (id: LinkId) =>
    cut && id === "top-top" ? "broken" : active(id) ? "active" : "idle";

  const toneIf = (on: boolean): Tone => (on ? "active" : "neutral");
  const homeTone = toneIf(active("laptop-home") || active("home-isp"));
  const ispTone = toneIf(
    active("home-isp") ||
      active("isp-dns") ||
      active("isp-top") ||
      active("isp-low"),
  );
  const top1Tone: Tone = cut
    ? "failure"
    : toneIf(active("isp-top") || active("top-top"));
  const top2Tone: Tone = cut
    ? "failure"
    : toneIf(active("top-top") || active("top-server"));
  const low1Tone = toneIf(active("isp-low") || active("low-low"));
  const low2Tone = toneIf(active("low-low") || active("low-server"));
  const resolverTone: Tone = state.asking ? "active" : state.dnsTone;

  // The active path keeps full contrast and unrelated parts dim. Ready shows
  // the whole bench, and a part the learner broke always stays in view.
  const live = (on: boolean) =>
    on || state.beat === "ready" ? "iso-sim-live" : "iso-sim-dim";
  const resolverLive =
    dnsDown || state.asking !== undefined || active("isp-dns");
  const serverLive = state.story.chapter === 2 || state.story.chapter === 3;
  const again = visit === "again";

  return (
    <SimulationFrame
      sim={sim}
      title="Follow one visit to example.com"
      chapter={CHAPTERS[state.story.chapter]}
      focus={(i) => visitFocus(steps[i].state, again, cut, dnsDown)}
      options={
        <OptionGroup
          label="Visit"
          value={visit}
          options={[
            { value: "first", label: "First" },
            { value: "again", label: "Again" },
          ]}
          onChange={setVisit}
        />
      }
      breakIt={
        <>
          <BreakItButton active={cut} onClick={() => toggle("cut")}>
            Cut a cable
          </BreakItButton>
          <BreakItButton active={dnsDown} onClick={() => toggle("dns-down")}>
            DNS down
          </BreakItButton>
        </>
      }
      panel={
        <StoryPanel
          chapters={CHAPTERS}
          story={state.story}
          all={stories}
          runKey={stepKey}
        />
      }
    >
      <IsoSimulationStage
        cameraRef={cameraRef}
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
            <g key={id} className={live(status !== "idle")}>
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

        {/* 3. Back row: the DNS chain (root, .com, example.com's DNS server) */}
        {NS_IDS.map((id) => {
          const art = NS_ARTS[id];
          return (
            <g key={id} className={live(state.asking === id)}>
              <ChassisUnit
                art={art.chassis}
                lampTone={state.asking === id ? "active" : "neutral"}
              />
              <FaceText transform={art.line1} size={4.2} tone="hi">
                {art.name}
              </FaceText>
              <FaceText transform={art.line2} size={4} tone="mid">
                DNS
              </FaceText>
            </g>
          );
        })}

        {/* 4. Back-left: Laptop 3-slot receiving bay */}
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

        {/* 5. Back-center: your provider's DNS resolver */}
        <g className={live(resolverLive)}>
          <ChassisUnit art={DNS_ART.chassis} lampTone={resolverTone}>
            <Solid paths={DNS_ART.drum} tone="hi" crease="lo" />
            <Line d={DNS_ART.drumKnurl} tone="faint" />
            <Line d={DNS_ART.drumBand} tone="lo" />
            <Solid paths={DNS_ART.drumCap} tone="hi" crease="faint" />
            <Line d={DNS_ART.drumRing} tone="lo" />
          </ChassisUnit>
          <FaceText transform={DNS_ART.label} size={6.5} tone="hi">
            DNS RESOLVER
          </FaceText>
          <FaceText transform={DNS_ART.sublabel} size={5.2} tone="mid">
            NAMES -&gt; IP
          </FaceText>
        </g>

        {/* 6. Upper 2-hop router rail + physical bridge gate */}
        <g className={live(cut || top1Tone !== "neutral" || top2Tone !== "neutral")}>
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
                  tone={active("top-top") ? "blue" : "lo"}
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

        {/* 7. Main trunk: Laptop console, Home router, ISP router */}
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
              fontSize={5.2}
            >
              {`${NAME} = ${IP}`}
            </text>
          ) : state.beat !== "ready" ? (
            <text
              className="iso-face-text iso-sim-text"
              data-tone={state.beat === "failed" ? "failure" : "neutral"}
              transform={LAPTOP_ART.ipNote}
              fontSize={5.2}
            >
              Address unknown
            </text>
          ) : null}
          {state.laptopNote ? (
            <text
              className="iso-face-text iso-sim-text"
              data-tone={state.laptopNote.tone}
              transform={LAPTOP_ART.statusNote}
              fontSize={5.2}
            >
              {state.laptopNote.text}
            </text>
          ) : null}

          <g className={live(homeTone === "active")}>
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
          </g>

          <g className={live(ispTone === "active")}>
            <ChassisUnit art={ISP_ART.chassis} lampTone={ispTone} />
            <FaceText transform={ISP_ART.label} size={6.2} tone="hi">
              ISP ROUTER
            </FaceText>
            <FaceText transform={ISP_ART.sublabel} size={5.2} tone="mid">
              YOUR PROVIDER
            </FaceText>
            {state.ispNote ? (
              <text
                className="iso-face-text iso-sim-text"
                data-tone={state.ispNote.tone}
                transform={ISP_ART.note}
                fontSize={6}
              >
                {state.ispNote.text}
              </text>
            ) : null}
          </g>
        </g>

        {/* 8. Far-right: example.com server rack with 3 top receiving slots */}
        <g className={live(serverLive)}>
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

        {/* 9. Lower 2-hop router rail */}
        <g className={live(low1Tone !== "neutral" || low2Tone !== "neutral")}>
          <ChassisUnit art={RELAY_ARTS.low1.chassis} lampTone={low1Tone} />
          <FaceText transform={RELAY_ARTS.low1.label} size={5.8} tone="mid">
            ROUTER
          </FaceText>

          <ChassisUnit art={RELAY_ARTS.low2.chassis} lampTone={low2Tone} />
          <FaceText transform={RELAY_ARTS.low2.label} size={5.8} tone="mid">
            ROUTER
          </FaceText>
        </g>

        {/* 10. Moving packet pucks (ref-driven, zero per-frame React re-renders) */}
        <PuckSprite
          puckRef={queryRef}
          art={PUCK_QUERY}
          textTransform={PUCK_QUERY.text}
          label="?"
          tone={state.query.tone}
        />
        <PuckSprite
          puckRef={askRef}
          art={PUCK_QUERY}
          textTransform={PUCK_QUERY.text}
          label="?"
          tone={state.ask.tone}
        />
        <PuckSprite
          puckRef={replyRef}
          art={PUCK_ANSWER}
          textTransform={PUCK_ANSWER.text}
          label={state.replyLabel}
          tone={state.reply.tone}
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
          puckRef={packet0Ref}
          art={PUCK_PACKET}
          textTransform={PUCK_PACKET.text}
          label="1"
          tone={state.packets[0].tone}
        />
        <PuckSprite
          puckRef={packet1Ref}
          art={PUCK_PACKET}
          textTransform={PUCK_PACKET.text}
          label="2"
          tone={state.packets[1].tone}
        />
        <PuckSprite
          puckRef={packet2Ref}
          art={PUCK_PACKET}
          textTransform={PUCK_PACKET.text}
          label="3"
          tone={state.packets[2].tone}
        />
      </IsoSimulationStage>
    </SimulationFrame>
  );
}
