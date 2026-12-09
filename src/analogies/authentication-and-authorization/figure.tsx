import * as React from "react";
import {
  Dots,
  FaceText,
  Line,
  Plate,
  Solid,
} from "@/components/analogy/iso/react/draw";
import {
  BASE_ART,
  BENCH_DETAILS,
  CONDUIT_ART,
  LEDGER_ART,
  LEFT_LOCK_ART,
  RIGHT_LOCK_ART,
  SEAL_TRAY_ART,
} from "./geometry";
import { LEDGER_ROWS, readoutOf } from "./model";
import { HotelLocksLive } from "./live";

const BASE = (
  <g key="base">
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
    <Line d={BENCH_DETAILS.leftMat} tone="faint" />
    <Line d={BENCH_DETAILS.rightMat} tone="faint" />
    <FaceText transform={BENCH_DETAILS.leftBayText} size={5.5} tone="lo">
      WIRED · SESSION
    </FaceText>
    <FaceText transform={BENCH_DETAILS.rightBayText} size={5.5} tone="lo">
      OFFLINE · SEALED JWT
    </FaceText>
    <Solid paths={BENCH_DETAILS.divider} tone="lo" crease="faint" />
    <Dots points={BENCH_DETAILS.dividerScrews} size={0.45} tone="mid" />
    <Line d={BASE_ART.screwRings} tone="lo" />
    <Dots points={BASE_ART.screws} size={0.5} tone="mid" />
    <Solid paths={BASE_ART.label} tone="lo" crease="none" />
    <Line d={BASE_ART.labelLine} tone="faint" />
    <Line d={BASE_ART.labelRule} tone="lo" free />
    <Dots points={BASE_ART.labelScrews} size={0.45} tone="mid" />
  </g>
);

const LEDGER_BACK = (
  <g key="ledger-back">
    {LEDGER_ART.brackets.map((paths, i) => (
      <Solid key={`bracket-${i}`} paths={paths} tone="lo" crease="faint" />
    ))}
    <Solid paths={LEDGER_ART.body} tone="mid" crease="faint" />
    <Line d={LEDGER_ART.seam} tone="faint" />
    <Solid paths={LEDGER_ART.cap} tone="mid" crease="faint" />
    <Line d={LEDGER_ART.capGroove} tone="faint" />
    <FaceText transform={LEDGER_ART.titleText} size={6} tone="hi">
      DESK LEDGER
    </FaceText>
    <Line d={LEDGER_ART.rows} tone="faint" />
    {LEDGER_ROWS.map((row, idx) => (
      <FaceText
        key={row.id}
        transform={LEDGER_ART.rowText[idx]!}
        size={5.6}
        tone="hi"
      >
        {`${row.id}  ${row.guest}  ${row.access}`}
      </FaceText>
    ))}
    <Solid paths={LEDGER_ART.terminal} tone="lo" crease="faint" />
    <Dots points={LEDGER_ART.screws} size={0.5} tone="mid" />
  </g>
);

const SEAL_TRAY = (
  <g key="seal-tray">
    <Line d={SEAL_TRAY_ART.blankRings} tone="faint" />
    {SEAL_TRAY_ART.blankCaps.map((paths, i) => (
      <Solid key={`blank-${i}`} paths={paths} tone="lo" crease="faint" />
    ))}
    <Solid paths={SEAL_TRAY_ART.tray} tone="mid" crease="faint" />
    <Line d={SEAL_TRAY_ART.trayGroove} tone="faint" />
    <Solid paths={SEAL_TRAY_ART.sealBase} tone="hi" crease="faint" />
    <Solid paths={SEAL_TRAY_ART.sealStem} tone="mid" crease="faint" />
    <Solid paths={SEAL_TRAY_ART.sealKnob} tone="hi" crease="faint" />
    <Solid paths={SEAL_TRAY_ART.keyPlate} tone="lo" crease="faint" />
    <FaceText transform={SEAL_TRAY_ART.keyPlateText} size={5.2} tone="hi">
      HOTEL SEAL
    </FaceText>
  </g>
);

