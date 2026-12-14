import { motion, type Transition } from "motion/react";
import { useId, useMemo, useState } from "react";
import { Dots, Line, Solid } from "@/components/analogy/iso/react/draw";
import { BreakItButton, OptionGroup } from "@/components/simulation/controls";
import { IsoSimulationStage } from "@/components/simulation/IsoSimulationStage";
import {
  SimulationFrame,
  type Focus,
} from "@/components/simulation/SimulationFrame";
import {
  useSimulation,
  type SimulationApi,
  type Step,
  type Tone,
} from "@/components/simulation/useSimulation";
import { height, lookup, transfer, width } from "./geometry";

type Method = "scan" | "index";
type Mode = "without" | "with";

type LookupState = {
  kind: "lookup";
  method: Method;
  /** The row whose drawer is open, from 1 to 6, or null when every drawer is shut. */
  openRow: number | null;
  /** The rows the database has read so far, in order. */
  readRows: number[];
  /** Maya's card in the name index: resting, being read, or read. */
  indexCard: "rest" | "reading" | "read";
};

type TransferState = {
  kind: "transfer";
  mode: Mode;
  /** Ada's $30 debit: not made, waiting in the transaction, or saved. */
  debit: "none" | "pending" | "saved";
  /** True while the database writes Ada's row, so her drawer is open. */
  writing: boolean;
  crashed: boolean;
};

type State = LookupState | TransferState;

/** Rows read by each method's last completed run, or null before its first. */
type Results = Record<Method, number | null>;

/** The users table, one row per drawer, in row order. */
const USERS = ["Ava", "Ben", "Chen", "Devi", "Leo", "Maya"];
const TARGET = "Maya";
const TARGET_ROW = USERS.indexOf(TARGET) + 1;

const ADA = 100;
const BEN = 50;
const AMOUNT = 30;

const rows = (n: number) => `${n} ${n === 1 ? "row" : "rows"}`;

/** Ada's saved balance: the debit counts only once the database saves it. */
const savedBalance = (debit: TransferState["debit"]) =>
  debit === "saved" ? ADA - AMOUNT : ADA;

/** Ada's balance in words, with a pending debit kept apart from the saved one. */
const adaBalance = (debit: TransferState["debit"], joiner: string) =>
  debit === "pending"
    ? `$${ADA} saved${joiner}$${ADA - AMOUNT} pending`
    : `$${savedBalance(debit)} saved`;

/* Steps */

function lookupSteps(method: Method): Step<State>[] {
  const ready: LookupState = {
    kind: "lookup",
    method,
    openRow: null,
    readRows: [],
    indexCard: "rest",
  };

  if (method === "scan") {
    return [
      {
        caption:
          "Each drawer holds one row of the users table. Press Play to see the database search for Maya one row at a time.",
        state: ready,
      },
      ...USERS.map((name, i): Step<State> => {
        const row = i + 1;
        const found = name === TARGET;
        return {
          caption: found
            ? `The database reads row ${row} and finds Maya. To find one user, it reads all ${USERS.length} rows.`
            : `The database reads row ${row}. ${name} is not Maya, so it reads the next row.`,
          state: {
            ...ready,
            openRow: row,
            readRows: USERS.slice(0, row).map((_, r) => r + 1),
          },
          duration: 600,
          tone: found ? "success" : "active",
        };
      }),
    ];
  }

  return [
    {
      caption:
        "The name index lists each name with its row number. Press Play to see the database use it to find Maya.",
      state: ready,
    },
    {
      caption: `The database reads the name index first. Maya's card says row ${TARGET_ROW}.`,
      state: { ...ready, indexCard: "reading" },
      duration: 500,
      tone: "active",
    },
    {
      caption: `The database opens drawer ${TARGET_ROW} and reads one row. It finds Maya and does not read the other ${USERS.length - 1} rows.`,
      state: {
        ...ready,
        indexCard: "read",
        openRow: TARGET_ROW,
        readRows: [TARGET_ROW],
      },
      duration: 600,
      tone: "success",
    },
  ];
}

