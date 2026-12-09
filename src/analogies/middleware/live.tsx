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
  BELT_Y,
  CAMERA_ART,
  CHUTE_Y,
  DIVERTER_ART,
  GATE_ART,
  GATE_BAY_X,
  HEIGHT,
  HELP_ART,
  HELP_DESK_X,
  P,
  PASSPORT_ART,
  SIZER_ART,
  SPUR_PASSPORT_X,
  SPUR_TURNSTILE_X,
  TRAY_START_X,
  TURNSTILE_ART,
  WIDTH,
  X_CAMERA,
  X_PASSPORT,
  X_SIZER,
  X_TURNSTILE,
} from "./geometry";
import { readoutOf, timelineOf, trayAt } from "./model";

type Slot = "belt" | "spur" | "chute";
const SLOTS: Slot[] = ["belt", "spur", "chute"];

// Lamp order: 0 camera, 1 turnstile, 2 sizer, 3 passport, 4 boarding gate, 5 help desk.
const LAMP_PATHS = [
  CAMERA_ART.lamp,
  TURNSTILE_ART.lamp,
  SIZER_ART.lamp,
  PASSPORT_ART.lamp,
  GATE_ART.lamp,
  HELP_ART.lamp,
];

const ease = (s: number) => {
  const c = Math.min(1, Math.max(0, s));
  return c * c * (3 - 2 * c);
};
const lerp = (a: number, b: number, s: number) => a + (b - a) * ease(s);

interface Pose {
  x: number;
  y: number;
  slot: Slot;
  opacity: number;
  armLift: number;
  stampDrop: number;
  diverterPush: [number, number, number];
  lit: boolean[];
}

