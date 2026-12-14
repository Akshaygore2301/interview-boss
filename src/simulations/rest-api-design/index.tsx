import { iso } from "@/components/analogy/iso/iso-kit";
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
  BOOK_IDS,
  VIEW_H,
  VIEW_W,
  buildLibraryRig,
  type BookId,
  type DrawerArt,
} from "./geometry";
import styles from "./stage.module.css";

const TITLES: Record<BookId, string> = {
  41: "Emma",
  42: "Dracula",
  43: "Hamlet",
  44: "Beowulf",
};

const AUTO_ZOOM = 3;

type Method = "GET" | "POST" | "PUT" | "DELETE";
type Path = "/books" | "/books/42";
type RequestLine = `${Method} ${Path}`;
type Scenario = "builder" | "get-delete" | "rename";

const METHODS: Method[] = ["GET", "POST", "PUT", "DELETE"];
const PATHS: Path[] = ["/books", "/books/42"];

type BookStatus =
  "absent" | "stored" | "read" | "added" | "changed" | "deleted";
type Book = { status: BookStatus; copies: number };
type Books = Record<BookId, Book>;

type PuckSlot = "reqA" | "reqB" | "res";

type RigPacket = {
  slot: PuckSlot;
  label: string;
  visible: boolean;
  tone?: Tone;
  /** When it travels, as shares of the step's movement. Default: all of it. */
  window?: readonly [number, number];
};

type ReadoutLine = {
  text: string;
  look?: "strong" | "muted" | "active" | "failure";
  /** Plain words rather than code. */
  prose?: boolean;
  /** Characters to indent by. */
  indent?: number;
  visible?: boolean;
};

type State = {
  packets: RigPacket[];
  books: Books;
  wireActive: boolean;
  /** Books the server is reaching for right now. */
  reaching: BookId[];
  clientTone: Tone;
  serverTone: Tone;
  activeMethod: Method;
  activePath: string;
  statusCode: string;
  semaphoreTone: Tone;
  serverNote?: { text: string; tone: Tone };
  shelfNote?: string;
  requestHeading: string;
  request: ReadoutLine[];
  response: ReadoutLine[];
  showResponse: boolean;
  /** When the response appears, as a share of the step's movement. */
  responseAt: number;
};

const SHELF: Books = {
  41: { status: "stored", copies: 2 },
  42: { status: "stored", copies: 2 },
  43: { status: "stored", copies: 1 },
  44: { status: "absent", copies: 1 },
};

const START: State = {
  packets: [],
  books: SHELF,
  wireActive: false,
  reaching: [],
  clientTone: "neutral",
  serverTone: "neutral",
  activeMethod: "GET",
  activePath: "/books/42",
  statusCode: "---",
  semaphoreTone: "neutral",
  requestHeading: "Request",
  request: [],
  response: [],
  showResponse: false,
  responseAt: 0,
};

const json = (id: BookId, copies: number, field = "title") =>
  `{ "id": ${id}, "${field}": "${TITLES[id]}", "copies": ${copies} }`;

const NEW_BOOK = `{ "title": "Beowulf", "copies": 1 }`;

/** Once the server has answered, books it only read go back to normal. */
function settle(books: Books): Books {
  const settled = { ...books };
  for (const id of BOOK_IDS) {
    const { status, copies } = books[id];
    if (status === "read") settled[id] = { status: "stored", copies };
  }
  return settled;
}

// ---------------------------------------------------------------------------
// Building a request

type Exchange = {
  ready: string;
  send: string;
  act: string;
  answer: string;
  body?: string[];
  status: string;
  serverNote: string;
  changes?: Partial<Books>;
  response: ReadoutLine[];
};

/**
 * A 405 answer: the Allow header, then a Problem Details body (RFC 9457), the
 * error shape the Lesson recommends.
 */
const notAllowed = (
  method: Method,
  path: Path,
  allow: string,
): ReadoutLine[] => [
  { text: `Allow: ${allow}`, look: "muted" },
  { text: "Content-Type: application/problem+json", look: "muted" },
  { text: `{ "type": "https://library.example/problems/method-not-allowed",` },
  { text: `"title": "Method not allowed", "status": 405,`, indent: 2 },
  { text: `"detail": "${method} is not allowed on ${path}." }`, indent: 2 },
];

const PLAY = "Press Play to send it, or pick another method or path above.";
const SEE = "Press Play to see how the server answers.";
const REFUSED = "Not allowed here";