const CONDUIT_STATIC = (
  <g key="conduit-static">
    <Solid paths={CONDUIT_ART.rail} tone="lo" crease="faint" />
    {CONDUIT_ART.clamps.map((paths, i) => (
      <Solid key={`clamp-${i}`} paths={paths} tone="mid" crease="faint" />
    ))}
    <Dots points={CONDUIT_ART.wireDots} size={1.1} tone="mid" />
  </g>
);

const LEFT_LOCK_BACK = (
  <g key="left-lock-back">
    <Solid paths={LEFT_LOCK_ART.backTerminal} tone="lo" crease="faint" />
    <Solid paths={LEFT_LOCK_ART.bed} tone="mid" crease="faint" />
    <Line d={LEFT_LOCK_ART.bedGroove} tone="faint" />
    <Solid paths={LEFT_LOCK_ART.backWall} tone="mid" crease="faint" />
    <Dots points={LEFT_LOCK_ART.backWallScrews} size={0.5} tone="mid" />
    <Solid paths={LEFT_LOCK_ART.readerBody} tone="mid" crease="faint" />
    <Line d={LEFT_LOCK_ART.readerSlot} tone="hi" />
    <Solid paths={LEFT_LOCK_ART.solenoidMount} tone="lo" crease="faint" />
    <Line d={LEFT_LOCK_ART.solenoidBack} tone="lo" />
    <Solid paths={LEFT_LOCK_ART.solenoidCore} tone="mid" crease="faint" />
    <Line d={LEFT_LOCK_ART.solenoidFront} tone="hi" />
    <Solid paths={LEFT_LOCK_ART.jambBack} tone="mid" crease="faint" />
  </g>
);

const LEFT_BOLT = (
  <g key="left-bolt">
    <Solid paths={LEFT_LOCK_ART.bolt} tone="hi" crease="faint" />
    <Line d={LEFT_LOCK_ART.boltGroove} tone="lo" />
  </g>
);

const LEFT_LOCK_FRONT = (
  <g key="left-lock-front">
    <Solid paths={LEFT_LOCK_ART.jambFront} tone="mid" crease="faint" />
    <Solid paths={LEFT_LOCK_ART.jambLintel} tone="mid" crease="faint" />
    <FaceText
      transform={LEFT_LOCK_ART.jambText}
      size={5.5}
      tone="hi"
      anchor="middle"
    >
      RM 12
    </FaceText>
  </g>
);

const LEFT_CARD = (
  <g key="left-card">
    <Solid paths={LEFT_LOCK_ART.card} tone="hi" crease="faint" />
    <Line d={LEFT_LOCK_ART.cardStripe} tone="lo" />
    <Line d={LEFT_LOCK_ART.cardRules} tone="lo" free />
  </g>
);

const LEFT_READER_CAP = (
  <g key="left-reader-cap">
    <Solid paths={LEFT_LOCK_ART.readerCap} tone="mid" crease="faint" />
    <FaceText transform={LEFT_LOCK_ART.readerText} size={5.2} tone="hi">
      SESSION
    </FaceText>
  </g>
);

const RIGHT_LOCK_BACK = (
  <g key="right-lock-back">
    <Solid paths={RIGHT_LOCK_ART.bed} tone="mid" crease="faint" />
    <Line d={RIGHT_LOCK_ART.bedGroove} tone="faint" />
    <Solid paths={RIGHT_LOCK_ART.backWall} tone="mid" crease="faint" />
    <Dots points={RIGHT_LOCK_ART.backWallScrews} size={0.5} tone="mid" />
    <Solid paths={RIGHT_LOCK_ART.readerBody} tone="mid" crease="faint" />
    <Line d={RIGHT_LOCK_ART.readerSlot} tone="hi" />
  </g>
);

const RIGHT_PRISM_STATIC = (
  <g key="right-prism-static">
    <Solid paths={RIGHT_LOCK_ART.prismBase} tone="lo" crease="faint" />
  </g>
);

