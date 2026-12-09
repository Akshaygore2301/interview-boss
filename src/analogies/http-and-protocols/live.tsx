"use client";

import * as React from "react";
import { IsoFigure, Solid } from "@/components/analogy/iso/react/draw";
import {
  useInView,
  useLoop,
  useReadout,
} from "@/components/analogy/iso/react/live";
import { translateAlong } from "@/components/analogy/iso/iso-kit";
import {
  HEIGHT,
  HTTP_ART,
  LANE_END_X,
  LANE_START_X,
  LANE_Y,
  P,
  PRESS_X,
  RAM_STROKE,
  SLIP_EXIT_X,
  SLIP_START_X,
  TCP_ART,
  TLS_ART,
  TRACK_Y,
  UDP_END_X,
  UDP_START_X,
  UDP_Y,
  WIDTH,
} from "./geometry";
import {
  T,
  TCP_END,
  TLS_IN_END,
  TLS_OUT_END,
  TLS_STAMP_END,
  cycleDuration,
  httpEnd,
  nextStage,
  readoutOf,
  udpEnd,
  type HttpMode,
} from "./model";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (s: number) => {
  const c = clamp01(s);
  return c * c * (3 - 2 * c);
};
const lerp = (a: number, b: number, s: number) => a + (b - a) * ease(s);

function setLit(group: SVGGElement | null, lit: boolean) {
  const solid = group?.firstElementChild;
  if (!solid) return;
  solid.toggleAttribute("data-lit", lit);
  solid
    .querySelector(".iso-edge")
    ?.setAttribute("data-tone", lit ? "lit" : "mid");
}

type LanePose = { show: boolean; x: number; y: number; opacity: number };

function poseOf(mode: HttpMode, t: number) {
  // 1. TCP latches: click down one by one across [0, TCP_END]
  const latchDown = [0, 1, 2].map((i) => {
    const start = i * 0.65 + 0.1;
    return ease((t - start) / 0.32);
  });
  const latchLit = latchDown.map((v) => v > 0.85);
  const lineLocked = latchLit[2];

  // 2. TLS press slip & embossing ram
  let slipShow = false;
  let slipX = SLIP_START_X;
  let slipOpacity = 1;
  let slipSealed = false;
  let ramDrop = 0;
  const tlsLit = t >= TLS_IN_END + T.tlsStamp * 0.45 && t < udpEnd(mode);

  if (t >= TCP_END && t < TLS_OUT_END) {
    slipShow = true;
    if (t < TLS_IN_END) {
      const f = (t - TCP_END) / T.tlsIn;
      slipX = lerp(SLIP_START_X, PRESS_X, f);
      slipOpacity = clamp01(f / 0.25);
    } else if (t < TLS_STAMP_END) {
      slipX = PRESS_X;
      const f = (t - TLS_IN_END) / T.tlsStamp;
      if (f < 0.42) {
        ramDrop = ease(f / 0.42);
      } else if (f < 0.6) {
        ramDrop = 1;
        slipSealed = true;
      } else {
        ramDrop = 1 - ease((f - 0.6) / 0.4);
        slipSealed = true;
      }
    } else {
      const f = (t - TLS_STAMP_END) / T.tlsOut;
      slipX = lerp(PRESS_X, SLIP_EXIT_X, f);
      slipSealed = true;
      slipOpacity = 1 - clamp01((f - 0.72) / 0.28);
    }
  }

  // 3. HTTP chutes (3 lanes in parallel for h2, single center lane queue for h1)
  const hEnd = httpEnd(mode);
  const lanes: [LanePose, LanePose, LanePose] = [
    { show: false, x: LANE_START_X, y: LANE_Y[0], opacity: 0 },
    { show: false, x: LANE_START_X, y: LANE_Y[1], opacity: 0 },
    { show: false, x: LANE_START_X, y: LANE_Y[2], opacity: 0 },
  ];

  if (t >= TLS_OUT_END && t < hEnd) {
    const dt = t - TLS_OUT_END;
    if (mode === "h2") {
      // Multiplexed: all 3 slips glide in parallel with slight natural stagger
      for (let i = 0; i < 3; i++) {
        const local = (dt - i * 0.14) / (T.httpH2 - 0.28);
        if (local >= 0 && local <= 1) {
          lanes[i] = {
            show: true,
            x: lerp(LANE_START_X, LANE_END_X, local),
            y: LANE_Y[i],
            opacity:
              Math.min(clamp01(local / 0.14), clamp01((1 - local) / 0.16)),
          };
        }
      }
    } else {
      // HTTP/1.1: single-file queue down the middle lane (lane 1)
      const slotDur = T.httpH1 / 3;
      const activeIdx = Math.min(2, Math.floor(dt / slotDur));
      const local = (dt - activeIdx * slotDur) / slotDur;
      lanes[1] = {
        show: true,
        x: lerp(LANE_START_X, LANE_END_X, local),
        y: LANE_Y[1],
        opacity: Math.min(clamp01(local / 0.16), clamp01((1 - local) / 0.18)),
      };
    }
  }

  // 4. UDP open-chute dart (fire-and-forget on front corner)
  let udpShow = false;
  let udpX = UDP_START_X;
  let udpOpacity = 0;
  if (t >= hEnd && t < udpEnd(mode)) {
    const f = (t - hEnd) / T.udp;
    udpShow = true;
    udpX = lerp(UDP_START_X, UDP_END_X, f);
    udpOpacity = Math.min(clamp01(f / 0.14), clamp01((1 - f) / 0.18));
  }

  return {
    latchDown,
    latchLit,
    lineLocked,
    slipShow,
    slipX,
    slipOpacity,
    slipSealed,
    ramDrop,
    tlsLit,
    modeLit: mode === "h2" && t >= TLS_OUT_END && t < hEnd,
    lanes,
    udpShow,
    udpX,
    udpOpacity,
  };
}

