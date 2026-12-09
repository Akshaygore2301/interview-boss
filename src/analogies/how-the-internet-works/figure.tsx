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
  CONVEYOR_ART,
  LANE_ART,
  PARCEL_ART,
  READER_ART,
  SHUTTLE_ART,
  TABLE_ART,
} from "./geometry";
import { ROUTES, readoutOf } from "./model";
import { SortingDeskLive } from "./live";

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

const TABLE = (
  <g key="table">
    {TABLE_ART.brackets.map((paths, i) => (
      <Solid key={`bracket-${i}`} paths={paths} tone="lo" crease="faint" />
    ))}
    <Solid paths={TABLE_ART.panel} tone="mid" crease="faint" />
    <Solid paths={TABLE_ART.cap} tone="mid" crease="faint" />
    <Line d={TABLE_ART.rows} tone="faint" />
    {ROUTES.map((route, row) => (
      <FaceText
        key={route.prefix}
        transform={TABLE_ART.rowText[row]}
        size={6}
        tone="hi"
      >
        {`${route.prefix}.*  →  port ${route.port}`}
      </FaceText>
    ))}
    <Dots points={TABLE_ART.screws} size={0.5} tone="mid" />
  </g>
);

const CONVEYOR_BACK = (
  <g key="conveyor-back">
    <Solid paths={CONVEYOR_ART.railBack} tone="mid" crease="faint" />
    <Solid paths={CONVEYOR_ART.bed} tone="mid" crease="faint" />
    <Line d={CONVEYOR_ART.slats} tone="faint" />
  </g>
);

const POST_BACK = (
  <g key="post-back">
    <Solid paths={READER_ART.postBack} tone="mid" crease="faint" />
  </g>
);

const CONVEYOR_FRONT = (
  <g key="conveyor-front">
    <Solid paths={CONVEYOR_ART.railFront} tone="mid" crease="faint" />
    <Dots points={CONVEYOR_ART.railScrews} size={0.45} tone="mid" />
  </g>
);

const READER_TOP = (
  <g key="reader-top">
    <Solid paths={READER_ART.beam} tone="mid" crease="faint" />
    <Dots points={READER_ART.beamScrews} size={0.5} tone="mid" />
    <Solid paths={READER_ART.head} tone="hi" crease="faint" />
  </g>
);

const POST_FRONT = (
  <g key="post-front">
    <Solid paths={READER_ART.postFront} tone="mid" crease="faint" />
  </g>
);

const SHUTTLE = (
  <g key="shuttle">
    <Solid paths={SHUTTLE_ART.table} tone="hi" crease="faint" />
    <Line d={SHUTTLE_ART.groove} tone="lo" />
    <Dots points={SHUTTLE_ART.wheels} size={0.5} tone="mid" />
  </g>
);

const SHUTTLE_TRACK = (
  <g key="shuttle-track">
    {SHUTTLE_ART.rails.map((paths, i) => (
      <Solid key={`rail-${i}`} paths={paths} tone="lo" crease="faint" />
    ))}
    {SHUTTLE_ART.stops.map((paths, i) => (
      <Solid key={`stop-${i}`} paths={paths} tone="mid" crease="faint" />
    ))}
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
      <Solid paths={lane.bin} tone="mid" crease="faint" />
      <Line d={lane.binLid} tone="lo" />
      <Dots points={lane.binScrews} size={0.5} tone="mid" />
      <FaceText transform={lane.portText} size={9} tone="hi" anchor="middle">
        {String(lane.port)}
      </FaceText>
    </g>
  ),
}));

const PARCEL = (
  <g key="parcel">
    <path className="iso-halo" d={PARCEL_ART.halo} />
    <Solid paths={PARCEL_ART.box} tone="hi" crease="faint" />
    <Line d={PARCEL_ART.tape} tone="mid" />
    <Line d={PARCEL_ART.label} tone="lo" />
    <Line d={PARCEL_ART.labelRule} tone="lo" free />
  </g>
);

/** Lesson 1 analogy: a router is a sorting desk that only knows the next lane. */
export function Figure() {
  return (
    <Plate
      fig="Fig 1"
      title="A router as a sorting desk"
      hint="Click or press Enter for the next parcel"
      readout={readoutOf(0, 0)}
      keys={[
        { mark: "raised", label: "A parcel: one packet" },
        { mark: "lit", label: "The table row that matches the address" },
      ]}
      caption="Each parcel carries a destination address. The reader looks up the first three numbers in the table at the back, and the shuttle sends the parcel down the lane for that port. The desk never knows where a parcel goes after its lane: the next desk decides. Addresses are from ranges reserved for examples."
    >
      <SortingDeskLive
        base={BASE}
        table={TABLE}
        conveyorBack={CONVEYOR_BACK}
        postBack={POST_BACK}
        conveyorFront={CONVEYOR_FRONT}
        readerTop={READER_TOP}
        postFront={POST_FRONT}
        shuttleTrack={SHUTTLE_TRACK}
        shuttle={SHUTTLE}
        lanes={LANES}
        parcel={PARCEL}
      />
    </Plate>
  );
}
