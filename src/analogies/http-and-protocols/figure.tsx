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
  HTTP_ART,
  SLIP_ART,
  TCP_ART,
  TLS_ART,
  UDP_ART,
  UDP_PUCK_ART,
} from "./geometry";
import { CHANNELS, LATCHES, readoutOf } from "./model";
import { ProtocolDeskLive } from "./live";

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

const TCP_CONSOLE = (
  <g key="tcp-console">
    <Solid
      paths={TCP_ART.console}
      tone="mid"
      crease="faint"
      inner={<Line d={TCP_ART.consoleSeam} tone="faint" />}
    />
    <Line d={TCP_ART.consoleGroove} tone="lo" />
    <Dots points={TCP_ART.consoleScrews} size={0.5} tone="mid" />
    <Solid paths={TCP_ART.backplane} tone="mid" crease="faint" />
    <Solid paths={TCP_ART.cap} tone="mid" crease="faint" />
    <Dots points={TCP_ART.capScrews} size={0.45} tone="mid" />
    <Line d={TCP_ART.labelFrames} tone="faint" />
    {LATCHES.map((label, i) => (
      <FaceText
        key={label}
        transform={TCP_ART.labelTexts[i]}
        size={5.2}
        tone="hi"
        anchor="middle"
      >
        {label}
      </FaceText>
    ))}
  </g>
);

const TCP_SWITCHES = TCP_ART.switches.map((sw, i) => ({
  bezel: <Solid key={`bezel-${i}`} paths={sw.lampBezel} tone="lo" crease="faint" />,
  well: (
    <g key={`well-${i}`}>
      <Solid paths={sw.plate} tone="lo" crease="faint" />
      <Line d={sw.slot} tone="faint" />
      <Line d={sw.ticksMinor} tone="lo" />
      <Line d={sw.ticksMajor} tone="mid" />
      <Solid paths={sw.fulcrum} tone="mid" crease="faint" />
      <Dots points={[sw.fulcrumPin]} size={0.5} tone="hi" />
    </g>
  ),
  lever: (
    <g key={`lever-${i}`}>
      <Solid paths={sw.leverArm} tone="hi" crease="faint" />
      <Solid paths={sw.handle} tone="hi" crease="faint" />
      <Line d={sw.handleGroove} tone="mid" />
    </g>
  ),
  detent: <Solid key={`detent-${i}`} paths={sw.detent} tone="mid" crease="faint" />,
}));

const TCP_BUS = (
  <g key="tcp-bus">
    <Solid paths={TCP_ART.bus} tone="mid" crease="faint" />
    <Line d={TCP_ART.busTrack} tone="faint" />
  </g>
);

const TLS_GAUGE = (
  <g key="tls-gauge">
    <Solid
      paths={TLS_ART.pedestal}
      tone="mid"
      crease="faint"
      inner={<Line d={TLS_ART.pedestalSeam} tone="faint" />}
    />
    <Line d={TLS_ART.pedestalGroove} tone="lo" />
    <Solid paths={TLS_ART.gauge.bezel} tone="lo" crease="faint" />
    <Solid paths={TLS_ART.gauge.face} tone="mid" crease="none" />
    <Line d={TLS_ART.gauge.rim} tone="lo" />
    <Line d={TLS_ART.gauge.minorTicks} tone="lo" />
    <Line d={TLS_ART.gauge.majorTicks} tone="mid" />
    <Solid paths={TLS_ART.gauge.hub} tone="hi" crease="none" />
  </g>
);

const TLS_POST_BACK = (
  <g key="tls-post-back">
    <Solid paths={TLS_ART.postBackFlange} tone="lo" crease="faint" />
    <Solid paths={TLS_ART.postBack} tone="mid" crease="faint" />
  </g>
);

const TLS_TRACK_BACK = (
  <g key="tls-track-back">
    <Solid paths={TLS_ART.trackRailBack} tone="mid" crease="faint" />
    <Solid paths={TLS_ART.trackBed} tone="mid" crease="faint" />
    <Line d={TLS_ART.trackSlats} tone="faint" />
    <Solid paths={TLS_ART.anvil} tone="lo" crease="none" />
    <Line d={TLS_ART.anvilRing} tone="faint" />
  </g>
);

const TLS_RAM = (
  <g key="tls-ram">
    <path className="iso-halo" d={TLS_ART.ramHalo} />
    <Solid paths={TLS_ART.ramDie} tone="hi" crease="faint" />
    <Solid paths={TLS_ART.ramPlaten} tone="hi" crease="faint" />
    <Line d={TLS_ART.ramPlatenGroove} tone="lo" />
    <Solid paths={TLS_ART.ramShaft} tone="mid" crease="faint" />
  </g>
);

const TLS_TRACK_FRONT = (
  <g key="tls-track-front">
    <Solid paths={TLS_ART.trackRailFront} tone="mid" crease="faint" />
    <Dots points={TLS_ART.trackScrews} size={0.45} tone="mid" />
  </g>
);

const TLS_POST_FRONT = (
  <g key="tls-post-front">
    <Solid paths={TLS_ART.postFrontFlange} tone="lo" crease="faint" />
    <Solid paths={TLS_ART.postFront} tone="mid" crease="faint" />
  </g>
);

const TLS_CROWN = (
  <g key="tls-crown">
    <Solid paths={TLS_ART.crown} tone="mid" crease="faint" />
    <Line d={TLS_ART.crownGroove} tone="lo" />
    {TLS_ART.crownCaps.map((cap, i) => (
      <Solid key={i} paths={cap} tone="lo" crease="faint" />
    ))}
    <Solid paths={TLS_ART.screwBoss} tone="mid" crease="faint" />
    <Solid paths={TLS_ART.flywheel} tone="hi" crease="faint" />
    <Line d={TLS_ART.flywheelKnurl} tone="lo" />
    <Line d={TLS_ART.flywheelRim} tone="lo" />
  </g>
);