type SwitchParts = {
  bezel: React.ReactNode;
  well: React.ReactNode;
  lever: React.ReactNode;
  detent: React.ReactNode;
};

type Props = {
  base: React.ReactNode;
  tcpConsole: React.ReactNode;
  tcpSwitches: SwitchParts[];
  tcpBus: React.ReactNode;
  tlsGauge: React.ReactNode;
  tlsPostBack: React.ReactNode;
  tlsTrackBack: React.ReactNode;
  tlsRam: React.ReactNode;
  tlsTrackFront: React.ReactNode;
  tlsPostFront: React.ReactNode;
  tlsCrown: React.ReactNode;
  httpManifold: React.ReactNode;
  httpLanes: { back: React.ReactNode; front: React.ReactNode }[];
  httpBin: React.ReactNode;
  udpBack: React.ReactNode;
  udpFront: React.ReactNode;
  slipBody: React.ReactNode;
  sealCap: React.ReactNode;
  sealedSlip: React.ReactNode;
  udpPuck: React.ReactNode;
};

const LABEL =
  "A protocol desk with three bays: a TCP handshake switchboard with SYN, SYN-ACK, and ACK latches, a TLS wax-seal press, three HTTP pneumatic lanes for CSS, JS, and IMG, and an open UDP bypass chute.";