function transferSteps(mode: Mode): Step<State>[] {
  const ready: TransferState = {
    kind: "transfer",
    mode,
    debit: "none",
    writing: false,
    crashed: false,
  };

  if (mode === "without") {
    return [
      {
        caption:
          "Ada sends Ben $30, and the database saves each change separately. Press Play to see a crash between the two changes.",
        state: ready,
      },
      {
        caption: `The database subtracts $${AMOUNT} from Ada and saves her new balance, $${ADA - AMOUNT}, immediately.`,
        state: { ...ready, debit: "saved", writing: true },
        duration: 600,
        tone: "active",
      },
      {
        caption: `The database crashes before it adds $${AMOUNT} to Ben. Ada has $${ADA - AMOUNT}, Ben has $${BEN}, and $${AMOUNT} is gone.`,
        state: { ...ready, debit: "saved", crashed: true },
        duration: 600,
        tone: "failure",
      },
    ];
  }

  return [
    {
      caption:
        "Ada sends Ben $30, and both changes are in one transaction. Press Play to see a crash between the two changes.",
      state: ready,
    },
    {
      caption: `The transaction subtracts $${AMOUNT} from Ada. The change stays pending until the transaction commits, so her saved balance is still $${ADA}.`,
      state: { ...ready, debit: "pending", writing: true },
      duration: 600,
      tone: "active",
    },
    {
      caption: `The database crashes before the commit. On restart it discards the pending change, so Ada has $${ADA}, Ben has $${BEN}, and no money is lost.`,
      state: { ...ready, crashed: true },
      duration: 600,
      tone: "success",
    },
  ];
}

/* Focal labels */

function lookupFocus(state: LookupState, results: Results): Focus {
  const read = state.readRows.length;
  const found = state.openRow === TARGET_ROW;
  const live = rows(read) + " read";
  const last = (method: Method) => {
    const result = results[method];
    return result === null ? "Not run yet" : `Last run: ${rows(result)}`;
  };
  const counts: [string, string][] = [
    ["Scan rows", state.method === "scan" ? live : last("scan")],
    ["Use index", state.method === "index" ? live : last("index")],
  ];

  if (state.method === "scan") {
    const name = state.openRow === null ? null : USERS[state.openRow - 1];
    return {
      heading:
        state.openRow === null
          ? "Find Maya without an index"
          : found
            ? `Row ${state.openRow}: Maya found`
            : `Row ${state.openRow}: ${name} is not Maya`,
      parallel: true,
      cells: [
        [
          "Current row",
          state.openRow === null ? "None yet" : `${state.openRow} · ${name}`,
        ],
        ...counts,
      ],
    };
  }

  return {
    heading:
      state.indexCard === "rest"
        ? "Find Maya with the name index"
        : found
          ? `Row ${TARGET_ROW}: Maya found`
          : `The index points to row ${TARGET_ROW}`,
    parallel: true,
    cells: [
      [
        "Name index",
        state.indexCard === "rest"
          ? "Not read yet"
          : `Maya → row ${TARGET_ROW}`,
      ],
      ...counts,
    ],
  };
}

function transferFocus(state: TransferState): Focus {
  const lost = state.crashed && state.debit === "saved";
  const ada = adaBalance(state.debit, ", ");
  const total = savedBalance(state.debit) + BEN;

  let heading: string;
  if (state.crashed) {
    heading = lost
      ? `Crash before Ben's credit: $${AMOUNT} is lost`
      : "Crash before the commit: no money is lost";
  } else if (state.debit === "saved") {
    heading = "The database saves Ada's debit immediately";
  } else if (state.debit === "pending") {
    heading = "Ada's debit waits for the commit";
  } else {
    heading =
      state.mode === "with"
        ? `Send $${AMOUNT} from Ada to Ben in one transaction`
        : `Send $${AMOUNT} from Ada to Ben`;
  }

  return {
    heading,
    parallel: true,
    cells: [
      ["Ada", ada],
      ["Ben", `$${BEN} saved`],
      ["Saved total", lost ? `$${total}, $${AMOUNT} lost` : `$${total}`],
    ],
  };
}