const EXCHANGES: Record<RequestLine, Exchange> = {
  "GET /books": {
    ready: `GET /books asks for the whole collection of books. ${PLAY}`,
    send: "Your app sends the request. The path /books names the collection, and the method GET says: read it, change nothing.",
    act: "The server reads every book. Nothing changes, so sending this request again, even a hundred times, is harmless.",
    answer:
      "The server answers 200 OK with the list of books. The status code alone tells your app it worked.",
    status: "200 OK",
    serverNote: "Reads every book",
    changes: {
      41: { status: "read", copies: 2 },
      42: { status: "read", copies: 2 },
      43: { status: "read", copies: 1 },
    },
    response: [
      { text: `[${json(41, 2)},` },
      { text: `${json(42, 2)},`, indent: 1 },
      { text: `${json(43, 1)}]`, indent: 1 },
    ],
  },
  "GET /books/42": {
    ready: `GET /books/42 asks for one book, number 42. ${PLAY}`,
    send: "Your app sends the request. The path /books/42 names one book, and the method GET says: read it, change nothing.",
    act: "The server finds book 42 and reads it. Nothing changes, so asking again is always harmless.",
    answer:
      "The server answers 200 OK with book 42 in the body, written as JSON your app can read.",
    status: "200 OK",
    serverNote: "Reads book 42",
    changes: { 42: { status: "read", copies: 2 } },
    response: [{ text: json(42, 2) }],
  },
  "POST /books": {
    ready: `POST /books asks the server to add a new book to the collection. ${PLAY}`,
    send: "Your app sends the request with the new book in its body. POST to a collection means: add this to it.",
    act: "The server stores the new book and gives it the next free number, 44. Sending this twice would add two books.",
    answer:
      "The server answers 201 Created. Its Location header tells your app where the new book lives: /books/44.",
    body: [NEW_BOOK],
    status: "201 Created",
    serverNote: "Adds book 44",
    changes: { 44: { status: "added", copies: 1 } },
    response: [
      { text: "Location: /books/44", look: "muted" },
      { text: json(44, 1) },
    ],
  },
  "POST /books/42": {
    ready: `POST /books/42 asks to add something to book 42, one book rather than the collection. ${SEE}`,
    send: "Your app sends the request with a new book in its body, aimed at one existing book instead of the collection.",
    act: "This API has no way to add something to a single book, so the server refuses. No book changes.",
    answer:
      "The server answers 405 Method Not Allowed. The Allow header lists what works on /books/42, and a Problem Details body explains the error.",
    body: [NEW_BOOK],
    status: "405 Method Not Allowed",
    serverNote: REFUSED,
    response: notAllowed("POST", "/books/42", "GET, PUT, DELETE"),
  },
  "PUT /books": {
    ready: `PUT /books asks to replace the whole collection with the list in its body. ${SEE}`,
    send: "Your app sends a list with one book in its body. If the server accepted it, every other book would be gone.",
    act: "This API does not let anyone replace the whole collection in one request, so the server refuses. No book changes.",
    answer:
      "The server answers 405 Method Not Allowed. The Allow header lists what works on /books, and a Problem Details body explains the error.",
    body: [`[${NEW_BOOK}]`],
    status: "405 Method Not Allowed",
    serverNote: REFUSED,
    response: notAllowed("PUT", "/books", "GET, POST"),
  },
  "PUT /books/42": {
    ready: `PUT /books/42 sends a full new version of book 42 to replace the old one. ${PLAY}`,
    send: "Your app sends the request with the whole book in its body, now with 3 copies. PUT means: store exactly this at this path.",
    act: "The server replaces book 42 with what you sent. Sending the same PUT twice gives the same result: 3 copies, not 4.",
    answer:
      "The server answers 200 OK and sends back book 42 as it is now stored.",
    body: [`{ "title": "Dracula", "copies": 3 }`],
    status: "200 OK",
    serverNote: "Replaces book 42",
    changes: { 42: { status: "changed", copies: 3 } },
    response: [{ text: json(42, 3) }],
  },
  "DELETE /books": {
    ready: `DELETE /books asks to remove the whole collection, every book at once. ${SEE}`,
    send: "Your app sends the request. With no book number in the path, it points at the whole collection.",
    act: "Deleting every book with one request is too risky, so this API does not allow it. The server refuses and no book changes.",
    answer:
      "The server answers 405 Method Not Allowed. The Allow header lists what works on /books, and a Problem Details body explains the error.",
    status: "405 Method Not Allowed",
    serverNote: REFUSED,
    response: notAllowed("DELETE", "/books", "GET, POST"),
  },
  "DELETE /books/42": {
    ready: `DELETE /books/42 asks the server to remove book 42. ${PLAY}`,
    send: "Your app sends the request. It needs no body: the path says which book, and the method says what to do with it.",
    act: "The server deletes book 42. Sending the same DELETE again changes nothing more, because the book is already gone.",
    answer:
      "The server answers 204 No Content: it worked, and there is nothing to send back.",
    status: "204 No Content",
    serverNote: "Deletes book 42",
    changes: { 42: { status: "deleted", copies: 2 } },
    response: [{ text: "No body", look: "muted", prose: true }],
  },
};

