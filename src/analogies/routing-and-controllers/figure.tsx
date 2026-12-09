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
  BIN_404_ART,
  CAPSULE_ART,
  DIRECTORY_ART,
  LANE_ART,
  LEDGER_ART,
  RECEPTION_ART,
  SHUTTLE_ART,
} from "./geometry";
import { ROUTES, readoutOf } from "./model";
import { HotelDeskLive } from "./live";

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
    <Line d={BASE_ART.screwRings} tone="lo" />
    <Dots points={BASE_ART.screws} size={0.5} tone="mid" />
    <Solid paths={BASE_ART.label} tone="lo" crease="none" />
    <Line d={BASE_ART.labelLine} tone="faint" />
    <Line d={BASE_ART.labelRule} tone="lo" free />
    <Dots points={BASE_ART.labelScrews} size={0.45} tone="mid" />
  </g>
);

const DIRECTORY_BOARD = (
  <g key="directory-board">
    {DIRECTORY_ART.brackets.map((paths, i) => (
      <Solid key={`bracket-${i}`} paths={paths} tone="lo" crease="faint" />
    ))}
    <Solid paths={DIRECTORY_ART.panel} tone="mid" crease="faint" />
    <Solid paths={DIRECTORY_ART.cap} tone="mid" crease="faint" />
    <Solid paths={DIRECTORY_ART.scannerRail} tone="lo" crease="faint" />
    {DIRECTORY_ART.railStops.map((paths, i) => (
      <Solid key={`rail-stop-${i}`} paths={paths} tone="mid" crease="faint" />
    ))}
    <Line d={DIRECTORY_ART.rows} tone="faint" />
    <Line d={DIRECTORY_ART.fallbackDivider} tone="lo" />
    {ROUTES.map((route, row) => (
      <FaceText
        key={route.id}
        transform={DIRECTORY_ART.rowText[row]}
        size={5.5}
        tone="hi"
      >
        {`${route.method} ${route.path} → ${route.dept}`}
      </FaceText>
    ))}
    <FaceText
      transform={DIRECTORY_ART.rowText[ROUTES.length]}
      size={5.5}
      tone="mid"
    >
      {"No match → 404"}
    </FaceText>
    <Dots points={DIRECTORY_ART.screws} size={0.5} tone="mid" />
  </g>
);

const SCANNER = (
  <g key="scanner">
    <Solid paths={DIRECTORY_ART.scannerCarriage} tone="hi" crease="faint" />
    <Solid paths={DIRECTORY_ART.scannerPointer} tone="hi" crease="faint" />
    <Dots points={DIRECTORY_ART.scannerScrew} size={0.45} tone="mid" />
  </g>
);

const RECEPTION_BACK = (
  <g key="reception-back">
    <Solid paths={RECEPTION_ART.railBack} tone="mid" crease="faint" />
    <Solid paths={RECEPTION_ART.bed} tone="mid" crease="faint" />
    <Line d={RECEPTION_ART.slats} tone="faint" />
    <Solid paths={RECEPTION_ART.postBack} tone="mid" crease="faint" />
  </g>
);

const RECEPTION_FRONT = (
  <g key="reception-front">
    <Solid paths={RECEPTION_ART.railFront} tone="mid" crease="faint" />
    <Dots points={RECEPTION_ART.railScrews} size={0.45} tone="mid" />
    <Solid paths={RECEPTION_ART.beam} tone="mid" crease="faint" />
    <Dots points={RECEPTION_ART.beamScrews} size={0.5} tone="mid" />
    <Solid paths={RECEPTION_ART.postFront} tone="mid" crease="faint" />
    <Solid paths={RECEPTION_ART.bellPlinth} tone="lo" crease="faint" />
    <Solid paths={RECEPTION_ART.bellRim} tone="mid" crease="faint" />
    <Solid paths={RECEPTION_ART.bellDome} tone="hi" crease="faint" />
    <Solid paths={RECEPTION_ART.bellButton} tone="hi" crease="none" />
  </g>
);

const SHUTTLE_TRACK = (
  <g key="shuttle-track">
    <Solid paths={SHUTTLE_ART.ruler} tone="lo" crease="none" />
    <Line d={SHUTTLE_ART.rulerMinor} tone="lo" />
    <Line d={SHUTTLE_ART.rulerMajor} tone="mid" />
    {SHUTTLE_ART.rails.map((paths, i) => (
      <Solid key={`rail-${i}`} paths={paths} tone="lo" crease="faint" />
    ))}
    {SHUTTLE_ART.stops.map((paths, i) => (
      <Solid key={`stop-${i}`} paths={paths} tone="mid" crease="faint" />
    ))}
  </g>
);

const SHUTTLE = (
  <g key="shuttle">
    <Solid paths={SHUTTLE_ART.bumper} tone="mid" crease="faint" />
    <Solid paths={SHUTTLE_ART.table} tone="hi" crease="faint" />
    <Line d={SHUTTLE_ART.groove} tone="lo" />
    <Dots points={SHUTTLE_ART.wheels} size={0.5} tone="mid" />
  </g>
);