const HTTP_MANIFOLD = (
  <g key="http-manifold">
    <Solid
      paths={HTTP_ART.manifold}
      tone="mid"
      crease="faint"
      inner={<Line d={HTTP_ART.manifoldSeam} tone="faint" />}
    />
    <Line d={HTTP_ART.manifoldGroove} tone="lo" />
    <Dots points={HTTP_ART.manifoldScrews} size={0.45} tone="mid" />
  </g>
);

const HTTP_LANES = HTTP_ART.lanes.map((lane) => ({
  back: (
    <g key={`http-lane-back-${lane.index}`}>
      <Solid paths={lane.wallBack} tone="mid" crease="faint" />
      <Solid paths={lane.floor} tone="mid" crease="faint" />
      <Line d={lane.slats} tone="faint" />
    </g>
  ),
  front: (
    <g key={`http-lane-front-${lane.index}`}>
      <Solid paths={lane.wallFront} tone="mid" crease="faint" />
    </g>
  ),
}));

const HTTP_BIN = (
  <g key="http-bin">
    <Solid
      paths={HTTP_ART.bin}
      tone="mid"
      crease="faint"
      inner={<Line d={HTTP_ART.binSeam} tone="faint" />}
    />
    <Line d={HTTP_ART.binGroove} tone="lo" />
    {HTTP_ART.lanes.map((lane) => (
      <Line key={`intake-${lane.index}`} d={lane.intakeOutline} tone="faint" />
    ))}
    <Dots points={HTTP_ART.binScrews} size={0.45} tone="mid" />
    {HTTP_ART.lanes.map((lane) => (
      <FaceText
        key={`lbl-${lane.index}`}
        transform={lane.labelTransform}
        size={6.2}
        tone="hi"
        anchor="middle"
      >
        {CHANNELS[lane.index]}
      </FaceText>
    ))}
  </g>
);

const UDP_BACK = (
  <g key="udp-back">
    <Solid paths={UDP_ART.hopperBase} tone="lo" crease="faint" />
    <Solid paths={UDP_ART.hopperHorn} tone="mid" crease="faint" />
    <Line d={UDP_ART.hopperRim} tone="lo" />
    <Solid paths={UDP_ART.wallBack} tone="mid" crease="faint" />
    <Solid paths={UDP_ART.floor} tone="mid" crease="faint" />
    <Line d={UDP_ART.slats} tone="faint" />
  </g>
);

const UDP_FRONT = (
  <g key="udp-front">
    <Solid paths={UDP_ART.wallFront} tone="mid" crease="faint" />
    <FaceText
      transform={UDP_ART.labelTransform}
      size={5.8}
      tone="hi"
      anchor="middle"
    >
      UDP
    </FaceText>
  </g>
);

const SLIP_BODY = (
  <g key="slip-body">
    <path className="iso-halo" d={SLIP_ART.halo} />
    <Solid paths={SLIP_ART.box} tone="hi" crease="faint" />
    <Line d={SLIP_ART.border} tone="lo" />
    <Line d={SLIP_ART.rules} tone="lo" free />
  </g>
);

const SEAL_CAP = (
  <g key="seal-cap">
    <Solid paths={SLIP_ART.seal} tone="hi" crease="faint" lit />
    <Line d={SLIP_ART.sealRing} tone="mid" />
  </g>
);

const SEALED_SLIP = (
  <g key="sealed-slip">
    {SLIP_BODY}
    {SEAL_CAP}
  </g>
);

const UDP_PUCK = (
  <g key="udp-puck">
    <path className="iso-halo" d={UDP_PUCK_ART.halo} />
    <Solid paths={UDP_PUCK_ART.box} tone="hi" crease="faint" />
    <Line d={UDP_PUCK_ART.stripe} tone="mid" />
  </g>
);

/** Lesson 2 analogy: a protocol desk combining TCP latches, TLS seal press, HTTP chutes, and UDP bypass. */
export function Figure() {
  return (
    <Plate
      fig="Fig 2"
      title="A protocol desk"
      hint="Click or press Enter for the next stage"
      readout={readoutOf("h2", 0)}
      keys={[
        { mark: "raised", label: "An order slip: one HTTP request" },
        { mark: "lit", label: "Active latch, TLS wax seal, or mode lamp" },
      ]}
      caption="Three TCP latches lock the line in order (SYN, SYN-ACK, ACK). The TLS press stamps a raised seal onto each slip before it enters the pneumatic chutes, where HTTP/2 sends CSS, JS, and IMG in parallel while HTTP/1.1 queues them single-file. The front UDP chute skips both setup and sealing."
    >
      <ProtocolDeskLive
        base={BASE}
        tcpConsole={TCP_CONSOLE}
        tcpSwitches={TCP_SWITCHES}
        tcpBus={TCP_BUS}
        tlsGauge={TLS_GAUGE}
        tlsPostBack={TLS_POST_BACK}
        tlsTrackBack={TLS_TRACK_BACK}
        tlsRam={TLS_RAM}
        tlsTrackFront={TLS_TRACK_FRONT}
        tlsPostFront={TLS_POST_FRONT}
        tlsCrown={TLS_CROWN}
        httpManifold={HTTP_MANIFOLD}
        httpLanes={HTTP_LANES}
        httpBin={HTTP_BIN}
        udpBack={UDP_BACK}
        udpFront={UDP_FRONT}
        slipBody={SLIP_BODY}
        sealCap={SEAL_CAP}
        sealedSlip={SEALED_SLIP}
        udpPuck={UDP_PUCK}
      />
    </Plate>
  );
}