/* The stage */

type TextTone = "hi" | "mid" | "lo" | Tone;

/** Text on a face of the drawing, in the kit's tones or a Simulation tone. */
function FaceLabel({
  at,
  size,
  tone = "hi",
  anchor = "middle",
  children,
}: {
  at: string;
  size: number;
  tone?: TextTone;
  anchor?: "start" | "middle" | "end";
  children: React.ReactNode;
}) {
  return (
    <text
      className="iso-face-text iso-sim-text"
      data-tone={tone === "neutral" ? "hi" : tone}
      transform={at}
      fontSize={size}
      textAnchor={anchor}
    >
      {children}
    </text>
  );
}

type Cabinet = typeof lookup.table;
type Drawer = Cabinet["drawers"][number];

/** A drawer slides out while the database reads its row and slides back faster once it is done. */
function slide(sim: SimulationApi, open: boolean): Transition {
  const duration =
    typeof sim.move.duration === "number" ? sim.move.duration : 0;
  return open ? sim.move : { ...sim.move, duration: duration * 0.6 };
}

function CabinetBody({
  cabinet,
  title,
  titleSize,
}: {
  cabinet: Cabinet;
  title: string;
  titleSize: number;
}) {
  return (
    <>
      {cabinet.feet.map((foot, i) => (
        <Solid key={i} paths={foot} />
      ))}
      <Solid paths={cabinet.plinth} />
      <Solid paths={cabinet.body} />
      <Solid paths={cabinet.lid} />
      <Line d={cabinet.rim} />
      <FaceLabel at={cabinet.title(titleSize)} size={titleSize} anchor="start">
        {title}
      </FaceLabel>
    </>
  );
}

/** One drawer: one row of the table, with its record inside and its label on the front. */
function DrawerView({
  drawer,
  clipId,
  open,
  tone,
  dim,
  travel,
  transition,
  children,
}: {
  drawer: Drawer;
  clipId: string;
  open: boolean;
  tone: Tone;
  dim: boolean;
  travel: readonly [number, number];
  transition: Transition;
  children: React.ReactNode;
}) {
  return (
    <g className={dim ? "iso-sim-dim" : "iso-sim-live"}>
      <clipPath id={clipId}>
        <path d={drawer.aperture} />
      </clipPath>
      <g clipPath={`url(#${clipId})`}>
        <motion.g
          initial={false}
          animate={{ x: open ? travel[0] : 0, y: open ? travel[1] : 0 }}
          transition={transition}
        >
          <Solid paths={drawer.tray} />
          <g className="iso-sim-lamp" data-tone={tone}>
            <Solid paths={drawer.record} flat={tone !== "neutral"} />
            <Solid paths={drawer.tab} flat={tone !== "neutral"} />
          </g>
          <Solid paths={drawer.front} />
          <Dots points={drawer.rivets} size={1} />
          <Solid paths={drawer.frame} tone="mid" />
          <Solid paths={drawer.insert} tone="lo" />
          {children}
          {drawer.mounts.map((mount, j) => (
            <Solid key={j} paths={mount} />
          ))}
          <Solid paths={drawer.handle} />
        </motion.g>
      </g>
    </g>
  );
}

