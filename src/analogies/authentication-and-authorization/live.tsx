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
  CARD_TRAVEL_Y,
  CONDUIT_ART,
  GATE_LIFT_Z,
  HEIGHT,
  LEDGER_ART,
  LEFT_BOLT_RETRACT,
  LEFT_LOCK_ART,
  P,
  PRISM_TRIP_Z,
  RIGHT_BOLT_RETRACT,
  RIGHT_LOCK_ART,
  WIDTH,
  WIRE_Y_END,
  WIRE_Y_START,
} from "./geometry";
import {
  CALM_AT,
  CHECK_AT,
  CYCLE,
  GAP_AT,
  RESULT_AT,
  RETRACT_AT,
  T,
  readoutOf,
  scenarioAt,
} from "./model";

const ease = (s: number) => {
  const c = Math.min(1, Math.max(0, s));
  return c * c * (3 - 2 * c);
};

const lerp = (a: number, b: number, s: number) => a + (b - a) * ease(s);

function setSolidLit(group: SVGGElement | null, lit: boolean) {
  const solid = group?.firstElementChild;
  if (!solid) return;
  solid.toggleAttribute("data-lit", lit);
  solid
    .querySelector(".iso-edge")
    ?.setAttribute("data-tone", lit ? "lit" : "mid");
}

function poseOf(index: number, t: number) {
  const s = scenarioAt(index);
  const isSession = s.bay === "session";
  const isJwt = s.bay === "jwt";
  const opens = s.outcome === "200";

  // Card insertion progress: 0 = retracted out, 1 = seated in reader slot
  let cardIn = 0;
  if (t < CHECK_AT) {
    cardIn = ease(t / T.insert);
  } else if (t < RETRACT_AT) {
    cardIn = 1;
  } else if (t < GAP_AT) {
    cardIn = 1 - ease((t - RETRACT_AT) / T.retract);
  }

  // Check progress (0..1) during CHECK_AT..RESULT_AT
  const checkP =
    t < CHECK_AT ? 0 : t >= RESULT_AT ? 1 : (t - CHECK_AT) / T.check;

  // Bolt retraction progress (0..1)
  let boltOpen = 0;
  if (opens && t >= RESULT_AT && t < RETRACT_AT) {
    boltOpen = ease((t - RESULT_AT) / 0.45);
  } else if (opens && t >= RETRACT_AT && t < GAP_AT) {
    boltOpen = 1 - ease((t - RETRACT_AT) / T.retract);
  }

  // Session bay: wire pulse travels from lock -> ledger -> lock
  let pulseActive = false;
  let pulseDy = 0;
  let ledgerRowLit = false;
  if (isSession && t >= CHECK_AT && t < RESULT_AT) {
    pulseActive = true;
    const wireSpan = WIRE_Y_END - WIRE_Y_START; // negative
    if (checkP < 0.42) {
      pulseDy = lerp(0, wireSpan, checkP / 0.42);
    } else if (checkP < 0.62) {
      pulseDy = wireSpan;
      ledgerRowLit = true;
    } else {
      pulseDy = lerp(wireSpan, 0, (checkP - 0.62) / 0.38);
      ledgerRowLit = true;
    }
  } else if (isSession && t >= RESULT_AT && t < RETRACT_AT) {
    ledgerRowLit = true;
  }

  // JWT bay: offline prism check then role tumbler check
  const prismActive = isJwt && t >= CHECK_AT && t < RETRACT_AT;
  const prismTripped =
    isJwt && Boolean(s.tampered) && checkP > 0.45 && t < RETRACT_AT;
  const authnPassed =
    isJwt && !s.tampered && checkP > 0.48 && t < RETRACT_AT;
  const roleGateLift =
    isJwt && opens && authnPassed
      ? ease(Math.min(1, (t - (CHECK_AT + T.check * 0.55)) / 0.4)) *
        (t >= RETRACT_AT ? 1 - ease((t - RETRACT_AT) / T.retract) : 1)
      : 0;
  const roleBlockedLit =
    isJwt && Boolean(s.roleBlocked) && authnPassed && t >= CHECK_AT + T.check * 0.6;

  return {
    leftCardY: isSession ? CARD_TRAVEL_Y * (1 - cardIn) : CARD_TRAVEL_Y,
    leftBoltX: isSession ? LEFT_BOLT_RETRACT * boltOpen : 0,
    leftLampLit: isSession && t >= RESULT_AT && t < RETRACT_AT,
    pulseActive,
    pulseDy,
    ledgerRowLit,
    revoked: Boolean(s.revoked),
    rightCardY: isJwt ? CARD_TRAVEL_Y * (1 - cardIn) : CARD_TRAVEL_Y,
    rightBoltX: isJwt ? RIGHT_BOLT_RETRACT * boltOpen : 0,
    rightLampLit: isJwt && t >= RESULT_AT && t < RETRACT_AT,
    prismActive,
    prismTripped,
    prismTripZ: prismTripped ? PRISM_TRIP_Z : 0,
    authnPassed,
    roleGateZ: GATE_LIFT_Z * roleGateLift,
    roleBlockedLit,
    tampered: Boolean(s.tampered),
    isStaffDoor: isJwt && s.door === "Staff",
    isRoomDoor: isJwt && s.door === "Room 12",
  };
}