function poseOf(index: number, t: number): Pose {
  const tray = trayAt(index);
  const tl = timelineOf(tray.outcome);

  const pose: Pose = {
    x: TRAY_START_X,
    y: BELT_Y,
    slot: "belt",
    opacity: Math.min(1, t / 0.25),
    armLift: 0,
    stampDrop: 0,
    diverterPush: [0, 0, 0],
    lit: [false, false, false, false, false, false],
  };

  if (t >= tl.holdEnd) {
    pose.opacity = Math.max(0, 1 - (t - tl.holdEnd) / 0.25);
  }

  // Stage 1: Approach & Camera Tower (Logger)
  if (t < tl.logStart) {
    pose.x = lerp(TRAY_START_X, X_CAMERA, t / tl.logStart);
    return pose;
  }
  if (t < tl.logEnd) {
    pose.x = X_CAMERA;
    pose.lit[0] = true;
    return pose;
  }

  // Branch A: Rate-limited burst (429 at Turnstile)
  if (tray.outcome === "rate-limit") {
    if (t < tl.turnStart) {
      pose.x = lerp(
        X_CAMERA,
        SPUR_TURNSTILE_X,
        (t - tl.logEnd) / (tl.turnStart - tl.logEnd),
      );
      return pose;
    }
    if (t < tl.divertStart) {
      pose.x = SPUR_TURNSTILE_X;
      pose.lit[1] = true;
      return pose;
    }
    if (t < tl.spurEnd) {
      const s = (t - tl.divertStart) / (tl.spurEnd - tl.divertStart);
      pose.x = SPUR_TURNSTILE_X;
      pose.y = lerp(BELT_Y, CHUTE_Y, s);
      pose.slot = s > 0.12 ? "spur" : "belt";
      pose.diverterPush[0] = s < 0.5 ? lerp(0, 22, s / 0.5) : lerp(22, 0, (s - 0.5) / 0.5);
      pose.lit[1] = true;
      return pose;
    }
    if (t < tl.arrive) {
      const s = (t - tl.spurEnd) / (tl.arrive - tl.spurEnd);
      pose.x = lerp(SPUR_TURNSTILE_X, HELP_DESK_X, s);
      pose.y = CHUTE_Y;
      pose.slot = "chute";
      return pose;
    }
    pose.x = HELP_DESK_X;
    pose.y = CHUTE_Y;
    pose.slot = "chute";
    pose.lit[5] = true;
    return pose;
  }

  // Stage 2: Turnstile Gate (open for non-burst trays)
  if (t < tl.turnStart) {
    const s = (t - tl.logEnd) / (tl.turnStart - tl.logEnd);
    pose.x = lerp(X_CAMERA, X_TURNSTILE, s);
    pose.armLift = lerp(0, 15, Math.max(0, (s - 0.4) / 0.6));
    return pose;
  }
  if (t < tl.turnEnd) {
    pose.x = X_TURNSTILE;
    pose.armLift = 15;
    pose.lit[1] = true;
    return pose;
  }

  // Stage 3: Bag-Sizer Frame
  if (t < tl.sizerStart) {
    const s = (t - tl.turnEnd) / (tl.sizerStart - tl.turnEnd);
    pose.x = lerp(X_TURNSTILE, X_SIZER, s);
    pose.armLift = lerp(15, 0, Math.min(1, s / 0.5));
    return pose;
  }
  if (t < tl.sizerEnd) {
    pose.x = X_SIZER;
    pose.lit[2] = true;
    return pose;
  }

  // Branch B: Unauthenticated stranger (401 at Passport Booth)
  if (tray.outcome === "unauth") {
    if (t < tl.passStart) {
      pose.x = lerp(
        X_SIZER,
        SPUR_PASSPORT_X,
        (t - tl.sizerEnd) / (tl.passStart - tl.sizerEnd),
      );
      return pose;
    }
    if (t < tl.divertStart) {
      pose.x = SPUR_PASSPORT_X;
      pose.lit[3] = true;
      return pose;
    }
    if (t < tl.spurEnd) {
      const s = (t - tl.divertStart) / (tl.spurEnd - tl.divertStart);
      pose.x = SPUR_PASSPORT_X;
      pose.y = lerp(BELT_Y, CHUTE_Y, s);
      pose.slot = s > 0.12 ? "spur" : "belt";
      pose.diverterPush[2] = s < 0.5 ? lerp(0, 22, s / 0.5) : lerp(22, 0, (s - 0.5) / 0.5);
      pose.lit[3] = true;
      return pose;
    }
    if (t < tl.arrive) {
      const s = (t - tl.spurEnd) / (tl.arrive - tl.spurEnd);
      pose.x = lerp(SPUR_PASSPORT_X, HELP_DESK_X, s);
      pose.y = CHUTE_Y;
      pose.slot = "chute";
      return pose;
    }
    pose.x = HELP_DESK_X;
    pose.y = CHUTE_Y;
    pose.slot = "chute";
    pose.lit[5] = true;
    return pose;
  }

  // Branch C: Valid passenger (Passport stamp -> Boarding Gate 200)
  if (t < tl.passStart) {
    pose.x = lerp(
      X_SIZER,
      X_PASSPORT,
      (t - tl.sizerEnd) / (tl.passStart - tl.sizerEnd),
    );
    return pose;
  }
  if (t < tl.passEnd) {
    const s = (t - tl.passStart) / (tl.passEnd - tl.passStart);
    pose.x = X_PASSPORT;
    pose.stampDrop = s < 0.5 ? lerp(0, 10.5, s / 0.5) : lerp(10.5, 0, (s - 0.5) / 0.5);
    pose.lit[3] = true;
    return pose;
  }
  if (t < tl.arrive) {
    pose.x = lerp(
      X_PASSPORT,
      GATE_BAY_X,
      (t - tl.passEnd) / (tl.arrive - tl.passEnd),
    );
    return pose;
  }
  pose.x = GATE_BAY_X;
  pose.lit[4] = true;
  return pose;
}

type Props = {
  base: React.ReactNode;
  conveyorBack: React.ReactNode;
  archesBack: React.ReactNode;
  gateBack: React.ReactNode;
  conveyorFront: React.ReactNode;
  cameraFront: React.ReactNode;
  turnstileArm: React.ReactNode;
  turnstileFront: React.ReactNode;
  sizerFront: React.ReactNode;
  stampPress: React.ReactNode;
  passportFront: React.ReactNode;
  gateFront: React.ReactNode;
  spurs: React.ReactNode;
  chuteBack: React.ReactNode;
  helpBack: React.ReactNode;
  chuteFront: React.ReactNode;
  helpFront: React.ReactNode;
  tray: React.ReactNode;
};

const LABEL =
  "An airport security lane representing an Express middleware pipeline. Traveler trays ride a conveyor through four checkpoints: camera logger, rate-limit turnstile, bag-sizer body parser, and passport auth booth. Valid trays reach the boarding gate (200); rejected trays divert onto a front side chute to one shared help desk (429 or 401).";