function LookupStage({
  state,
  sim,
  clipId,
}: {
  state: LookupState;
  sim: SimulationApi;
  clipId: string;
}) {
  const { table, index, text } = lookup;
  const found = state.openRow === TARGET_ROW;
  const lifted = state.indexCard !== "rest";
  const cardTone: Tone =
    state.indexCard === "reading"
      ? "active"
      : state.indexCard === "read"
        ? "success"
        : "neutral";

  return (
    <>
      {state.method === "index" ? (
        <g>
          <Solid paths={index.plinth} />
          <Solid paths={index.back} />
          <Solid paths={index.left} />
          <Solid paths={index.floor} />
          <motion.g
            initial={false}
            animate={{ y: lifted ? index.lift[1] : 0 }}
            transition={sim.move}
          >
            <g
              className={cardTone === "neutral" ? undefined : "iso-sim-puck"}
              data-tone={cardTone}
            >
              <Solid paths={index.maya} />
            </g>
            <FaceLabel at={index.mayaText} size={text.label} tone={cardTone}>
              {`Maya → ${TARGET_ROW}`}
            </FaceLabel>
          </motion.g>
          {index.cards.map((card, i) => (
            <Solid key={i} paths={card} />
          ))}
          <Solid paths={index.right} />
          <Solid paths={index.front} />
          <Dots points={index.screws} size={1} />
          <Solid paths={index.frame} tone="mid" />
          <Solid paths={index.insert} tone="lo" />
          <FaceLabel at={index.label} size={text.label}>
            NAME INDEX
          </FaceLabel>
        </g>
      ) : (
        <g>
          <Line d={index.ghost} tone="lo" dashed />
          <FaceLabel at={index.ghostLabel} size={text.label} tone="lo">
            NO INDEX
          </FaceLabel>
        </g>
      )}

      <CabinetBody cabinet={table} title="USERS TABLE" titleSize={text.title} />
      {table.drawers.map((drawer) => {
        const row = drawer.index + 1;
        const open = state.openRow === row;
        const tone: Tone = open ? (found ? "success" : "active") : "neutral";
        return (
          <DrawerView
            key={row}
            drawer={drawer}
            clipId={`${clipId}-${row}`}
            open={open}
            tone={tone}
            dim={!open && state.readRows.includes(row)}
            travel={table.travel}
            transition={slide(sim, open)}
          >
            <FaceLabel at={drawer.lines[0]} size={text.label} tone={tone}>
              {`${row} ${USERS[drawer.index]}`}
            </FaceLabel>
          </DrawerView>
        );
      })}
    </>
  );
}

function TransferStage({
  state,
  sim,
  clipId,
}: {
  state: TransferState;
  sim: SimulationApi;
  clipId: string;
}) {
  const { table, text } = transfer;
  const lost = state.crashed && state.debit === "saved";
  const savedTone: TextTone = state.crashed
    ? lost
      ? "failure"
      : "success"
    : "hi";
  const accounts = [
    {
      name: "Ada",
      saved: savedBalance(state.debit),
      savedTone:
        !state.crashed && state.debit === "saved" ? "active" : savedTone,
      pending: ADA - AMOUNT,
      open: state.writing,
    },
    { name: "Ben", saved: BEN, savedTone, pending: null, open: false },
  ] satisfies {
    name: string;
    saved: number;
    savedTone: TextTone;
    pending: number | null;
    open: boolean;
  }[];
  const lampTone: Tone = state.crashed
    ? "failure"
    : state.writing
      ? "active"
      : "neutral";

  return (
    <>
      <CabinetBody
        cabinet={table}
        title="ACCOUNTS TABLE"
        titleSize={text.title}
      />
      <g className="iso-sim-lamp" data-tone={lampTone}>
        <Solid paths={table.lamp} flat={lampTone !== "neutral"} />
      </g>
      <FaceLabel
        at={table.status}
        size={text.label}
        tone={state.crashed ? "failure" : "mid"}
        anchor="start"
      >
        {state.crashed ? "CRASHED" : "RUNNING"}
      </FaceLabel>
      {table.drawers.map((drawer) => {
        const account = accounts[drawer.index];
        return (
          <DrawerView
            key={account.name}
            drawer={drawer}
            clipId={`${clipId}-${account.name}`}
            open={account.open}
            tone={account.open ? "active" : "neutral"}
            dim={false}
            travel={table.travel}
            transition={slide(sim, account.open)}
          >
            <FaceLabel at={drawer.lines[0]} size={text.title}>
              {account.name}
            </FaceLabel>
            <FaceLabel
              at={drawer.lines[1]}
              size={text.label}
              tone={account.savedTone}
            >
              {`$${account.saved} saved`}
            </FaceLabel>
            {account.pending !== null && (
              <motion.g
                initial={false}
                animate={{ opacity: state.debit === "pending" ? 1 : 0 }}
                transition={sim.fade}
              >
                <FaceLabel at={drawer.lines[2]} size={text.label} tone="active">
                  {`$${account.pending} pending`}
                </FaceLabel>
              </motion.g>
            )}
          </DrawerView>
        );
      })}
    </>
  );
}