function buildExchange(method: Method, path: Path): Step<State>[] {
  const line: RequestLine = `${method} ${path}`;
  const exchange = EXCHANGES[line];
  const reply = exchange.status;
  const statusCode = reply.slice(0, 3);
  const ok = reply.startsWith("2");

  const ready: State = {
    ...START,
    activeMethod: method,
    activePath: path,
    packets: [],
    request: [
      { text: line, look: "strong" },
      ...(exchange.body ?? []).map((text) => ({ text })),
    ],
    response: exchange.response,
  };

  const sending: State = {
    ...ready,
    packets: [{ slot: "reqA", label: line, visible: true, tone: "active" }],
    wireActive: true,
  };

  const changes = exchange.changes ?? {};
  const acting: State = {
    ...sending,
    packets: [],
    books: { ...SHELF, ...changes },
    wireActive: false,
    reaching: BOOK_IDS.filter((id) => id in changes),
    serverTone: ok ? "active" : "failure",
    statusCode: ok ? "..." : statusCode,
    semaphoreTone: ok ? "active" : "failure",
    serverNote: { text: exchange.serverNote, tone: ok ? "active" : "failure" },
  };

  const answered: State = {
    ...acting,
    packets: [
      {
        slot: "res",
        label: reply,
        visible: true,
        tone: ok ? "success" : "failure",
      },
    ],
    books: settle(acting.books),
    wireActive: true,
    reaching: [],
    serverTone: "neutral",
    statusCode,
    semaphoreTone: ok ? "success" : "failure",
    showResponse: true,
    responseAt: 1,
  };

  return [
    { caption: exchange.ready, state: ready },
    { caption: exchange.send, state: sending, duration: 1400, tone: "active" },
    {
      caption: exchange.act,
      state: acting,
      duration: 500,
      tone: ok ? "active" : "failure",
    },
    {
      caption: exchange.answer,
      state: answered,
      duration: 1400,
      tone: ok ? "success" : "failure",
    },
  ];
}

// ---------------------------------------------------------------------------
// Break it: delete with GET

function buildGetDelete(): Step<State>[] {
  const link = (id: BookId) => `GET /books/${id}/delete`;
  const OK = "200 OK";
  const links = (followed: BookId[]): ReadoutLine[] =>
    ([41, 42, 43] as const).map((id) => ({
      text: link(id),
      look: followed.includes(id) ? "active" : undefined,
    }));

  const ready: State = {
    ...START,
    activeMethod: "GET",
    activePath: "/books/*/delete",
    packets: [],
    requestHeading: "Links on a web page",
    request: links([]),
  };

  const first: State = {
    ...ready,
    packets: [{ slot: "reqA", label: link(41), visible: true, tone: "active" }],
    wireActive: true,
    request: links([41]),
  };

  const deleted: State = {
    ...first,
    packets: [],
    books: { ...SHELF, 41: { status: "deleted", copies: 2 } },
    wireActive: false,
    reaching: [41],
    serverTone: "failure",
    statusCode: "DEL",
    semaphoreTone: "failure",
    serverNote: { text: "Deletes on GET", tone: "failure" },
  };

  const answered: State = {
    ...deleted,
    packets: [{ slot: "res", label: OK, visible: true, tone: "success" }],
    wireActive: true,
    reaching: [],
    statusCode: "200",
    semaphoreTone: "success",
  };

  const rest: State = {
    ...answered,
    packets: [
      {
        slot: "reqA",
        label: link(42),
        visible: true,
        tone: "failure",
        window: [0, 0.5],
      },
      {
        slot: "reqB",
        label: link(43),
        visible: true,
        tone: "failure",
        window: [0.5, 1],
      },
    ],
    request: links([41, 42, 43]),
    statusCode: "200",
    semaphoreTone: "failure",
  };

  const gone: State = {
    ...rest,
    packets: [],
    books: {
      ...rest.books,
      42: { status: "deleted", copies: 2 },
      43: { status: "deleted", copies: 1 },
    },
    wireActive: false,
    reaching: [42, 43],
    statusCode: "200",
    semaphoreTone: "failure",
    shelfNote: "No books left",
  };

  return [
    {
      caption:
        "This API deletes a book when anyone opens a link like /books/42/delete. Press Play to see what happens when a search engine visits.",
      state: ready,
    },
    {
      caption:
        "A search engine follows each link with GET. It expects to read a page without changing any books.",
      state: first,
      duration: 1400,
      tone: "active",
    },
    {
      caption:
        "The server treats the GET as an order and deletes book 41. A request that should only read has changed data.",
      state: deleted,
      duration: 500,
      tone: "failure",
    },
    {
      caption:
        "The server answers 200 OK. To the crawler this was an ordinary page visit, so it moves on to the next link.",
      state: answered,
      duration: 1400,
      tone: "failure",
    },
    {
      caption:
        "It follows the next two links the same way, one after the other.",
      state: rest,
      duration: 2600,
      tone: "failure",
    },
    {
      caption:
        "The server deletes books 42 and 43 too. Use DELETE for removal so a crawler cannot erase the catalogue with GET.",
      state: gone,
      duration: 500,
      tone: "failure",
    },
  ];
}

