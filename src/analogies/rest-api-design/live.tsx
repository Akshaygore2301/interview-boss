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
  CARRIAGE_HOME_X,
  CARRIAGE_WINDOW_X,
  HEIGHT,
  MENU_ART,
  P,
  STAMP_STROKE,
  STAMP_X,
  TOWER_ART,
  WIDTH,
} from "./geometry";
import {
  BACK_DONE,
  CYCLE,
  METHODS,
  SERVE_DONE,
  STAMP_AT,
  STAMP_DONE,
  T,
  WINDOW_AT,
  methodIndex,
  orderAt,
  readoutOf,
  resourceIndex,
  statusIndex,
} from "./model";

const ease = (s: number) => {
  const c = Math.min(1, Math.max(0, s));
  return c * c * (3 - 2 * c);
};

const lerp = (a: number, b: number, s: number) => a + (b - a) * ease(s);

function poseOf(index: number, t: number) {
  const order = orderAt(index);
  const mIdx = methodIndex(order.method);
  const rIdx = resourceIndex(order.resource);
  const sIdx = statusIndex(order.status);
  const stampX = STAMP_X[mIdx];

  let carriageX = CARRIAGE_HOME_X;
  let stroke = 0;
  let menuLit = -1;
  let statusLit = -1;
  let ticketLit = false;
  let bowls = order.bowlsBefore;

  if (t < STAMP_AT) {
    carriageX = lerp(CARRIAGE_HOME_X, stampX, t / T.toStamp);
  } else if (t < STAMP_DONE) {
    carriageX = stampX;
    const u = (t - STAMP_AT) / T.stamp;
    stroke = STAMP_STROKE * Math.sin(Math.min(1, Math.max(0, u)) * Math.PI);
    menuLit = u > 0.25 ? rIdx : -1;
  } else if (t < WINDOW_AT) {
    carriageX = lerp(stampX, CARRIAGE_WINDOW_X, (t - STAMP_DONE) / T.toWindow);
    menuLit = rIdx;
  } else if (t < SERVE_DONE) {
    carriageX = CARRIAGE_WINDOW_X;
    menuLit = rIdx;
    const u = (t - WINDOW_AT) / T.serve;
    if (u > 0.25) {
      statusLit = sIdx;
      ticketLit = true;
      bowls = order.bowlsAfter;
    }
  } else if (t < BACK_DONE) {
    carriageX = lerp(
      CARRIAGE_WINDOW_X,
      CARRIAGE_HOME_X,
      (t - SERVE_DONE) / T.back,
    );
    menuLit = rIdx;
    statusLit = sIdx;
    ticketLit = true;
    bowls = order.bowlsAfter;
  } else {
    carriageX = CARRIAGE_HOME_X;
    menuLit = rIdx;
    statusLit = sIdx;
    ticketLit = true;
    bowls = order.bowlsAfter;
  }

  return {
    carriageX,
    activeMethod: mIdx,
    stroke,
    menuLit,
    statusLit,
    ticketLit,
    bowls,
  };
}

function setLampLit(group: SVGGElement | null, lit: boolean) {
  const solid = group?.firstElementChild;
  solid?.toggleAttribute("data-lit", lit);
  solid
    ?.querySelector(".iso-edge")
    ?.setAttribute("data-tone", lit ? "lit" : "mid");
}

type PlungerNodes = {
  lower: React.ReactNode;
  upper: React.ReactNode;
};

type Props = {
  base: React.ReactNode;
  menu: React.ReactNode;
  tower: React.ReactNode;
  passBack: React.ReactNode;
  stampBackPosts: React.ReactNode;
  windowBackPost: React.ReactNode;
  carriage: React.ReactNode;
  plungers: PlungerNodes[];
  stampBridge: React.ReactNode;
  stampFrontPosts: React.ReactNode;
  passFront: React.ReactNode;
  windowFront: React.ReactNode;
  trayBack: React.ReactNode;
  bowls: React.ReactNode[];
  trayFront: React.ReactNode;
};

const LABEL =
  "A kitchen pass acting as a REST API. A menu board at the back lists resources, four method stamps press onto an order ticket on a sliding pass rail, a status semaphore tower lights the reply code, and a serving tray shows how GET, POST, and DELETE change state.";