export interface HotelLocksLiveProps {
  base: React.ReactNode;
  ledgerBack: React.ReactNode;
  sealTray: React.ReactNode;
  conduitStatic: React.ReactNode;
  leftLockBack: React.ReactNode;
  leftBolt: React.ReactNode;
  leftLockFront: React.ReactNode;
  leftCard: React.ReactNode;
  leftReaderCap: React.ReactNode;
  rightLockBack: React.ReactNode;
  rightPrismStatic: React.ReactNode;
  rightTumblerStatic: React.ReactNode;
  rightBolt: React.ReactNode;
  rightLockFront: React.ReactNode;
  rightCardBase: React.ReactNode;
  rightCardTamper: React.ReactNode;
  rightReaderCap: React.ReactNode;
}

const LABEL =
  "Two cutaway hotel locks on a bench. On the left, a wired session lock sends a pulse to a front-desk ledger cabinet to check whether the row is active or revoked. On the right, an offline sealed-card lock checks the card seal with an internal prism and checks permissions with a Room 12 or Staff role tumbler.";

export function HotelLocksLive(props: HotelLocksLiveProps) {
  const { anchor, say } = useReadout<HTMLDivElement>();
  const visible = useInView(anchor);
  const state = React.useRef({ index: 0, t: 0 });

  const ledgerLamps = React.useRef<(SVGGElement | null)[]>([]);
  const revokeLatch = React.useRef<SVGGElement>(null);
  const revokeStrike = React.useRef<SVGPathElement>(null);
  const wireLine = React.useRef<SVGPathElement>(null);
  const pulse = React.useRef<SVGGElement>(null);

  const leftBolt = React.useRef<SVGGElement>(null);
  const leftCard = React.useRef<SVGGElement>(null);
  const leftLamp = React.useRef<SVGGElement>(null);

  const prismBody = React.useRef<SVGGElement>(null);
  const prismBeam = React.useRef<SVGPathElement>(null);
  const prismFlag = React.useRef<SVGGElement>(null);
  const roleLink = React.useRef<SVGPathElement>(null);
  const roleGate = React.useRef<SVGGElement>(null);
  const rightBolt = React.useRef<SVGGElement>(null);
  const rightCard = React.useRef<SVGGElement>(null);
  const rightCardTamper = React.useRef<SVGGElement>(null);
  const rightLamp = React.useRef<SVGGElement>(null);
  const doorLampRoom = React.useRef<SVGGElement>(null);
  const doorLampStaff = React.useRef<SVGGElement>(null);

  const draw = React.useCallback(() => {
    const { index, t } = state.current;
    const pose = poseOf(index, t);

    // Ledger row lamp + revoke indicator
    setSolidLit(ledgerLamps.current[0] ?? null, pose.ledgerRowLit);
    setSolidLit(ledgerLamps.current[1] ?? null, false);
    setSolidLit(ledgerLamps.current[2] ?? null, false);
    setSolidLit(revokeLatch.current, pose.revoked);
    if (revokeStrike.current) {
      if (pose.revoked) {
        revokeStrike.current.removeAttribute("display");
        revokeStrike.current.setAttribute(
          "data-tone",
          pose.ledgerRowLit ? "lit" : "hi",
        );
      } else {
        revokeStrike.current.setAttribute("display", "none");
      }
    }

    // Wire conduit + pulse puck
    wireLine.current?.setAttribute(
      "data-tone",
      pose.pulseActive ? "lit" : "lo",
    );
    if (pulse.current) {
      if (pose.pulseActive) {
        pulse.current.removeAttribute("display");
        pulse.current.setAttribute(
          "transform",
          translateAlong(P, [0, pose.pulseDy, 0]),
        );
      } else {
        pulse.current.setAttribute("display", "none");
      }
    }

    // Left session lock
    leftBolt.current?.setAttribute(
      "transform",
      translateAlong(P, [pose.leftBoltX, 0, 0]),
    );
    leftCard.current?.setAttribute(
      "transform",
      translateAlong(P, [0, pose.leftCardY, 0]),
    );
    setSolidLit(leftLamp.current, pose.leftLampLit);

    // Right offline sealed-card lock
    setSolidLit(prismBody.current, pose.prismActive && !pose.prismTripped);
    prismBeam.current?.setAttribute(
      "data-tone",
      pose.prismActive ? "lit" : "faint",
    );
    if (prismFlag.current) {
      prismFlag.current.setAttribute(
        "transform",
        translateAlong(P, [0, 0, pose.prismTripZ]),
      );
      setSolidLit(prismFlag.current, pose.prismTripped);
    }
    roleLink.current?.setAttribute(
      "data-tone",
      pose.authnPassed ? "lit" : "faint",
    );
    if (roleGate.current) {
      roleGate.current.setAttribute(
        "transform",
        translateAlong(P, [0, 0, pose.roleGateZ]),
      );
      setSolidLit(roleGate.current, pose.roleBlockedLit);
    }
    rightBolt.current?.setAttribute(
      "transform",
      translateAlong(P, [pose.rightBoltX, 0, 0]),
    );
    rightCard.current?.setAttribute(
      "transform",
      translateAlong(P, [0, pose.rightCardY, 0]),
    );
    if (rightCardTamper.current) {
      if (pose.tampered) rightCardTamper.current.removeAttribute("display");
      else rightCardTamper.current.setAttribute("display", "none");
    }
    setSolidLit(rightLamp.current, pose.rightLampLit);
    setSolidLit(doorLampRoom.current, pose.isRoomDoor);
    setSolidLit(doorLampStaff.current, pose.isStaffDoor);

    say(readoutOf(index, t));
  }, [say]);

  const kick = useLoop((dt, calm) => {
    const s = state.current;
    if (calm) {
      s.t = CALM_AT;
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
      className="hotel-locks"
      tabIndex={0}
      role="button"
      aria-label="Step to the next key-card tap across the session lock and sealed-card lock"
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

        {/* Back Row: Front-Desk Ledger Cabinet (Left) + Detached Seal Tray (Right) */}
        {props.ledgerBack}
        {LEDGER_ART.lamps.map((paths, row) => (
          <g
            key={`ledger-lamp-${row}`}
            ref={(node) => void (ledgerLamps.current[row] = node)}
          >
            <Solid paths={paths} tone="mid" crease="faint" />
          </g>
        ))}
        <g ref={revokeLatch}>
          <Solid paths={LEDGER_ART.revokeLatch} tone="mid" crease="faint" />
        </g>
        <path
          ref={revokeStrike}
          className="iso-line"
          data-tone="hi"
          d={LEDGER_ART.revokeStrike}
          display="none"
        />

        {props.sealTray}

        {/* Middle Row: Physical Wire Conduit + Traveling Pulse (Left Bay only) */}
        {props.conduitStatic}
        <path
          ref={wireLine}
          className="iso-line"
          data-tone="lo"
          d={CONDUIT_ART.wireLine}
        />
        <g ref={pulse} display="none">
          <path className="iso-halo" d={CONDUIT_ART.pulse.halo} />
          <Solid paths={CONDUIT_ART.pulse.box} tone="hi" crease="faint" lit />
        </g>

        {/* Front-Left: Wired Session Lock Cutaway */}
        {props.leftLockBack}
        <g ref={leftBolt}>{props.leftBolt}</g>
        {props.leftLockFront}
        <g ref={leftCard}>{props.leftCard}</g>
        {props.leftReaderCap}
        <g ref={leftLamp}>
          <Solid paths={LEFT_LOCK_ART.statusLamp} tone="mid" crease="faint" />
        </g>

        {/* Front-Right: Offline Sealed-Card Lock (JWT) Cutaway */}
        {props.rightLockBack}
        <path
          ref={prismBeam}
          className="iso-line"
          data-tone="faint"
          d={RIGHT_LOCK_ART.prismBeam}
        />
        {props.rightPrismStatic}
        <g ref={prismBody}>
          <Solid paths={RIGHT_LOCK_ART.prismBody} tone="mid" crease="faint" />
        </g>
        <Solid paths={RIGHT_LOCK_ART.prismCap} tone="hi" crease="faint" />
        <g ref={prismFlag}>
          <Solid paths={RIGHT_LOCK_ART.prismFlag} tone="mid" crease="faint" />
        </g>

        <path
          ref={roleLink}
          className="iso-line"
          data-tone="faint"
          d={RIGHT_LOCK_ART.roleLink}
        />
        {props.rightTumblerStatic}
        <g ref={roleGate}>
          <Solid paths={RIGHT_LOCK_ART.roleGate} tone="hi" crease="faint" />
        </g>

        <g ref={rightBolt}>{props.rightBolt}</g>
        {props.rightLockFront}
        <g ref={doorLampRoom}>
          <Solid paths={RIGHT_LOCK_ART.doorLampRoom} tone="mid" crease="faint" />
        </g>
        <g ref={doorLampStaff}>
          <Solid
            paths={RIGHT_LOCK_ART.doorLampStaff}
            tone="mid"
            crease="faint"
          />
        </g>

        <g ref={rightCard}>
          {props.rightCardBase}
          <g ref={rightCardTamper} display="none">
            {props.rightCardTamper}
          </g>
        </g>
        {props.rightReaderCap}
        <g ref={rightLamp}>
          <Solid paths={RIGHT_LOCK_ART.statusLamp} tone="mid" crease="faint" />
        </g>
      </IsoFigure>
    </div>
  );
}