// ---------------------------------------------------------------------------
// Break it: rename a field without versioning

function buildRename(): Step<State>[] {
  const line: RequestLine = "GET /books/42";
  const reply = "200 OK";
  const response = (broken: boolean): ReadoutLine[] => [
    { text: json(42, 2, "name") },
    {
      text: `No "title" field, so the screen is blank`,
      look: "failure",
      prose: true,
      visible: broken,
    },
  ];

  const ready: State = {
    ...START,
    activeMethod: "GET",
    activePath: "/books/42",
    packets: [],
    request: [{ text: line, look: "strong" }],
    response: response(false),
  };

  const sending: State = {
    ...ready,
    packets: [{ slot: "reqA", label: line, visible: true, tone: "active" }],
    wireActive: true,
  };

  const reading: State = {
    ...sending,
    packets: [],
    books: { ...SHELF, 42: { status: "read", copies: 2 } },
    wireActive: false,
    reaching: [42],
    serverTone: "active",
    statusCode: "...",
    semaphoreTone: "active",
    serverNote: { text: "Reads book 42", tone: "active" },
  };

  const answered: State = {
    ...reading,
    packets: [{ slot: "res", label: reply, visible: true, tone: "success" }],
    books: settle(reading.books),
    wireActive: true,
    reaching: [],
    serverTone: "neutral",
    statusCode: "200",
    semaphoreTone: "success",
    showResponse: true,
    responseAt: 1,
  };

  const broken: State = {
    ...answered,
    packets: [],
    wireActive: false,
    clientTone: "failure",
    response: response(true),
    responseAt: 0,
  };

  return [
    {
      caption:
        'The team renamed the field "title" to "name", with no new API version. Last year\'s phone app still expects "title". Press Play to follow its request.',
      state: ready,
    },
    {
      caption:
        "The old phone app asks for book 42, the same request it has always sent.",
      state: sending,
      duration: 1400,
      tone: "active",
    },
    {
      caption:
        'The server finds book 42. Its new code puts the book\'s name in a field called "name" instead of "title".',
      state: reading,
      duration: 500,
      tone: "active",
    },
    {
      caption:
        "The server answers 200 OK with the book. As far as the server can tell, everything worked.",
      state: answered,
      duration: 1400,
      tone: "success",
    },
    {
      caption:
        'The old app looks for "title", finds nothing, and shows a blank screen. A new version, /v2, would have let this app keep using /v1 unchanged.',
      state: broken,
      duration: 500,
      tone: "failure",
    },
  ];
}

// ---------------------------------------------------------------------------
// Drawing

const CLIENTS: Record<Scenario, { label: string; sublabel: string }> = {
  builder: { label: "YOUR APP", sublabel: "client" },
  "get-delete": { label: "CRAWLER", sublabel: "follows links" },
  rename: { label: "OLD APP", sublabel: "expects title" },
};

function drawerTone(status: BookStatus): Tone {
  if (status === "read") return "active";
  if (status === "added" || status === "changed") return "success";
  if (status === "deleted") return "failure";
  return "neutral";
}

function CatalogDrawer({
  drawer,
  book,
  reaching,
}: {
  drawer: DrawerArt;
  book: Book;
  reaching: boolean;
}) {
  const absent = book.status === "absent";
  const deleted = book.status === "deleted";
  const tone = drawerTone(book.status);
  const open =
    !absent &&
    (reaching ||
      book.status === "read" ||
      book.status === "added" ||
      book.status === "changed");

  const metaText = deleted
    ? "DEL"
    : book.copies === 1
      ? "1x"
      : `${book.copies}x`;

  return (
    <g>
      <Line d={drawer.bayOutline} tone="faint" />
      {absent ? null : (
        <g
          className={deleted ? "iso-sim-dim" : "iso-sim-live"}
          transform={open ? drawer.slideTransform : undefined}
        >
          <g className="iso-sim-puck" data-tone={tone}>
            <Solid
              paths={drawer.box}
              tone={tone === "neutral" ? "mid" : "hi"}
              crease="faint"
              lit={open}
            />
          </g>
          <Solid paths={drawer.handle} tone="mid" crease="none" />
          <g className="iso-sim-lamp" data-tone={tone}>
            <Solid paths={drawer.lamp} tone="mid" crease="none" />
          </g>
          <FaceText
            transform={drawer.labelMatrix}
            size={5.2}
            tone={deleted ? "lo" : "hi"}
          >
            {`#${drawer.id} ${TITLES[drawer.id]}`}
          </FaceText>
          <text
            className="iso-face-text iso-sim-text"
            data-tone={
              deleted ? "failure" : tone === "neutral" ? undefined : tone
            }
            transform={drawer.metaMatrix}
            fontSize={4.8}
            textAnchor="end"
          >
            {metaText}
          </text>
        </g>
      )}
    </g>
  );
}