export function ProtocolDeskLive(props: Props) {
  const { anchor, say } = useReadout<HTMLDivElement>();
  const visible = useInView(anchor);
  const state = React.useRef<{ mode: HttpMode; t: number }>({
    mode: "h2",
    t: 0,
  });

  const latchRefs = React.useRef<(SVGGElement | null)[]>([]);
  const latchLampRefs = React.useRef<(SVGGElement | null)[]>([]);
  const busLampRef = React.useRef<SVGGElement>(null);
  const tlsLampRef = React.useRef<SVGGElement>(null);
  const gaugeNeedleRef = React.useRef<SVGPathElement>(null);
  const ramRef = React.useRef<SVGGElement>(null);
  const pressSlipRef = React.useRef<SVGGElement>(null);
  const pressSealRef = React.useRef<SVGGElement>(null);
  const modeLampRef = React.useRef<SVGGElement>(null);
  const laneSlipRefs = React.useRef<(SVGGElement | null)[]>([]);
  const udpPuckRef = React.useRef<SVGGElement>(null);

  const draw = React.useCallback(() => {
    const { mode, t } = state.current;
    const pose = poseOf(mode, t);

    // TCP latches + lamps
    for (let i = 0; i < 3; i++) {
      const down = pose.latchDown[i];
      latchRefs.current[i]?.setAttribute(
        "transform",
        translateAlong(P, [0, down * 2, -down * 5.2]),
      );
      setLit(latchLampRefs.current[i], pose.latchLit[i]);
    }
    setLit(busLampRef.current, pose.lineLocked);

    // TLS gauge, lamp, press ram, and slip puck
    setLit(tlsLampRef.current, pose.tlsLit);
    gaugeNeedleRef.current?.setAttribute(
      "d",
      pose.tlsLit ? TLS_ART.gaugeNeedleLit : TLS_ART.gaugeNeedleRest,
    );
    gaugeNeedleRef.current?.setAttribute(
      "data-tone",
      pose.tlsLit ? "hi" : "mid",
    );
    ramRef.current?.setAttribute(
      "transform",
      translateAlong(P, [0, 0, -pose.ramDrop * RAM_STROKE]),
    );

    const pSlip = pressSlipRef.current;
    if (pSlip) {
      if (pose.slipShow) {
        pSlip.removeAttribute("display");
        pSlip.setAttribute(
          "transform",
          translateAlong(P, [pose.slipX, TRACK_Y, 0]),
        );
        pSlip.setAttribute("opacity", String(pose.slipOpacity));
      } else {
        pSlip.setAttribute("display", "none");
      }
    }
    if (pressSealRef.current) {
      if (pose.slipSealed) {
        pressSealRef.current.removeAttribute("display");
      } else {
        pressSealRef.current.setAttribute("display", "none");
      }
    }

    // HTTP manifold lamp + lane slips
    setLit(modeLampRef.current, pose.modeLit);
    for (let i = 0; i < 3; i++) {
      const node = laneSlipRefs.current[i];
      const lp = pose.lanes[i];
      if (!node) continue;
      if (lp.show) {
        node.removeAttribute("display");
        node.setAttribute("transform", translateAlong(P, [lp.x, lp.y, 0]));
        node.setAttribute("opacity", String(lp.opacity));
      } else {
        node.setAttribute("display", "none");
      }
    }

    // UDP open-chute puck
    const udp = udpPuckRef.current;
    if (udp) {
      if (pose.udpShow) {
        udp.removeAttribute("display");
        udp.setAttribute("transform", translateAlong(P, [pose.udpX, UDP_Y, 0]));
        udp.setAttribute("opacity", String(pose.udpOpacity));
      } else {
        udp.setAttribute("display", "none");
      }
    }

    say(readoutOf(mode, t));
  }, [say]);

  const kick = useLoop((dt, calm) => {
    const s = state.current;
    if (calm) {
      // Reduced motion: show latches locked, TLS lit, and 3 HTTP/2 slips mid-flight.
      s.mode = "h2";
      s.t = TLS_OUT_END + T.httpH2 * 0.48;
      draw();
      return false;
    }
    s.t += dt;
    const total = cycleDuration(s.mode);
    if (s.t >= total) {
      s.t -= total;
      s.mode = s.mode === "h2" ? "h1" : "h2";
    }
    draw();
    return true;
  }, visible);

  const advance = () => {
    const next = nextStage(state.current.mode, state.current.t);
    state.current.mode = next.mode;
    state.current.t = next.t;
    draw();
    kick();
  };

  React.useEffect(draw, [draw]);

  return (
    <div
      ref={anchor}
      className="protocol-desk"
      tabIndex={0}
      role="button"
      aria-label="Advance the protocol desk to the next stage"
      onClick={advance}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          advance();
        }
      }}
    >
      <IsoFigure width={WIDTH} height={HEIGHT} label={LABEL}>
        {props.base}

        {/* Bay 1: TCP Handshake Switchboard */}
        {props.tcpConsole}
        {props.tcpSwitches.map((sw, i) => (
          <React.Fragment key={`tcp-sw-${i}`}>
            {sw.bezel}
            <g ref={(node) => void (latchLampRefs.current[i] = node)}>
              <Solid
                paths={TCP_ART.switches[i].lampCap}
                tone="mid"
                crease="faint"
              />
            </g>
            {sw.well}
            <g ref={(node) => void (latchRefs.current[i] = node)}>
              {sw.lever}
            </g>
            {sw.detent}
          </React.Fragment>
        ))}
        {props.tcpBus}
        <g ref={busLampRef}>
          <Solid paths={TCP_ART.busLamp} tone="mid" crease="faint" />
        </g>

        {/* Bay 2: TLS Wax-Seal Press */}
        {props.tlsGauge}
        <path
          ref={gaugeNeedleRef}
          className="iso-line"
          data-tone="mid"
          data-free="end"
          d={TLS_ART.gaugeNeedleRest}
        />
        <g ref={tlsLampRef}>
          <Solid paths={TLS_ART.tlsLamp} tone="mid" crease="faint" />
        </g>
        {props.tlsPostBack}
        {props.tlsTrackBack}
        <g ref={pressSlipRef} display="none">
          {props.slipBody}
          <g ref={pressSealRef} display="none">
            {props.sealCap}
          </g>
        </g>
        <g ref={ramRef}>{props.tlsRam}</g>
        {props.tlsTrackFront}
        {props.tlsPostFront}
        {props.tlsCrown}

        {/* Bay 3: HTTP Pneumatic Chutes & Receiving Bin */}
        {props.httpManifold}
        <g ref={modeLampRef}>
          <Solid paths={HTTP_ART.modeLamp} tone="mid" crease="faint" />
        </g>
        {props.httpLanes.map((lane, i) => (
          <React.Fragment key={`http-lane-${i}`}>
            {lane.back}
            <g
              ref={(node) => void (laneSlipRefs.current[i] = node)}
              display="none"
            >
              {props.sealedSlip}
            </g>
            {lane.front}
          </React.Fragment>
        ))}
        {props.httpBin}

        {/* Front-right corner: UDP Open-Chute Bypass */}
        {props.udpBack}
        <g ref={udpPuckRef} display="none">
          {props.udpPuck}
        </g>
        {props.udpFront}
      </IsoFigure>
    </div>
  );
}
