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
  type NsId,
} from "./geometry";

const IP = "203.0.113.10";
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

type Packet = {
  path: Point3[];
  visible: boolean;
  tone?: Tone;
  /** The share of the step it moves in. It shows only inside this span. */
  span?: [number, number];
};

type Note = { text: string; tone: Tone };

type State = {
  query: Packet;
  /** The resolver's own question to a name server, and that server's reply. */
  ask: Packet;
  reply: Packet;
  replyLabel: string;
  answer: Packet;
  request: Packet;
  pieces: [Packet, Packet, Packet];
  /** Start delays for pieces 1-3, as a share of the step's movement. */
  pieceDelays: [number, number, number];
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
  follow?: "query" | "answer" | "request" | "pieces";
};

type Visit = "first" | "again";
type Broken = "none" | "cut" | "dns-down";

const hidden = (at: Point3): Packet => ({ path: [at], visible: false });

/* Story cards under the stage */

type BrowserCard = Extract<StoryCard, { kind: "browser" }>;

const browser = (
  card: Omit<BrowserCard, "kind" | "title" | "url"> & { url?: string },
): StoryCard => ({ kind: "browser", title: "Browser", url: "example.com", ...card });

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

const arrived = (order: number[], sorted = false): StoryCard => ({
  kind: "slots",
  title: sorted ? "Put back in order" : "Arrived at the laptop",
  slots: [0, 1, 2].map((i) => (order[i] ? `${order[i]} of 3` : "")),
});

const story = (
  chapter: number,
  browserCard: StoryCard,
  inFlight: StoryCard = NOTHING_IN_FLIGHT,
  slots: StoryCard = arrived([]),
): StoryData => ({ chapter, cards: [browserCard, inFlight, slots] });

const start: State = {
  query: hidden(ABOVE_LAPTOP),
  ask: hidden(NS_ROUTES.auth[0]),
  reply: hidden(NS_ROUTES.auth[0]),
  replyLabel: "IP",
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
  story: story(-1, browser({ url: "", status: "idle" })),
};

const LAPTOP_CAM: Camera = { zoom: 2, at: ABOVE_LAPTOP };
const SERVER_CAM: Camera = { zoom: 2, at: SERVER_TOP_CENTER };
const DNS_CAM: Camera = { zoom: 1.7, at: NS_CENTER };

const lift = ([x, y, z]: Point3, by: number): Point3 => [x, y, z + by];