function catalogueFocus(state: State, scenario: Scenario): Focus {
  const request = `${state.activeMethod} ${state.activePath}`;
  if (scenario === "get-delete") {
    const deleted = (id: BookId) => state.books[id].status === "deleted";
    return {
      heading: BOOK_IDS.some(deleted)
        ? "A read request changed the catalogue"
        : "What happens when a crawler follows these links?",
      cells: BOOK_IDS.filter((id) => SHELF[id].status !== "absent").map(
        (id) => {
          return [TITLES[id], deleted(id) ? "Deleted" : "On shelf"];
        },
      ),
      parallel: true,
    };
  }
  if (scenario === "rename") {
    return {
      heading:
        state.clientTone === "failure"
          ? "200 OK, but the app cannot find the title"
          : "Can the old app read the new response?",
      cells: [
        ["App expects", "title"],
        ["Server sends", state.showResponse ? "name" : "Waiting"],
        ["Screen", state.clientTone === "failure" ? "Blank title" : "Waiting"],
      ],
    };
  }

  const count = (books: Books) =>
    BOOK_IDS.filter((id) => !["absent", "deleted"].includes(books[id].status))
      .length;
  const describe = (books: Books) => {
    if (state.activePath === "/books") return `${count(books)} books`;
    const book = books[42];
    return book.status === "deleted" ? "Removed" : `${book.copies} copies`;
  };
  const rejected = state.statusCode === "405";
  const before = describe(SHELF);
  const after = describe(state.books);
  return {
    heading: rejected ? `${request} · Method not allowed` : request,
    cells: [
      [
        state.activePath === "/books" ? "Catalogue before" : "Dracula before",
        before,
      ],
      [
        "Server",
        state.serverNote?.text ??
          (state.wireActive ? "Receiving request" : "Waiting"),
      ],
      [
        "After",
        state.serverNote
          ? after === before
            ? `${after} · Unchanged`
            : after
          : "Pending",
      ],
    ],
  };
}

function ExchangeDetails({ state }: { state: State }) {
  return (
    <div className={styles.details}>
      <strong>{state.requestHeading}</strong>
      <pre>
        {state.request.map((line, i) => (
          <span key={i} data-look={line.look}>
            {line.text}
            {"\n"}
          </span>
        ))}
      </pre>
      {state.showResponse && (
        <>
          <strong>Response · {state.statusCode}</strong>
          <pre>
            {state.response
              .filter((line) => line.visible !== false)
              .map((line, i) => (
                <span key={i} data-look={line.look} data-prose={line.prose}>
                  {" ".repeat(line.indent ?? 0) + line.text}
                  {"\n"}
                </span>
              ))}
          </pre>
        </>
      )}
      <strong>Catalogue</strong>
      {BOOK_IDS.filter((id) => state.books[id].status !== "absent").map(
        (id) => {
          const { copies, status } = state.books[id];
          return (
            <div key={id}>
              {id} · {TITLES[id]} ·{" "}
              {status === "deleted"
                ? "Deleted"
                : `${copies} ${copies === 1 ? "copy" : "copies"}`}
            </div>
          );
        },
      )}
    </div>
  );
}

