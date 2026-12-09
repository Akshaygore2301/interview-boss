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
  BIN_404_ART,
  BIN_404_Y,
  CAPSULE_404_X,
  CAPSULE_DESK_X,
  CAPSULE_START_X,
  DIRECTORY_ART,
  HEIGHT,
  HOME_Y,
  LANE_ART,
  LANE_Y,
  LEDGER_ART,
  P,
  ROW_Z,
  SHUTTLE_X,
  WIDTH,
} from "./geometry";
import {
  ARRIVE_DONE,
  CYCLE,
  DISPATCH_DONE,
  HANDLE_DONE,
  REQUESTS,
  RESET_DONE,
  SCAN_DONE,
  SHIFT_DONE,
  T,
  matchRoute,
  readoutOf,
  scanSweepDuration,
  stopRowOf,
} from "./model";

type Slot = "chute" | "shuttle" | "lane0" | "lane1" | "lane2" | "bin404";
const SLOTS: readonly Slot[] = [
  "chute",
  "shuttle",
  "lane0",
  "lane1",
  "lane2",
  "bin404",
];

const ease = (s: number) => {
  const c = Math.min(1, Math.max(0, s));
  return c * c * (3 - 2 * c);
};
const lerp = (a: number, b: number, s: number) => a + (b - a) * ease(s);

interface Pose {
  x: number;
  y: number;
  shuttleY: number;
  scannerDz: number;
  slot: Slot;
  opacity: number;
  litRow: number;
  litDesk: number;
  litLedger: boolean;
  lit404: boolean;
}

/** Compute every moving part's world position at `t` seconds into request `index`. */
function poseOf(index: number, t: number): Pose {
  const request = REQUESTS[index % REQUESTS.length];
  const match = matchRoute(request);
  const stopRow = stopRowOf(request);
  const targetY = match >= 0 ? LANE_Y[match] : BIN_404_Y;
  const targetX = match >= 0 ? CAPSULE_DESK_X : CAPSULE_404_X;
  const targetSlot: Slot = match >= 0 ? (`lane${match}` as Slot) : "bin404";
  const targetDz = ROW_Z[stopRow] - ROW_Z[0];
  const sweepDur = scanSweepDuration(stopRow);

  const pose: Pose = {
    x: CAPSULE_START_X,
    y: HOME_Y,
    shuttleY: HOME_Y,
    scannerDz: 0,
    slot: "chute",
    opacity: Math.min(1, t / 0.25),
    litRow: -1,
    litDesk: -1,
    litLedger: false,
    lit404: false,
  };

  if (t < ARRIVE_DONE) {
    pose.x = lerp(CAPSULE_START_X, SHUTTLE_X, t / T.arrive);
    pose.slot = pose.x < -18 ? "chute" : "shuttle";
  } else if (t < SCAN_DONE) {
    pose.x = SHUTTLE_X;
    pose.slot = "shuttle";
    const scanT = t - ARRIVE_DONE;
    if (scanT < sweepDur) {
      pose.scannerDz = lerp(0, targetDz, scanT / sweepDur);
    } else {
      pose.scannerDz = targetDz;
      pose.litRow = stopRow;
    }
  } else if (t < SHIFT_DONE) {
    pose.x = SHUTTLE_X;
    pose.y = pose.shuttleY = lerp(HOME_Y, targetY, (t - SCAN_DONE) / T.shift);
    pose.scannerDz = targetDz;
    pose.slot = "shuttle";
    pose.litRow = stopRow;
  } else if (t < DISPATCH_DONE) {
    pose.x = lerp(SHUTTLE_X, targetX, (t - SHIFT_DONE) / T.dispatch);
    pose.y = pose.shuttleY = targetY;
    pose.scannerDz = targetDz;
    pose.slot = pose.x < 16 ? "shuttle" : targetSlot;
    pose.litRow = stopRow;
  } else if (t < HANDLE_DONE) {
    pose.x = targetX;
    pose.y = pose.shuttleY = targetY;
    pose.scannerDz = targetDz;
    pose.slot = targetSlot;
    pose.litRow = stopRow;
    if (match >= 0) {
      pose.litDesk = match;
      pose.litLedger = t > DISPATCH_DONE + 0.18;
    } else {
      pose.lit404 = true;
    }
    const fadeStart = HANDLE_DONE - 0.22;
    if (t > fadeStart) {
      pose.opacity = Math.max(0, 1 - (t - fadeStart) / 0.22);
    }
  } else if (t < RESET_DONE) {
    const s = (t - HANDLE_DONE) / T.reset;
    pose.x = targetX;
    pose.y = targetY;
    pose.shuttleY = lerp(targetY, HOME_Y, s);
    pose.scannerDz = lerp(targetDz, 0, s);
    pose.slot = targetSlot;
    pose.opacity = 0;
  } else {
    pose.x = CAPSULE_START_X;
    pose.y = HOME_Y;
    pose.shuttleY = HOME_Y;
    pose.scannerDz = 0;
    pose.slot = "chute";
    pose.opacity = 0;
  }

  return pose;
}

function setLampLit(node: SVGGElement | null, lit: boolean) {
  const solid = node?.firstElementChild;
  if (!solid) return;
  solid.toggleAttribute("data-lit", lit);
  solid
    .querySelector(".iso-edge")
    ?.setAttribute("data-tone", lit ? "lit" : "mid");
}

