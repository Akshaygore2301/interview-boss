import { motion } from "motion/react";
import { useId, useMemo, useState } from "react";
import { BreakItButton, OptionGroup } from "@/components/simulation/controls";
import { SimulationFrame } from "@/components/simulation/SimulationFrame";
import {
  Dots,
  FaceText,
  Line,
  Solid,
} from "@/components/analogy/iso/react/draw";
import {
  IsoSimulationStage,
  useStageCamera,
} from "@/components/simulation/IsoSimulationStage";
import { accounts, catalog, height, width } from "./geometry";
import {
  useSimulation,
  type Step,
  type Tone,
} from "@/components/simulation/useSimulation";

type Lookup = "scan" | "index";
type Transfer = "without" | "with";
type State = {
  row: number;
  checked: number;
  result: string;
  ada: number;
  ben: number;
  transferStatus: string;
  tone: Tone;
};

const users = ["Ava", "Ben", "Chen", "Devi", "Leo", "Maya"];
const initial: State = {
  row: 0,
  checked: 0,
  result: "Waiting",
  ada: 100,
  ben: 50,
  transferStatus: "Ready",
  tone: "neutral",
};

function lookupSteps(mode: Lookup): Step<State>[] {
  const ready: Step<State> = {
    caption: "Each drawer holds one row. Press Play to find Maya.",
    state: initial,
  };
  if (mode === "scan") {
    return [
      ready,
      ...users.map((user, i): Step<State> => ({
        caption:
          i === users.length - 1
            ? "The scan finds Maya after checking all six rows."
            : `The scan checks row ${i + 1}. ${user} is not Maya, so it checks the next row.`,
        state: {
          ...initial,
          row: i + 1,
          checked: i + 1,
          result: i === users.length - 1 ? "Maya found" : "Searching",
          tone: i === users.length - 1 ? "success" : "active",
        },
        tone: i === users.length - 1 ? "success" : "active",
        duration: 600,
      })),
    ];
  }
  return [
    ready,
    {
      caption:
        "The index points to drawer 6. The database can skip the first five rows.",
      state: {
        ...initial,
        result: "Index finds row 6",
        tone: "active",
      },
      tone: "active",
    },
    {
      caption: "The database reads only one table row. It finds Maya in row 6.",
      state: {
        ...initial,
        row: 6,
        checked: 1,
        result: "Maya found",
        tone: "success",
      },
      tone: "success",
    },
  ];
}

function transferSteps(mode: Transfer): Step<State>[] {
  const staged = mode === "with";
  return [
    {
      caption:
        "Press Play to send $30 from Ada to Ben. The database will crash after the first change.",
      state: initial,
    },
    {
      caption: staged
        ? "The transaction subtracts $30 from Ada’s balance. The database has not saved the change yet."
        : "The database saves a $30 debit from Ada before it credits Ben.",
      state: {
        ...initial,
        ada: staged ? 100 : 70,
        transferStatus: staged ? "Debit prepared" : "Debit saved",
        tone: "active",
      },
      tone: "active",
    },
    {
      caption: staged
        ? "The database crashes before commit. Recovery discards the incomplete transaction, so both saved balances stay the same."
        : "The database crashes before it credits Ben. Ada loses $30 and Ben receives nothing.",
      state: {
        ...initial,
        ada: staged ? 100 : 70,
        transferStatus: staged ? "Rolled back" : "Incomplete transfer",
        tone: "failure",
      },
      tone: "failure",
    },
  ];
}

