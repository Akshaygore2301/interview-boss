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
  BIN_CENTRE_X,
  HEIGHT,
  LANE_Y,
  P,
  PARCEL_START_X,
  READER_ART,
  READER_X,
  SHUTTLE_X,
  TABLE_ART,
  WIDTH,
} from "./geometry";
import {
  CYCLE,
  OUT_DONE,
  PARCELS,
  READ_AT,
  READ_DONE,
  SHIFT_DONE,
  SHUTTLE_AT,
  T,
  readoutOf,
  rowOf,
} from "./model";

type Slot = "conveyor" | "shuttle" | "lane0" | "lane1" | "lane2";
const SLOTS: Slot[] = ["conveyor", "shuttle", "lane0", "lane1", "lane2"];

const ease = (s: number) => {
  const c = Math.min(1, Math.max(0, s));
  return c * c * (3 - 2 * c);
};
const lerp = (a: number, b: number, s: number) => a + (b - a) * ease(s);

/** Where everything is, `t` seconds into parcel `index`'s trip. */
function poseOf(index: number, t: number) {
  const row = rowOf(PARCELS[index % PARCELS.length]);
  const laneY = LANE_Y[row];
  const lane = `lane${row}` as Slot;
  const pose = {
    x: PARCEL_START_X,
    y: 0,
    shuttleY: 0,
    slot: "conveyor" as Slot,
    opacity: Math.min(1, t / 0.3),
    reading: false,
    lit: -1,
  };
  if (t < READ_AT) {
    pose.x = lerp(PARCEL_START_X, READER_X, t / T.in);
  } else if (t < READ_DONE) {
    pose.x = READER_X;
    pose.reading = true;
    pose.lit = t > READ_AT + 0.3 ? row : -1;
  } else if (t < SHUTTLE_AT) {
    pose.x = lerp(READER_X, SHUTTLE_X, (t - READ_DONE) / T.toShuttle);
    pose.slot = pose.x < -16 ? "conveyor" : "shuttle";
    pose.lit = row;
  } else if (t < SHIFT_DONE) {
    pose.x = SHUTTLE_X;
    pose.y = pose.shuttleY = lerp(0, laneY, (t - SHUTTLE_AT) / T.shift);
    pose.slot = "shuttle";
    pose.lit = row;
  } else if (t < OUT_DONE) {
    pose.x = lerp(SHUTTLE_X, BIN_CENTRE_X, (t - SHIFT_DONE) / T.out);
    pose.y = pose.shuttleY = laneY;
    pose.slot = pose.x < 16 ? "shuttle" : lane;
    pose.lit = row;
  } else {
    pose.x = BIN_CENTRE_X;
    pose.y = laneY;
    pose.shuttleY = lerp(laneY, 0, (t - OUT_DONE) / T.back);
    pose.slot = lane;
    pose.opacity = 0;
  }
  return pose;
}

type Props = {
  base: React.ReactNode;
  table: React.ReactNode;
  conveyorBack: React.ReactNode;
  postBack: React.ReactNode;
  conveyorFront: React.ReactNode;
  readerTop: React.ReactNode;
  postFront: React.ReactNode;
  shuttleTrack: React.ReactNode;
  shuttle: React.ReactNode;
  lanes: { back: React.ReactNode; front: React.ReactNode }[];
  parcel: React.ReactNode;
};

const LABEL =
  "A parcel sorting desk. Parcels ride a conveyor under a reader, the matching row of the address table at the back lights up, and a shuttle carries each parcel to the lane for its port.";

export function SortingDeskLive(props: Props) {
  const { anchor, say } = useReadout<HTMLDivElement>();
  const visible = useInView(anchor);
  const state = React.useRef({ index: 0, t: 0 });
  const slots = React.useRef<Record<Slot, SVGGElement | null>>({
    conveyor: null,
    shuttle: null,
    lane0: null,
    lane1: null,
    lane2: null,
  });
  const shuttle = React.useRef<SVGGElement>(null);
  const lamps = React.useRef<(SVGGElement | null)[]>([]);
  const lens = React.useRef<SVGPathElement>(null);

  const draw = React.useCallback(() => {
    const { index, t } = state.current;
    const pose = poseOf(index, t);
    for (const slot of SLOTS) {
      const node = slots.current[slot];
      if (!node) continue;
      if (slot === pose.slot) {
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
    lamps.current.forEach((lamp, row) => {
      const solid = lamp?.firstElementChild;
      solid?.toggleAttribute("data-lit", row === pose.lit);
      solid
        ?.querySelector(".iso-edge")
        ?.setAttribute("data-tone", row === pose.lit ? "lit" : "mid");
    });
    lens.current?.setAttribute("data-tone", pose.reading ? "hi" : "lo");
    say(readoutOf(index, t));
  }, [say]);

  const kick = useLoop((dt, calm) => {
    const s = state.current;
    if (calm) {
      // Reduced motion: no tour. Show the parcel at the moment that matters.
      s.t = READ_DONE + 0.01;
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
      className="sorting-desk"
      tabIndex={0}
      role="button"
      aria-label="Send the next parcel through the sorting desk"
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
        {props.table}
        {TABLE_ART.lamps.map((paths, row) => (
          <g
            key={`lamp-${row}`}
            ref={(node) => void (lamps.current[row] = node)}
          >
            <Solid paths={paths} tone="mid" crease="faint" />
          </g>
        ))}
        {props.conveyorBack}
        {props.postBack}
        <g ref={(node) => void (slots.current.conveyor = node)} display="none">
          {props.parcel}
        </g>
        {props.conveyorFront}
        {props.readerTop}
        <path
          ref={lens}
          className="iso-line"
          data-tone="lo"
          d={READER_ART.lens}
        />
        {props.postFront}
        {props.shuttleTrack}
        <g ref={shuttle}>{props.shuttle}</g>
        <g ref={(node) => void (slots.current.shuttle = node)} display="none">
          {props.parcel}
        </g>
        {props.lanes.map((lane, i) => (
          <React.Fragment key={`lane-${i}`}>
            {lane.back}
            <g
              ref={(node) => void (slots.current[`lane${i}` as Slot] = node)}
              display="none"
            >
              {props.parcel}
            </g>
            {lane.front}
          </React.Fragment>
        ))}
      </IsoFigure>
    </div>
  );
}