type Props = {
  base: React.ReactNode;
  directoryBoard: React.ReactNode;
  scanner: React.ReactNode;
  receptionBack: React.ReactNode;
  receptionFront: React.ReactNode;
  shuttleTrack: React.ReactNode;
  shuttle: React.ReactNode;
  lanes: { back: React.ReactNode; front: React.ReactNode }[];
  ledger: React.ReactNode;
  bin404Back: React.ReactNode;
  bin404Front: React.ReactNode;
  capsule: React.ReactNode;
};

const LABEL =
  "A hotel front desk router. Guest request capsules arrive at reception, a mechanical scanner sweeps top to bottom down the route directory board, and a pneumatic shuttle dispatches each capsule to the matching department desk backed by a shared service ledger, or to the 404 return bin.";

export function HotelDeskLive(props: Props) {
  const { anchor, say } = useReadout<HTMLDivElement>();
  const visible = useInView(anchor);
  const state = React.useRef({ index: 0, t: 0 });
  const slots = React.useRef<Record<Slot, SVGGElement | null>>({
    chute: null,
    shuttle: null,
    lane0: null,
    lane1: null,
    lane2: null,
    bin404: null,
  });
  const shuttle = React.useRef<SVGGElement>(null);
  const scanner = React.useRef<SVGGElement>(null);
  const rowLamps = React.useRef<(SVGGElement | null)[]>([]);
  const deskLamps = React.useRef<(SVGGElement | null)[]>([]);
  const ledgerLamp = React.useRef<SVGGElement>(null);
  const bin404Lamp = React.useRef<SVGGElement>(null);

  const draw = React.useCallback(() => {
    const { index, t } = state.current;
    const pose = poseOf(index, t);

    for (const slot of SLOTS) {
      const node = slots.current[slot];
      if (!node) continue;
      if (slot === pose.slot && pose.opacity > 0.001) {
        node.setAttribute("transform", translateAlong(P, [pose.x, pose.y, 0]));
        node.setAttribute("opacity", String(pose.opacity));
        node.removeAttribute("display");
      } else {
        node.setAttribute("display", "none");
      }
    }

    shuttle.current?.setAttribute(
      "transform",
      translateAlong(P, [0, pose.shuttleY, 0]),
    );
    scanner.current?.setAttribute(
      "transform",
      translateAlong(P, [0, 0, pose.scannerDz]),
    );

    rowLamps.current.forEach((lamp, row) => {
      setLampLit(lamp, row === pose.litRow);
    });
    deskLamps.current.forEach((lamp, lane) => {
      setLampLit(lamp, lane === pose.litDesk);
    });
    setLampLit(ledgerLamp.current, pose.litLedger);
    setLampLit(bin404Lamp.current, pose.lit404);

    say(readoutOf(index, t));
  }, [say]);

  const kick = useLoop((dt, calm) => {
    const s = state.current;
    if (calm) {
      // Reduced motion: freeze at the key explanatory moment (matched & dispatched).
      s.t = DISPATCH_DONE + 0.25;
      draw();
      return false;
    }
    s.t += dt;
    if (s.t >= CYCLE) {
      s.t -= CYCLE;
      s.index += 1;
    }
    draw();
    return true;
  }, visible);

  const next = () => {
    const s = state.current;
    s.index += 1;
    s.t = 0;
    draw();
    kick();
  };

  React.useEffect(draw, [draw]);

  return (
    <div
      ref={anchor}
      className="hotel-desk"
      tabIndex={0}
      role="button"
      aria-label="Send the next guest request through the hotel front desk router"
      onClick={next}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          next();
        }
      }}
    >
      <IsoFigure width={WIDTH} height={HEIGHT} label={LABEL}>
        {props.base}
        {props.directoryBoard}
        {DIRECTORY_ART.lamps.map((paths, row) => (
          <g
            key={`row-lamp-${row}`}
            ref={(node) => {
              rowLamps.current[row] = node;
            }}
          >
            <Solid paths={paths} tone="mid" crease="faint" />
          </g>
        ))}
        <g ref={scanner}>{props.scanner}</g>
        {props.receptionBack}
        <g
          ref={(node) => {
            slots.current.chute = node;
          }}
          display="none"
        >
          {props.capsule}
        </g>
        {props.receptionFront}
        {props.shuttleTrack}
        <g ref={shuttle}>{props.shuttle}</g>
        <g
          ref={(node) => {
            slots.current.shuttle = node;
          }}
          display="none"
        >
          {props.capsule}
        </g>
        {props.lanes.map((lane, i) => (
          <React.Fragment key={`lane-${i}`}>
            {lane.back}
            <g
              ref={(node) => {
                slots.current[`lane${i}` as Slot] = node;
              }}
              display="none"
            >
              {props.capsule}
            </g>
            {lane.front}
            <g
              ref={(node) => {
                deskLamps.current[i] = node;
              }}
            >
              <Solid paths={LANE_ART[i].lamp} tone="mid" crease="faint" />
            </g>
          </React.Fragment>
        ))}
        {props.ledger}
        <g ref={ledgerLamp}>
          <Solid paths={LEDGER_ART.serviceLamp} tone="mid" crease="faint" />
        </g>
        {props.bin404Back}
        <g
          ref={(node) => {
            slots.current.bin404 = node;
          }}
          display="none"
        >
          {props.capsule}
        </g>
        {props.bin404Front}
        <g ref={bin404Lamp}>
          <Solid paths={BIN_404_ART.lamp} tone="mid" crease="faint" />
        </g>
      </IsoFigure>
    </div>
  );
}