export default function Simulation() {
  const [lookup, setLookup] = useState<Lookup>("scan");
  const [transfer, setTransfer] = useState<Transfer>("without");
  const [crash, setCrash] = useState(false);
  const steps = useMemo(
    () => (crash ? transferSteps(transfer) : lookupSteps(lookup)),
    [crash, lookup, transfer],
  );
  const sim = useSimulation(steps);
  const state = sim.state;

  const id = useId();
  const { svgRef, inspect } = useStageCamera(width, height, sim.reduceMotion);
  const cabinet = crash ? accounts : catalog;
  const open = crash ? (sim.index === 1 ? 1 : 0) : state.row;
  const indexed = lookup === "index";
  const count = state.checked === 1 ? "1 row" : `${state.checked} rows`;

  return (
    <SimulationFrame
      sim={sim}
      title="Find a user and protect a transfer"
      inspect={inspect}
      focus={
        crash
          ? {
              heading: state.transferStatus,
              parallel: true,
              cells: [
                ["Ada", `$${state.ada}`],
                ["Ben", `$${state.ben}`],
                ["Saved total", `$${state.ada + state.ben}`],
              ],
            }
          : {
              heading: state.result,
              cells: [
                ["Find", "Maya"],
                [
                  indexed ? "Name index" : "Current row",
                  state.row
                    ? `${state.row} · ${users[state.row - 1]}`
                    : indexed && sim.index
                      ? "Row 6"
                      : "Waiting",
                ],
                ["Checked", count],
              ],
            }
      }
      options={
        crash ? (
          <OptionGroup
            label="Transfer"
            value={transfer}
            options={[
              { value: "without", label: "Without transaction" },
              { value: "with", label: "With transaction" },
            ]}
            onChange={setTransfer}
          />
        ) : (
          <OptionGroup
            label="Lookup"
            value={lookup}
            options={[
              { value: "scan", label: "Scan rows" },
              { value: "index", label: "Use index" },
            ]}
            onChange={setLookup}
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
        svgRef={svgRef}
        label={
          crash
            ? `Account drawers. Ada has $${state.ada} and Ben has $${state.ben}.`
            : `Six drawers, one per row. ${state.result}. ${count} checked.`
        }
      >
        {cabinet.feet.map((foot, i) => (
          <Solid key={i} paths={foot} />
        ))}
        <Solid paths={cabinet.plinth} />
        <Solid paths={cabinet.body} />
        <Solid paths={cabinet.lid} />
        <Line d={cabinet.rim} />
        <Solid paths={cabinet.plate} tone="mid" />
        <Dots points={cabinet.screws} size={1} />
        <FaceText
          transform={cabinet.engraving}
          anchor="middle"
          size={12}
          tone="hi"
        >
          {crash
            ? transfer === "with"
              ? "TRANSACTION"
              : "SEPARATE"
            : indexed
              ? sim.index
                ? "MAYA → 06"
                : "NAME INDEX"
              : "USERS"}
        </FaceText>
        {cabinet.drawers.map((drawer) => {
          const i = drawer.index;
          const pulled = open === i + 1;
          const tone =
            pulled || (crash && i === 0 && state.ada === 70)
              ? state.tone
              : "neutral";
          const clip = `${id}-tray-${i}`;
          return (
            <g key={i}>
              <clipPath id={clip}>
                <path d={drawer.aperture} />
              </clipPath>
              <g clipPath={`url(#${clip})`}>
                <motion.g
                  initial={false}
                  animate={{
                    x: pulled ? cabinet.travel[0] : 0,
                    y: pulled ? cabinet.travel[1] : 0,
                  }}
                  transition={sim.move}
                >
                  <Solid paths={drawer.tray} />
                  {drawer.cards.map((card, j) => (
                    <Solid key={j} paths={card} tone="mid" />
                  ))}
                  <Solid paths={drawer.front} />
                  <Dots points={drawer.rivets} size={1} />
                  <Solid paths={drawer.frame} tone="mid" />
                  <Solid paths={drawer.insert} tone="lo" />
                  <FaceText
                    transform={drawer.label}
                    size={10}
                    anchor="middle"
                    tone="hi"
                  >
                    {crash
                      ? i === 0
                        ? `Ada $${state.ada}`
                        : `Ben $${state.ben}`
                      : `${i + 1} ${users[i]}`}
                  </FaceText>
                  {drawer.mounts.map((mount, j) => (
                    <Solid key={j} paths={mount} />
                  ))}
                  <g className="iso-sim-lamp" data-tone={tone}>
                    <Solid paths={drawer.handle} flat={tone !== "neutral"} />
                  </g>
                </motion.g>
              </g>
            </g>
          );
        })}
      </IsoSimulationStage>
    </SimulationFrame>
  );
}