const LANES = LANE_ART.map((lane, i) => ({
  back: (
    <g key={`lane-back-${i}`}>
      <Solid paths={lane.wallBack} tone="mid" crease="faint" />
      <Solid paths={lane.floor} tone="mid" crease="faint" />
      <Line d={lane.slats} tone="faint" />
    </g>
  ),
  front: (
    <g key={`lane-front-${i}`}>
      <Solid paths={lane.wallFront} tone="mid" crease="faint" />
      <Solid paths={lane.bridge} tone="lo" crease="faint" />
      <Line d={lane.bridgeSeam} tone="faint" />
      <Solid paths={lane.deskBody} tone="mid" crease="faint" />
      <Solid paths={lane.deskCap} tone="mid" crease="faint" />
      <Line d={lane.deskGroove} tone="lo" />
      <Dots points={lane.deskScrews} size={0.45} tone="mid" />
      <FaceText transform={lane.deskText} size={5.2} tone="hi">
        {lane.label}
      </FaceText>
    </g>
  ),
}));

const LEDGER = (
  <g key="ledger">
    <Solid
      paths={LEDGER_ART.vault}
      tone="lo"
      crease="faint"
      inner={<Line d={LEDGER_ART.vaultSeam} tone="faint" />}
    />
    <Line d={LEDGER_ART.drawers} tone="faint" />
    <Dots points={LEDGER_ART.drawerPulls} size={0.65} tone="mid" />
    <Solid paths={LEDGER_ART.serviceBody} tone="mid" crease="faint" />
    <Solid paths={LEDGER_ART.serviceCap} tone="mid" crease="faint" />
    <Line d={LEDGER_ART.serviceGroove} tone="lo" />
    <Line d={LEDGER_ART.serviceVents} tone="faint" />
    <Dots points={LEDGER_ART.serviceScrews} size={0.5} tone="mid" />
    <Solid paths={LEDGER_ART.bookBody} tone="hi" crease="faint" />
    <Solid paths={LEDGER_ART.bookSpine} tone="mid" crease="faint" />
    <Line d={LEDGER_ART.bookInset} tone="lo" />
    <FaceText
      transform={LEDGER_ART.ledgerText}
      size={5.5}
      tone="hi"
      anchor="middle"
    >
      {"SERVICE · DB"}
    </FaceText>
  </g>
);

const BIN_404_BACK = (
  <g key="bin-404-back">
    <Solid paths={BIN_404_ART.wallBack} tone="mid" crease="faint" />
    <Solid paths={BIN_404_ART.floor} tone="mid" crease="faint" />
  </g>
);

const BIN_404_FRONT = (
  <g key="bin-404-front">
    <Solid paths={BIN_404_ART.wallFront} tone="mid" crease="faint" />
    <Solid paths={BIN_404_ART.bin} tone="mid" crease="faint" />
    <Line d={BIN_404_ART.binLid} tone="lo" />
    <Dots points={BIN_404_ART.binScrews} size={0.45} tone="mid" />
    <FaceText
      transform={BIN_404_ART.text}
      size={7.5}
      tone="hi"
      anchor="middle"
    >
      {"404"}
    </FaceText>
  </g>
);

const CAPSULE = (
  <g key="capsule">
    <path className="iso-halo" d={CAPSULE_ART.halo} />
    <Solid paths={CAPSULE_ART.box} tone="hi" crease="faint" />
    <Line d={CAPSULE_ART.band} tone="mid" />
    <Line d={CAPSULE_ART.label} tone="lo" />
    <Line d={CAPSULE_ART.labelRule} tone="lo" free />
  </g>
);

/** Lesson 4 analogy: a hotel front desk routes requests to departments backed by shared rules. */
export function Figure() {
  return (
    <Plate
      fig="Fig 4"
      title="A hotel front desk as a router and departments"
      hint="Click or press Enter for the next request"
      readout={readoutOf(0, 0)}
      keys={[
        { mark: "raised", label: "Guest request capsule" },
        { mark: "lit", label: "Matched route, clerk desk, or 404 bin" },
      ]}
      caption="A request capsule arrives at reception. The scanner checks the directory board top to bottom and stops on the first matching row. The shuttle dispatches the capsule to that department's clerk desk (controller), which reads the shared rule book and ledger (service and database). Unmatched requests drop into the 404 bin."
    >
      <HotelDeskLive
        base={BASE}
        directoryBoard={DIRECTORY_BOARD}
        scanner={SCANNER}
        receptionBack={RECEPTION_BACK}
        receptionFront={RECEPTION_FRONT}
        shuttleTrack={SHUTTLE_TRACK}
        shuttle={SHUTTLE}
        lanes={LANES}
        ledger={LEDGER}
        bin404Back={BIN_404_BACK}
        bin404Front={BIN_404_FRONT}
        capsule={CAPSULE}
      />
    </Plate>
  );
}