const RIGHT_TUMBLER_STATIC = (
  <g key="right-tumbler-static">
    <Solid paths={RIGHT_LOCK_ART.tumblerBase} tone="lo" crease="faint" />
    <Solid paths={RIGHT_LOCK_ART.tumblerDrum} tone="mid" crease="faint" />
    <Line d={RIGHT_LOCK_ART.tumblerKnurl} tone="faint" />
    <Solid paths={RIGHT_LOCK_ART.tumblerPin} tone="hi" crease="faint" />
    <Solid paths={RIGHT_LOCK_ART.jambBack} tone="mid" crease="faint" />
  </g>
);

const RIGHT_BOLT = (
  <g key="right-bolt">
    <Solid paths={RIGHT_LOCK_ART.bolt} tone="hi" crease="faint" />
    <Line d={RIGHT_LOCK_ART.boltGroove} tone="lo" />
  </g>
);

const RIGHT_LOCK_FRONT = (
  <g key="right-lock-front">
    <Solid paths={RIGHT_LOCK_ART.jambFront} tone="mid" crease="faint" />
    <Solid paths={RIGHT_LOCK_ART.jambLintel} tone="mid" crease="faint" />
    <FaceText
      transform={RIGHT_LOCK_ART.jambTextRoom}
      size={4.8}
      tone="hi"
      anchor="middle"
    >
      RM 12
    </FaceText>
    <FaceText
      transform={RIGHT_LOCK_ART.jambTextStaff}
      size={4.8}
      tone="hi"
      anchor="middle"
    >
      STAFF
    </FaceText>
  </g>
);

const RIGHT_CARD_BASE = (
  <g key="right-card-base">
    <Solid paths={RIGHT_LOCK_ART.card} tone="hi" crease="faint" />
    <Solid paths={RIGHT_LOCK_ART.cardSeal} tone="hi" crease="faint" />
    <Line d={RIGHT_LOCK_ART.cardRules} tone="lo" free />
  </g>
);

const RIGHT_CARD_TAMPER = (
  <g key="right-card-tamper">
    <Solid paths={RIGHT_LOCK_ART.cardTamper} tone="lo" crease="faint" lit />
  </g>
);

const RIGHT_READER_CAP = (
  <g key="right-reader-cap">
    <Solid paths={RIGHT_LOCK_ART.readerCap} tone="mid" crease="faint" />
    <FaceText transform={RIGHT_LOCK_ART.readerText} size={5.2} tone="hi">
      SEALED
    </FaceText>
  </g>
);

/** Lesson 6 analogy: two hotel locks — wired session ledger vs. offline sealed key card (JWT). */
export function Figure() {
  return (
    <Plate
      fig="Fig 6"
      title="Two hotel locks: session ledger vs. sealed key card"
      hint="Click or press Enter for the next tap"
      readout={readoutOf(0, 0)}
      keys={[
        { mark: "raised", label: "Key card, deadbolt, and lock parts" },
        { mark: "lit", label: "Active check, lamp, or tripped block" },
      ]}
      caption="The left lock checks the front-desk ledger over a wire on every tap, so crossing out a row blocks the card at once. The right lock has no wire: its prism checks the hotel seal locally (401 if tampered), and its role tumbler checks the door permission (403 if a Room 12 card tries the Staff door)."
    >
      <HotelLocksLive
        base={BASE}
        ledgerBack={LEDGER_BACK}
        sealTray={SEAL_TRAY}
        conduitStatic={CONDUIT_STATIC}
        leftLockBack={LEFT_LOCK_BACK}
        leftBolt={LEFT_BOLT}
        leftLockFront={LEFT_LOCK_FRONT}
        leftCard={LEFT_CARD}
        leftReaderCap={LEFT_READER_CAP}
        rightLockBack={RIGHT_LOCK_BACK}
        rightPrismStatic={RIGHT_PRISM_STATIC}
        rightTumblerStatic={RIGHT_TUMBLER_STATIC}
        rightBolt={RIGHT_BOLT}
        rightLockFront={RIGHT_LOCK_FRONT}
        rightCardBase={RIGHT_CARD_BASE}
        rightCardTamper={RIGHT_CARD_TAMPER}
        rightReaderCap={RIGHT_READER_CAP}
      />
    </Plate>
  );
}