export default function RestApiDesign() {
  const [method, setMethod] = useState<Method>("GET");
  const [path, setPath] = useState<Path>("/books/42");
  const [scenario, setScenario] = useState<Scenario>("builder");

  const rig = useMemo(() => buildLibraryRig(), []);

  const steps = useMemo(() => {
    if (scenario === "get-delete") return buildGetDelete();
    if (scenario === "rename") return buildRename();
    return buildExchange(method, path);
  }, [scenario, method, path]);

  const sim = useSimulation(steps);
  const { state, move } = sim;
  const { svgRef, look, inspect } = useStageCamera(
    VIEW_W,
    VIEW_H,
    sim.reduceMotion,
    8,
  );
  const building = scenario === "builder";
  const client = CLIENTS[scenario];

  const reqARef = useRef<SVGGElement>(null);
  const reqBRef = useRef<SVGGElement>(null);
  const resRef = useRef<SVGGElement>(null);
  const stampHeadRef = useRef<SVGGElement>(null);
  const responseRef = useRef<HTMLSpanElement>(null);

  const durationSeconds = typeof move.duration === "number" ? move.duration : 0;
  const stepKey = `${scenario}:${method}:${path}:${sim.index}`;

  const reqAPacket = state.packets.find((p) => p.slot === "reqA");
  const reqBPacket = state.packets.find((p) => p.slot === "reqB");
  const resPacket = state.packets.find((p) => p.slot === "res");

  const reply = resPacket?.label ??
    (state.showResponse || state.shelfNote ? state.statusCode : undefined);

  useStepAnimation(stepKey, durationSeconds, (raw) => {
    if (sim.atStart) {
      look(null);
    } else if (state.showResponse && raw >= 0.85) {
      look(iso([54, 62, 32], rig.P), AUTO_ZOOM);
    } else if (!state.wireActive) {
      look(rig.cabinet.drawerCenter, AUTO_ZOOM);
    }
    let stampDip = 0;

    const animateSlot = (
      el: SVGGElement | null,
      packet: RigPacket | undefined,
      origin: readonly [number, number, number],
      track: readonly (readonly [number, number, number])[],
      isRequest: boolean,
    ) => {
      if (!packet || !packet.visible) {
        moveGroupTo(el, [...origin], [...origin], rig.P, false, 0);
        return;
      }
      const [w0, w1] = packet.window ?? [0, 1];
      if (raw < w0 || raw > w1) {
        moveGroupTo(el, [...origin], [...origin], rig.P, false, 0);
        return;
      }
      const span = Math.max(1e-6, w1 - w0);
      const local = Math.min(1, Math.max(0, (raw - w0) / span));
      const eased = easeInOut(local);
      const pt = samplePath3(
        track as readonly [number, number, number][],
        eased,
      );
      moveGroupTo(el, [...origin], pt, rig.P, true, 1);
      if (isRequest || raw < 0.85) {
        const [x, y] = iso(pt, rig.P);
        look([x, y - 28], AUTO_ZOOM);
      }

      if (isRequest && eased >= 0.36 && eased <= 0.64) {
        const phase = (eased - 0.36) / 0.28;
        stampDip = Math.max(stampDip, Math.sin(phase * Math.PI));
      }
    };

    animateSlot(
      reqARef.current,
      reqAPacket,
      rig.pucks.reqA.origin,
      rig.tracks.reqPath,
      true,
    );
    animateSlot(
      reqBRef.current,
      reqBPacket,
      rig.pucks.reqB.origin,
      rig.tracks.reqPath,
      true,
    );
    animateSlot(
      resRef.current,
      resPacket,
      rig.pucks.res.origin,
      rig.tracks.resPath,
      false,
    );

    if (stampHeadRef.current) {
      stampHeadRef.current.setAttribute(
        "transform",
        stampDip > 0.01 ? rig.arch.stampDipTransform(stampDip) : "",
      );
    }

    if (responseRef.current) {
      if (!reply) {
        responseRef.current.style.opacity = "0";
      } else if (state.responseAt > 0 && durationSeconds > 0) {
        const reveal = raw >= 0.85 ? (raw - 0.85) / 0.15 : 0;
        responseRef.current.style.opacity = String(reveal);
      } else {
        responseRef.current.style.opacity = "1";
      }
    }
  });

  const toggle = (next: Scenario) =>
    setScenario((current) => (current === next ? "builder" : next));

  const reqTrackTone =
    state.wireActive && (reqAPacket?.visible || reqBPacket?.visible)
      ? reqAPacket?.tone === "failure"
        ? "red"
        : "blue"
      : "lo";
  const resTrackTone =
    state.wireActive && resPacket?.visible
      ? resPacket.tone === "failure"
        ? "red"
        : "green"
      : "lo";

  const archTone: Tone =
    reqAPacket?.tone === "failure"
      ? "failure"
      : reqAPacket?.visible || reqBPacket?.visible
        ? "active"
        : "neutral";

  const clientBroken = state.clientTone === "failure";
  const activity =
    state.shelfNote ??
    (clientBroken
      ? "Missing title"
      : reply
        ? state.statusCode === "405"
          ? "Request refused"
          : "Reply to app"
        : state.wireActive
          ? "Sending request"
          : (state.serverNote?.text ?? "Library API"));
  const initialResponseOpacity =
    reply &&
    (state.responseAt === 0 || durationSeconds === 0)
      ? 1
      : 0;

  return (
    <SimulationFrame
      sim={sim}
      inspect={inspect}
      focus={catalogueFocus(state, scenario)}
      chapter={reply ? "Response" : !state.wireActive ? "Catalogue" : "Request"}
      meter={reply}
      detailsLabel="Request, response and catalogue"
      panel={<ExchangeDetails state={state} />}
      title="Send a request to a library API"
      options={
        <>
          {/* During a "Break it" scenario nothing is selected here; picking
              a method or path returns to your own request. */}
          <OptionGroup<Method | "">
            label="Method"
            value={building ? method : ""}
            options={METHODS.map((m) => ({ value: m, label: m }))}
            onChange={(m) => {
              if (!m) return;
              setMethod(m);
              setScenario("builder");
            }}
          />
          <OptionGroup<Path | "">
            label="Path"
            value={building ? path : ""}
            options={PATHS.map((p) => ({ value: p, label: p }))}
            onChange={(p) => {
              if (!p) return;
              setPath(p);
              setScenario("builder");
            }}
          />
        </>
      }
      breakIt={
        <>
          <BreakItButton
            active={scenario === "get-delete"}
            onClick={() => toggle("get-delete")}
          >
            Delete with GET
          </BreakItButton>
          <BreakItButton
            active={scenario === "rename"}
            onClick={() => toggle("rename")}
          >
            Rename a field without versioning
          </BreakItButton>
        </>
      }
    >
      <div className={styles.diagram}>
        <div className={styles.exchange}>
          <div>
            <span>App request</span>
            <code>
              {scenario === "get-delete"
                ? reqBPacket || state.shelfNote
                  ? "GET · 2 links"
                  : "GET · delete link"
                : state.request[0].text}
            </code>
          </div>
          <div>
            <span>API response</span>
            <code>
              {!reply && "Waiting"}
              <span
                ref={responseRef}
                style={{ opacity: initialResponseOpacity }}
                data-tone={state.semaphoreTone}
              >
                {state.statusCode === "405" ? "405" : reply}
              </span>
            </code>
          </div>
        </div>
        <IsoSimulationStage
          svgRef={svgRef}
          width={VIEW_W}
          height={VIEW_H}
          label="The library app sends a request through the method gate. The catalogue returns the response on the lower track."
        >
          {/* 1. Bench plinth base */}
          <path className="iso-halo" d={rig.bench.halo} />
          {rig.bench.feet.map((foot, idx) => (
            <g key={idx}>
              <Solid paths={foot[0]} tone="lo" crease="none" />
              <Solid paths={foot[1]} tone="mid" crease="none" />
            </g>
          ))}
          <Solid paths={rig.bench.slab} tone="hi" crease="faint" />
          <Line d={rig.bench.groove} tone="faint" />
          <Line d={rig.bench.screwRings} tone="faint" />
          <Dots points={rig.bench.screws} size={0.8} tone="mid" />
          <Solid paths={rig.bench.label} tone="mid" crease="none" />
          <Line d={rig.bench.labelLine} tone="faint" />
          <Line d={rig.bench.labelRule} tone="lo" />
          <Dots points={rig.bench.labelScrews} size={0.6} tone="mid" />

          {/* 2. Twin-rail conduit beds & tracks */}
          <Solid paths={rig.tracks.reqBed} tone="lo" crease="none" />
          <Solid paths={rig.tracks.resBed} tone="lo" crease="none" />
          <Line d={rig.tracks.reqTrack.ties} tone="faint" />
          <Line
            d={rig.tracks.reqTrack.railA}
            tone={reqTrackTone}
            flow={reqTrackTone !== "lo"}
          />
          <Line
            d={rig.tracks.reqTrack.railB}
            tone={reqTrackTone}
            flow={reqTrackTone !== "lo"}
          />
          <Line d={rig.tracks.resTrack.ties} tone="faint" />
          <Line
            d={rig.tracks.resTrack.railA}
            tone={resTrackTone}
            flow={resTrackTone !== "lo"}
          />
          <Line
            d={rig.tracks.resTrack.railB}
            tone={resTrackTone}
            flow={resTrackTone !== "lo"}
          />

          {/* 3. Left station: Client terminal console */}
          <Solid paths={rig.client.base} tone="hi" crease="faint" />
          <Solid paths={rig.client.portReq} tone="mid" crease="none" />
          <Solid paths={rig.client.portRes} tone="mid" crease="none" />
          <Solid paths={rig.client.chassis.body} tone="hi" crease="faint" />
          <Line d={rig.client.chassis.seam} tone="faint" />
          <Solid paths={rig.client.chassis.cap} tone="hi" crease="faint" />
          <Line d={rig.client.chassis.groove} tone="faint" />
          <Line d={rig.client.chassis.vents} tone="lo" />
          <Dots points={rig.client.chassis.screws} size={0.6} tone="mid" />
          <Line d={rig.client.screenBezel} tone="mid" />
          <g className="iso-sim-puck" data-tone={state.clientTone}>
            <Solid
              paths={rig.client.screenPlate}
              tone={clientBroken ? "hi" : "mid"}
              crease="none"
              lit={clientBroken}
            />
          </g>
          <FaceText transform={rig.client.titleMatrix} size={5.6} tone="hi">
            {reply ? "RESPONSE" : client.label}
          </FaceText>
          <text
            className="iso-face-text iso-sim-text"
            data-tone={clientBroken ? "failure" : undefined}
            transform={rig.client.subMatrix}
            fontSize={4.6}
          >
            {clientBroken
              ? 'NO "title"'
              : reply
                ? state.statusCode
                : client.sublabel}
          </text>
          <g className="iso-sim-lamp" data-tone={state.clientTone}>
            <Solid paths={rig.client.chassis.lamp} tone="hi" crease="none" />
          </g>
          <Solid paths={rig.client.keyboard} tone="mid" crease="faint" />
          <Dots points={rig.client.keyDots} size={0.65} tone="mid" />

          {/* 4. Arch back pillar (behind tracks & pucks) */}
          <Solid paths={rig.arch.backPillar} tone="hi" crease="faint" />

          {/* 5. Moving Request & Response Pucks (ref-driven, zero re-renders) */}
          <g
            ref={reqARef}
            className="iso-sim-puck"
            data-tone={reqAPacket?.tone ?? "active"}
            opacity="0"
          >
            <path className="iso-halo" d={rig.pucks.reqA.halo} />
            <Solid paths={rig.pucks.reqA.box} tone="hi" crease="faint" lit />
            <Line d={rig.pucks.reqA.stripe} tone="mid" />
            <Line d={rig.pucks.reqA.label} tone="faint" />
          </g>
          <g
            ref={reqBRef}
            className="iso-sim-puck"
            data-tone={reqBPacket?.tone ?? "failure"}
            opacity="0"
          >
            <path className="iso-halo" d={rig.pucks.reqB.halo} />
            <Solid paths={rig.pucks.reqB.box} tone="hi" crease="faint" lit />
            <Line d={rig.pucks.reqB.stripe} tone="mid" />
            <Line d={rig.pucks.reqB.label} tone="faint" />
          </g>
          <g
            ref={resRef}
            className="iso-sim-puck"
            data-tone={resPacket?.tone ?? "success"}
            opacity="0"
          >
            <path className="iso-halo" d={rig.pucks.res.halo} />
            <Solid paths={rig.pucks.res.box} tone="hi" crease="faint" lit />
            <Line d={rig.pucks.res.stripe} tone="mid" />
            <Line d={rig.pucks.res.label} tone="faint" />
          </g>

          {/* 6. Arch front pillar, dipping stamp head & overhead gantry bridge */}
          <g ref={stampHeadRef}>
            <Solid paths={rig.arch.stampHead} tone="hi" crease="faint" />
          </g>
          <Solid paths={rig.arch.frontPillar} tone="hi" crease="faint" />
          <Solid paths={rig.arch.bridge} tone="hi" crease="faint" />
          <Line d={rig.arch.bridgeGroove} tone="faint" />
          <Solid paths={rig.arch.stampPlate} tone="mid" crease="none" />
          <FaceText
            transform={rig.arch.methodMatrix}
            size={6.4}
            tone="hi"
            anchor="start"
          >
            {state.activeMethod}
          </FaceText>
          <FaceText
            transform={rig.arch.pathMatrix}
            size={4.4}
            tone="mid"
            anchor="middle"
          >
            {state.activeMethod}
          </FaceText>
          <g className="iso-sim-lamp" data-tone={archTone}>
            <Solid paths={rig.arch.bridgeLamp} tone="hi" crease="none" />
          </g>

          {/* 7. Right station: Library API Card-Catalog Server Cabinet */}
          <Solid paths={rig.cabinet.body} tone="hi" crease="faint" />
          <Solid paths={rig.cabinet.cap} tone="hi" crease="faint" />
          <Line d={rig.cabinet.topGroove} tone="faint" />
          <Line d={rig.cabinet.vents} tone="lo" />
          <Dots points={rig.cabinet.screws} size={0.6} tone="mid" />

          {/* Physical index drawers (#44 bottom -> #41 top for painter's order) */}
          {rig.cabinet.drawers.map((drawer) => (
            <CatalogDrawer
              key={drawer.id}
              drawer={drawer}
              book={state.books[drawer.id]}
              reaching={state.reaching.includes(drawer.id)}
            />
          ))}

          {/* Top Status Semaphore Tower */}
          <Solid paths={rig.cabinet.semaphore.base} tone="hi" crease="faint" />
          <Solid paths={rig.cabinet.semaphore.tower} tone="hi" crease="faint" />
          <g className="iso-sim-lamp" data-tone={state.semaphoreTone}>
            <Solid
              paths={rig.cabinet.semaphore.beacon}
              tone="hi"
              crease="faint"
            />
          </g>
          <text
            className="iso-face-text iso-sim-text"
            data-tone={
              state.semaphoreTone === "neutral"
                ? undefined
                : state.semaphoreTone
            }
            transform={rig.cabinet.semaphore.codeMatrix}
            fontSize={8.5}
            textAnchor="middle"
          >
            {state.statusCode}
          </text>
          <FaceText
            transform={rig.cabinet.semaphore.tagMatrix}
            size={3.8}
            tone="lo"
            anchor="middle"
          >
            HTTP
          </FaceText>
        </IsoSimulationStage>
        <div className={styles.shelf} aria-label="Library catalogue">
          {BOOK_IDS.map((id) => {
            const { status, copies } = state.books[id];
            return (
              <div key={id} data-status={status}>
                <span>{status === "absent" ? "Empty" : TITLES[id]}</span>
                <small>
                  {status === "absent"
                    ? "Free slot"
                    : status === "deleted"
                      ? "Deleted"
                      : copies === 1
                        ? "1 copy"
                        : `${copies} copies`}
                </small>
              </div>
            );
          })}
        </div>
        <div className={styles.activity} data-tone={state.serverTone}>
          {activity}
        </div>
      </div>
    </SimulationFrame>
  );
}