export function SecurityLaneLive(props: Props) {
  const { anchor, say } = useReadout<HTMLDivElement>();
  const visible = useInView(anchor);
  const state = React.useRef({ index: 0, t: 0 });
  const slots = React.useRef<Record<Slot, SVGGElement | null>>({
    belt: null,
    spur: null,
    chute: null,
  });
  const turnstileArm = React.useRef<SVGGElement>(null);
  const stampPress = React.useRef<SVGGElement>(null);
  const diverters = React.useRef<(SVGGElement | null)[]>([null, null, null]);
  const lamps = React.useRef<(SVGGElement | null)[]>([
    null,
    null,
    null,
    null,
    null,
    null,
  ]);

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

    turnstileArm.current?.setAttribute(
      "transform",
      translateAlong(P, [0, 0, pose.armLift]),
    );
    stampPress.current?.setAttribute(
      "transform",
      translateAlong(P, [0, 0, -pose.stampDrop]),
    );

    diverters.current.forEach((node, i) => {
      node?.setAttribute(
        "transform",
        translateAlong(P, [0, pose.diverterPush[i], 0]),
      );
    });

    lamps.current.forEach((lamp, i) => {
      const solid = lamp?.firstElementChild;
      const isLit = pose.lit[i];
      solid?.toggleAttribute("data-lit", isLit);
      solid
        ?.querySelector(".iso-edge")
        ?.setAttribute("data-tone", isLit ? "lit" : "mid");
    });

    say(readoutOf(index, t));
  }, [say]);

  const kick = useLoop((dt, calm) => {
    const s = state.current;
    const tl = timelineOf(trayAt(s.index).outcome);
    if (calm) {
      s.t = tl.stillAt;
      draw();
      return false;
    }
    s.t += dt;
    if (s.t >= tl.cycle) {
      s.t -= tl.cycle;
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
      className="security-lane"
      tabIndex={0}
      role="button"
      aria-label="Send the next traveler tray through the security lane"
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
        {props.conveyorBack}
        {DIVERTER_ART.map((div, i) => (
          <g
            key={`diverter-${i}`}
            ref={(node) => {
              diverters.current[i] = node;
            }}
          >
            <Solid paths={div.paddle} tone="hi" crease="faint" />
          </g>
        ))}
        {props.archesBack}
        {props.gateBack}
        <g
          ref={(node) => {
            slots.current.belt = node;
          }}
          display="none"
        >
          {props.tray}
        </g>
        {props.conveyorFront}
        {props.cameraFront}
        <g
          ref={(node) => {
            lamps.current[0] = node;
          }}
        >
          <Solid paths={LAMP_PATHS[0]} tone="mid" crease="faint" />
        </g>
        <g ref={turnstileArm}>{props.turnstileArm}</g>
        {props.turnstileFront}
        <g
          ref={(node) => {
            lamps.current[1] = node;
          }}
        >
          <Solid paths={LAMP_PATHS[1]} tone="mid" crease="faint" />
        </g>
        {props.sizerFront}
        <g
          ref={(node) => {
            lamps.current[2] = node;
          }}
        >
          <Solid paths={LAMP_PATHS[2]} tone="mid" crease="faint" />
        </g>
        <g ref={stampPress}>{props.stampPress}</g>
        {props.passportFront}
        <g
          ref={(node) => {
            lamps.current[3] = node;
          }}
        >
          <Solid paths={LAMP_PATHS[3]} tone="mid" crease="faint" />
        </g>
        {props.gateFront}
        <g
          ref={(node) => {
            lamps.current[4] = node;
          }}
        >
          <Solid paths={LAMP_PATHS[4]} tone="mid" crease="faint" />
        </g>
        {props.spurs}
        <g
          ref={(node) => {
            slots.current.spur = node;
          }}
          display="none"
        >
          {props.tray}
        </g>
        {props.chuteBack}
        {props.helpBack}
        <g
          ref={(node) => {
            slots.current.chute = node;
          }}
          display="none"
        >
          {props.tray}
        </g>
        {props.chuteFront}
        {props.helpFront}
        <g
          ref={(node) => {
            lamps.current[5] = node;
          }}
        >
          <Solid paths={LAMP_PATHS[5]} tone="mid" crease="faint" />
        </g>
      </IsoFigure>
    </div>
  );
}