function buildSteps(visit: Visit, broken: Broken): Step<State>[] {
  const again = visit === "again";
  const dnsDown = broken === "dns-down";
  const cut = broken === "cut";
  const routeOut = cut ? LOW_OUT : TOP_OUT;
  const routeOutLinks = cut ? LOW_ROUTE : TOP_ROUTE;

  const ready: State = { ...start, dnsTone: dnsDown ? "failure" : "neutral" };

  const typed: State = {
    ...ready,
    camera: LAPTOP_CAM,
    story: story(0, browser({ typing: true, status: "idle" })),
  };

  const steps: Step<State>[] = [
    {
      caption: cut
        ? "A cable between two routers has been cut. Press Play to see whether your visit to example.com still works."
        : dnsDown
          ? again
            ? "The DNS resolver is down, but you visited example.com a minute ago. Press Play to see what happens."
            : "The DNS resolver is down. Press Play to see what happens when you visit example.com anyway."
          : again
            ? "You visited example.com a minute ago. Press Play to see what a second visit skips."
            : "Press Play to follow one visit to example.com, from the first keystroke to the page on screen.",
      state: ready,
    },
    {
      caption: again
        ? "You type example.com into the browser again and press Enter."
        : "You type example.com into the browser and press Enter. The browser only knows a name. It has no idea where that server is.",
      state: typed,
      duration: 1400,
      tone: "active",
    },
  ];

  // The address, however the laptop learned it.
  let known: State;

  if (again) {
    known = {
      ...ready,
      camera: LAPTOP_CAM,
      knowsAddress: true,
      story: story(
        1,
        browser({ ip: IP, status: "loading", message: "Connecting…" }),
        wire(
          "Browser cache",
          [
            ["example.com", IP],
            ["Saved", "1 minute ago"],
            ["Kept for", "5 minutes (TTL)"],
          ],
          "success",
        ),
      ),
    };
    steps.push({
      caption: dnsDown
        ? "The resolver is down, but the browser saved example.com's address on the last visit. It skips DNS, so the outage does not matter yet."
        : "The browser uses the address it saved a minute ago. It can skip DNS until that entry expires.",
      state: known,
      duration: 600,
      tone: "success",
    });
  } else {
    const asking: State = {
      ...ready,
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
        ? "The laptop asks your provider's DNS resolver for example.com's IP address. But the resolver is down, so nothing answers."
        : `The browser asks a DNS resolver for the address of example.com. Your home router forwards the question.`,
      state: asking,
      duration: 1800,
      tone: dnsDown ? "failure" : "active",
    });

    if (dnsDown) {
      const noAnswer: State = {
        ...asking,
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
            "No answer comes back. Without an IP address, the laptop has nowhere to send its request.",
          state: noAnswer,
          duration: 600,
          tone: "failure",
        },
        {
          caption: `The browser gives up and shows ERR_NAME_NOT_RESOLVED. The server at ${IP} was fine the whole time: only the name lookup failed.`,
          state: {
            ...noAnswer,
            laptopTone: "failure",
            laptopNote: { text: "This site can't be reached", tone: "failure" },
            story: story(
              1,
              browser({
                status: "error",
                message: "This site can't be reached (ERR_NAME_NOT_RESOLVED)",
              }),
            ),
          },
          duration: 600,
          tone: "failure",
        },
      );
      return steps;
    }

    // The resolver walks the chain: root, then .com, then example.com's own
    // DNS server. Each question goes out and its reply comes back in one step.
    const chain: {
      id: NsId;
      title: string;
      reply: string;
      replyLabel: string;
      caption: string;
    }[] = [
      {
        id: "root",
        title: "root server",
        reply: "ask the .com servers",
        replyLabel: "NEXT",
        caption:
          "The resolver has not saved this name yet, so it asks a root server. The root server replies: ask the .com servers.",
      },
      {
        id: "tld",
        title: ".com server",
        reply: "ask example.com's DNS server",
        replyLabel: "NEXT",
        caption:
          "The resolver asks a .com server. It replies: ask example.com's own DNS server.",
      },
      {
        id: "auth",
        title: "example.com DNS server",
        reply: IP,
        replyLabel: "IP",
        caption: `The DNS server for example.com holds the answer: ${IP}. The resolver saves it for a set time, called the TTL.`,
      },
    ];
    for (const hop of chain) {
      const route = NS_ROUTES[hop.id];
      const final = hop.id === "auth";
      steps.push({
        caption: hop.caption,
        state: {
          ...asking,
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
            ["example.com", IP],
            ["To", `${HOME_IP} (home)`],
          ],
          "success",
        ),
      ),
    };
    steps.push({
      caption: `The resolver sends the answer back, and the browser saves it too. From now on the browser talks to ${IP}.`,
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

  const toIsp: State = {
    ...known,
    camera: { zoom: 1.4, follow: "request" },
    answer: hidden(ABOVE_LAPTOP),
    request: { path: OUT_TO_ISP, visible: true, tone: "active" },
    activeLinks: TO_ISP,
    dnsTone: dnsDown ? "failure" : "neutral",
    story: story(
      2,
      browser({ ip: IP, status: "loading", message: "Waiting for example.com…" }),
      wire("HTTP request", requestRows),
    ),
  };

  const routed: State = {
    ...toIsp,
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
      toIsp.story.cards[0],
      wire("ISP router's routing table", [
        ["Packet to", IP],
        ["Top path", cut ? "down" : "up"],
        ["Next hop", cut ? "bottom router" : "top router"],
      ]),
    ),
  };

  const found: State = {
    ...routed,
    camera: SERVER_CAM,
    request: hidden(SERVER_PORT),
    activeLinks: [],
    ispNote: undefined,
    serverTone: "active",
    serverNote: "Found the page",
    story: story(
      3,
      toIsp.story.cards[0],
      wire("On the server", [
        ["Found", "the home page"],
        ["Size", "4.2 KB"],
      ]),
    ),
  };

  const split: State = {
    ...found,
    pieces: [
      { path: [SERVER_TOP_CENTER, SERVER_SLOTS[0]], visible: true, tone: "active" },
      { path: [SERVER_TOP_CENTER, SERVER_SLOTS[1]], visible: true, tone: "active" },
      { path: [SERVER_TOP_CENTER, SERVER_SLOTS[2]], visible: true, tone: "active" },
    ],
    story: story(
      3,
      toIsp.story.cards[0],
      wire("Page cut into 3 packets", [
        ["Each holds", "up to ~1,500 bytes"],
        ["Numbered", "1, 2, 3"],
        ["Goes to", `${HOME_IP} (home)`],
      ]),
    ),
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
    camera: { zoom: 1.3, follow: "pieces" },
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
    story: story(
      3,
      toIsp.story.cards[0],
      wire(
        "Packets in flight",
        cut
          ? [
              ["All three", "bottom path"],
              ["At home", `handed to ${LAPTOP_IP}`],
            ]
          : [
              ["Packets 1, 3", "top path"],
              ["Packet 2", "bottom path"],
              ["At home", `handed to ${LAPTOP_IP}`],
            ],
      ),
    ),
  };

  const arrival = cut ? [1, 2, 3] : [2, 1, 3];
  const landedAt = travelled.pieces.map((p) => p.path[p.path.length - 1]);
  // Keep the other pieces on their routes while one reaches the laptop.
  const waitingPaths = travelled.pieces.map((piece, i) => {
    const stop = piece.path.length - 2 - arrival.indexOf(i + 1);
    return { approach: piece.path.slice(0, stop + 1), finish: piece.path.slice(stop) };
  });
  const landed: State = {
    ...travelled,
    camera: LAPTOP_CAM,
    pieces: landedAt.map((at) => ({
      path: [at],
      visible: true,
      tone: "active",
    })) as State["pieces"],
    pieceDelays: [0, 0, 0],
    activeLinks: [],
    story: story(4, toIsp.story.cards[0], NOTHING_IN_FLIGHT, arrived(arrival)),
  };

  // Put back in order: each piece moves from where it landed to its own slot.
  // Piece 2 lifts higher than piece 1 and is drawn after it, so the two pass
  // over each other instead of through.
  const LIFTS = [4, 15, 0];
  const sorted = LAPTOP_SLOTS.map((slot, i) => {
    const from = landedAt[i];
    const path =
      from === slot
        ? [slot]
        : [from, lift(from, LIFTS[i]), lift(slot, LIFTS[i]), slot];
    return { path, visible: true, tone: "success" as Tone };
  });
  const assembled: State = {
    ...landed,
    pieces: [sorted[0], sorted[1], sorted[2]],
    story: story(4, toIsp.story.cards[0], NOTHING_IN_FLIGHT, arrived([1, 2, 3], true)),
    laptopNote: { text: "In order", tone: "success" },
  };
  const loaded: State = {
    ...assembled,
    pieces: assembled.pieces.map((piece) => hidden(piece.path[piece.path.length - 1])) as State["pieces"],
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
      caption:
        "The laptop first opens a connection with a quick TCP and TLS handshake (Lesson 2). Then it sends GET / to that IP.",
      state: toIsp,
      duration: 1600,
      tone: "active",
    },
    {
      caption: cut
        ? "Routers tell each other about broken links, so this router's table already marks the top path as down. It picks the bottom router."
        : "Your provider's router checks the destination address and chooses the upper route. Each router chooses the next stop.",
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
        "The server sends the HTML in three packets. The numbers show where each piece belongs.",
      state: split,
      duration: 500,
      tone: "active",
    },
    {
      caption: cut
        ? "Every packet takes the bottom route around the broken cable. The trip is a little longer, but nothing is lost."
        : "Each packet travels on its own, so packets from the same page can take different routes and arrive out of order.",
      state: {
        ...travelled,
        pieces: travelled.pieces.map((piece, i) => ({
          ...piece,
          path: waitingPaths[i].approach,
        })) as State["pieces"],
      },
      duration: 3600,
      tone: "active",
    },
    ...arrival.map((number, i): Step<State> => ({
      caption: i === 0 && number === 2
        ? "Packet 2 arrives first. The laptop must wait for the start of the page."
        : i === 2
          ? "All three pieces have arrived. Compare their arrival order with their numbers."
          : `Packet ${number} arrives. The laptop now has ${i + 1} of the three pieces.`,
      state: {
        ...landed,
        pieces: landed.pieces.map((piece, n) => {
          const position = arrival.indexOf(n + 1);
          const { finish } = waitingPaths[n];
          if (position < i) return piece;
          return { ...piece, path: position === i ? finish : [finish[0]] };
        }) as State["pieces"],
        story: story(4, toIsp.story.cards[0], NOTHING_IN_FLIGHT, arrived(arrival.slice(0, i + 1))),
      },
      duration: 700,
      tone: "active",
    })),
    {
      caption: cut
        ? "All three pieces took the working route. The laptop checks their order."
        : "The laptop moves the first piece ahead of the second. TCP uses byte positions to restore the original order.",
      state: assembled,
      duration: cut ? 500 : 900,
      tone: "active",
    },
    {
      caption: cut
        ? "The browser displays the same page. The alternate route carried every piece around the broken cable."
        : "The browser reads the ordered HTML and displays the page.",
      state: loaded,
      duration: 400,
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

/** Where a packet with a span sits at step progress `raw`, or null when it is off stage. */
function placeInSpan(packet: Packet, raw: number): Point3 | null {
  const [s0, s1] = packet.span ?? [0, 1];
  if (!packet.visible || raw < s0 || (raw > s1 && s1 < 1)) return null;
  const local = Math.min(1, Math.max(0, (raw - s0) / (s1 - s0)));
  return samplePath3(packet.path, easeInOut(local));
}

function visitFocus(
  state: State,
  again: boolean,
  cut: boolean,
  down: boolean,
): Focus {
  const { chapter, cards } = state.story;
  const name = "example.com";
  if (chapter < 1)
    return {
      heading: again
        ? "Can the browser reuse an address?"
        : "Where should the browser send its request?",
      cells: [
        ["Browser", name],
        ["Address", again ? IP : "Unknown"],
        ["Website", "Not contacted"],
      ],
    };
  if (chapter === 1) {
    if (state.knowsAddress)
      return {
        heading: again
          ? "First visit asked DNS · This visit skips it"
          : "The browser saves the answer",
        cells: [
          ["Name", name],
          [again ? "Saved address" : "DNS answer", IP],
          ["Browser", "Ready to connect"],
        ],
      };
    if (down)
      return {
        heading: "DNS failed · No request sent",
        cells: [
          ["Browser", name],
          ["DNS resolver", "No answer"],
          ["Website", "Not contacted"],
        ],
      };
    const next = {
      root: ["Root server", "Ask .com"],
      tld: [".com server", "Ask the site’s DNS"],
      auth: ["Site DNS", IP],
    };
    const [server, reply] = state.asking
      ? next[state.asking]
      : ["DNS resolver", "Looking up name"];
    return {
      heading: "Find the address of example.com",
      cells: [
        [state.asking ? "Resolver" : "Browser", name],
        ["Ask", server],
        ["Reply", reply],
      ],
    };
  }
  if (chapter === 2)
    return {
      heading:
        state.ispNote && cut
          ? "Cable cut · The lower route still works"
          : "Request the home page",
      cells: [
        ["Browser", "GET /"],
        [
          "Next stop",
          state.ispNote ? (cut ? "Lower router" : "Upper router") : "Provider",
        ],
        ["Destination", IP],
      ],
    };
  if (chapter === 3)
    return {
      heading: state.activeLinks.length
        ? "Send the pieces home"
        : "Prepare the reply",
      cells: [
        ["Server", name],
        ["Page", "4.2 KB HTML"],
        [
          "Response",
          !state.pieces[0].visible
            ? "Page found"
            : state.activeLinks.length
              ? cut
                ? "Lower route"
                : "Two routes"
              : "3 packets",
        ],
      ],
    };
  const slots = cards[2];
  const browserCard = cards[0];
  const loaded =
    browserCard.kind === "browser" && browserCard.status === "loaded";
  const ordered = state.laptopNote?.tone === "success";
  return {
    heading: loaded
      ? "Page loaded · example.com"
      : ordered
        ? "Reading order"
        : "Arrival order at the laptop",
    parallel: true,
    cells:
      slots.kind === "slots"
        ? slots.slots.map((slot, i) => [
            ["First", "Second", "Third"][i],
            slot ? `Piece ${slot}` : "Waiting",
          ])
        : [],
  };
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
  const piece0Ref = useRef<SVGGElement>(null);
  const piece1Ref = useRef<SVGGElement>(null);
  const piece2Ref = useRef<SVGGElement>(null);
  const { svgRef, look, inspect } = useStageCamera(WIDTH, HEIGHT, sim.reduceMotion);
  const durationSeconds = typeof move.duration === "number" ? move.duration : 0;
  const stepKey = `${visit}-${broken}-${sim.index}`;

  useStepAnimation(stepKey, durationSeconds, (raw) => {
    const t = easeInOut(raw);
    const cam = state.camera;
    let camAt: Point3 | undefined = cam?.at;

    const singles: [React.RefObject<SVGGElement | null>, Packet, Camera["follow"]][] = [
      [queryRef, state.query, "query"],
      [askRef, state.ask, undefined],
      [replyRef, state.reply, undefined],
      [answerRef, state.answer, "answer"],
      [requestRef, state.request, "request"],
    ];
    for (const [ref, packet, name] of singles) {
      const at = packet.span ? placeInSpan(packet, raw) : samplePath3(packet.path, t);
      moveGroupTo(ref.current, PUCK_ORIGIN, at ?? packet.path[0], P, at !== null && packet.visible);
      if (name && cam?.follow === name && at) camAt = at;
    }

    const refs = [piece0Ref.current, piece1Ref.current, piece2Ref.current];
    const sum: Point3 = [0, 0, 0];
    for (let i = 0; i < 3; i++) {
      const piece = state.pieces[i];
      const delay = state.pieceDelays[i];
      const local =
        raw >= 1
          ? 1
          : delay < 1
            ? Math.min(1, Math.max(0, (raw - delay) / (1 - delay)))
            : 1;
      const at = samplePath3(piece.path, easeInOut(local));
      sum[0] += at[0] / 3;
      sum[1] += at[1] / 3;
      sum[2] += at[2] / 3;
      moveGroupTo(refs[i], PUCK_ORIGIN, at, P, piece.visible);
    }
    if (cam?.follow === "pieces") camAt = sum;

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
  const visibility = (visible: boolean) => visible ? "iso-sim-live" : "iso-sim-dim";
  const resolverTone: Tone = state.asking ? "active" : state.dnsTone;

  return (
    <SimulationFrame
      sim={sim}
      inspect={inspect}
      chapter={CHAPTERS[state.story.chapter]}
      focus={visitFocus(state, visit === "again", cut, dnsDown)}
      summary={sim.atEnd && dnsDown && visit === "first" && (
        <button type="button" onClick={() => setBroken("none")}>Restore DNS and return to Ready</button>
      )}
      title="Follow one visit to example.com"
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
        svgRef={svgRef}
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
            <g key={id} className={visibility(status !== "idle")}>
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
            <g key={id} className={visibility(state.asking === id)}>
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
        <g className={visibility(state.story.chapter === 1 && !state.knowsAddress)}>
          <ChassisUnit art={DNS_ART.chassis} lampTone={resolverTone}>
            <Solid paths={DNS_ART.drum} tone="hi" crease="lo" />
            <Line d={DNS_ART.drumKnurl} tone="faint" />
            <Line d={DNS_ART.drumBand} tone="lo" />
            <Solid paths={DNS_ART.drumCap} tone="hi" crease="faint" />
            <Line d={DNS_ART.drumRing} tone="lo" />
          </ChassisUnit>
        </g>
        <FaceText transform={DNS_ART.label} size={6.5} tone="hi">
          DNS RESOLVER
        </FaceText>
        <FaceText transform={DNS_ART.sublabel} size={5.2} tone="mid">
          NAMES -&gt; IP
        </FaceText>

        {/* 6. Upper 2-hop router rail + physical bridge gate */}
        <g className={visibility(cut || top1Tone !== "neutral" || top2Tone !== "neutral")}>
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
              {`example.com = ${IP}`}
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

        {/* 8. Far-right: example.com server rack with 3 top receiving slots */}
        <g className={visibility(state.story.chapter === 2 || state.story.chapter === 3)}>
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
        <g className={visibility(low1Tone !== "neutral" || low2Tone !== "neutral")}>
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