function stageLabel(state: State) {
  if (state.kind === "lookup") {
    const read = rows(state.readRows.length);
    const found =
      state.openRow === TARGET_ROW ? ` Maya found in row ${TARGET_ROW}.` : "";
    const index =
      state.method === "index"
        ? "A name index card box stands beside it."
        : "There is no index.";
    return `Users table drawn as a cabinet of six drawers, one row each. ${index} ${read} read.${found}`;
  }
  const ada = adaBalance(state.debit, " and ");
  const crashed = state.crashed ? " The database has crashed." : "";
  return `Accounts table with two drawers. Ada has ${ada}. Ben has $${BEN} saved.${crashed}`;
}

export default function Simulation() {
  const [method, setMethod] = useState<Method>("scan");
  const [mode, setMode] = useState<Mode>("without");
  const [crash, setCrash] = useState(false);
  const steps = useMemo(
    () => (crash ? transferSteps(mode) : lookupSteps(method)),
    [crash, method, mode],
  );
  const sim = useSimulation(steps);
  const state = sim.state;
  const clipId = useId();

  // Remember how many rows each method read when it last reached its end, so
  // the focal label can compare the two. `loaded` trails a new scenario by one
  // render, the render where useSimulation still holds the old step index.
  const [results, setResults] = useState<Results>({ scan: null, index: null });
  const [loaded, setLoaded] = useState(steps);
  if (loaded !== steps) {
    setLoaded(steps);
  } else if (
    sim.atEnd &&
    state.kind === "lookup" &&
    results[state.method] !== state.readRows.length
  ) {
    setResults({ ...results, [state.method]: state.readRows.length });
  }

  const focus = (i: number): Focus => {
    const s = steps[i].state;
    return s.kind === "lookup" ? lookupFocus(s, results) : transferFocus(s);
  };

  return (
    <SimulationFrame
      sim={sim}
      title="Find a user, then protect a transfer"
      focus={focus}
      options={
        crash ? (
          <OptionGroup
            label="Transfer"
            value={mode}
            options={[
              { value: "without", label: "Without transaction" },
              { value: "with", label: "With transaction" },
            ]}
            onChange={setMode}
          />
        ) : (
          <OptionGroup
            label="Lookup"
            value={method}
            options={[
              { value: "scan", label: "Scan rows" },
              { value: "index", label: "Use index" },
            ]}
            onChange={setMethod}
          />
        )
      }
      breakIt={
        <BreakItButton active={crash} onClick={() => setCrash(!crash)}>
          Crash during transfer
        </BreakItButton>
      }
    >
      <IsoSimulationStage
        width={width}
        height={height}
        label={stageLabel(state)}
      >
        {state.kind === "lookup" ? (
          <LookupStage state={state} sim={sim} clipId={clipId} />
        ) : (
          <TransferStage state={state} sim={sim} clipId={clipId} />
        )}
      </IsoSimulationStage>
    </SimulationFrame>
  );
}