export function KitchenPassLive(props: Props) {
  const { anchor, say } = useReadout<HTMLDivElement>();
  const visible = useInView(anchor);
  const state = React.useRef({ index: 0, t: 0 });

  const menuLamps = React.useRef<(SVGGElement | null)[]>([]);
  const statusLamps = React.useRef<(SVGGElement | null)[]>([]);
  const carriageRef = React.useRef<SVGGElement>(null);
  const plungerLowers = React.useRef<(SVGGElement | null)[]>([]);
  const plungerUppers = React.useRef<(SVGGElement | null)[]>([]);
  const bowlRefs = React.useRef<(SVGGElement | null)[]>([]);

  const draw = React.useCallback(() => {
    const { index, t } = state.current;
    const pose = poseOf(index, t);

    menuLamps.current.forEach((lamp, i) => {
      setLampLit(lamp, i === pose.menuLit);
    });

    statusLamps.current.forEach((lamp, i) => {
      setLampLit(lamp, i === pose.statusLit);
    });

    if (carriageRef.current) {
      carriageRef.current.setAttribute(
        "transform",
        translateAlong(P, [pose.carriageX, 0, 0]),
      );
      const ticketSolid = carriageRef.current.querySelector(".rest-ticket");
      ticketSolid?.toggleAttribute("data-lit", pose.ticketLit);
      ticketSolid
        ?.querySelector(".iso-edge")
        ?.setAttribute("data-tone", pose.ticketLit ? "lit" : "hi");
    }

    for (let i = 0; i < METHODS.length; i++) {
      const dz = i === pose.activeMethod ? -pose.stroke : 0;
      const tr = translateAlong(P, [0, 0, dz]);
      plungerLowers.current[i]?.setAttribute("transform", tr);
      const upper = plungerUppers.current[i];
      if (upper) {
        upper.setAttribute("transform", tr);
        const capSolid = upper.querySelector(".rest-stamp-cap");
        const isActive = i === pose.activeMethod && pose.stroke > 0.2;
        capSolid?.toggleAttribute("data-lit", isActive);
        capSolid
          ?.querySelector(".iso-edge")
          ?.setAttribute("data-tone", isActive ? "lit" : "hi");
      }
    }

    bowlRefs.current.forEach((node, i) => {
      if (!node) return;
      if (i < pose.bowls) {
        node.removeAttribute("display");
      } else {
        node.setAttribute("display", "none");
      }
    });

    say(readoutOf(index, t));
  }, [say]);

  const kick = useLoop((dt, calm) => {
    const s = state.current;
    if (calm) {
      s.t = SERVE_DONE + 0.05;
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
      className="kitchen-pass"
      tabIndex={0}
      role="button"
      aria-label="Send the next order across the kitchen pass"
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
        {props.menu}
        {MENU_ART.lamps.map((paths, i) => (
          <g
            key={`menu-lamp-${i}`}
            ref={(node) => {
              menuLamps.current[i] = node;
            }}
          >
            <Solid paths={paths} tone="mid" crease="faint" />
          </g>
        ))}
        {props.tower}
        {TOWER_ART.lamps.map((paths, i) => (
          <g
            key={`status-lamp-${i}`}
            ref={(node) => {
              statusLamps.current[i] = node;
            }}
          >
            <Solid paths={paths} tone="mid" crease="faint" />
          </g>
        ))}
        {props.passBack}
        {props.stampBackPosts}
        {props.windowBackPost}
        <g ref={carriageRef}>{props.carriage}</g>
        {props.plungers.map((plunger, i) => (
          <g
            key={`plunger-lower-${i}`}
            ref={(node) => {
              plungerLowers.current[i] = node;
            }}
          >
            {plunger.lower}
          </g>
        ))}
        {props.stampBridge}
        {props.plungers.map((plunger, i) => (
          <g
            key={`plunger-upper-${i}`}
            ref={(node) => {
              plungerUppers.current[i] = node;
            }}
          >
            {plunger.upper}
          </g>
        ))}
        {props.stampFrontPosts}
        {props.passFront}
        {props.windowFront}
        {props.trayBack}
        {props.bowls.map((bowl, i) => (
          <g
            key={`bowl-${i}`}
            display="none"
            ref={(node) => {
              bowlRefs.current[i] = node;
            }}
          >
            {bowl}
          </g>
        ))}
        {props.trayFront}
      </IsoFigure>
    </div>
  );
}
