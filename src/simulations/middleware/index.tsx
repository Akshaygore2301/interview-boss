import { useMemo, useRef, useState } from "react";
import {
  Dots,
  FaceText,
  Line,
  Solid,
} from "@/components/analogy/iso/react/draw";
import {
  iso,
  type LineTone,
  type Point3,
} from "@/components/analogy/iso/iso-kit";
import { BreakItButton, OptionGroup } from "@/components/simulation/controls";
import {
  easeInOut,
  IsoSimulationStage,
  moveGroupTo,
  samplePath3,
  useStageCamera,
  useStepAnimation,
} from "@/components/simulation/IsoSimulationStage";
import { GuidedStage, StepDetails } from "@/components/simulation/GuidedStage";
import {
  SimulationFrame,
  type Focus,
} from "@/components/simulation/SimulationFrame";
import {
  useSimulation,
  type Tone,
} from "@/components/simulation/useSimulation";
import {
  BAY_X,
  buildBenchGeometry,
  CLIENT_X as CLIENT_X_3D,
  CONVEYOR_Y,
  CONVEYOR_Z,
  ERROR_DESK_X,
  ERROR_DESK_Y,
  ERROR_PAD_Z,
  RETURN_Y,
  RETURN_Z,
  STAGE_H,
  STAGE_W,
} from "./geometry";
import styles from "./stage.module.css";
import {
  buildSteps,
  POSITION_X,
  ROW,
  sceneFor,
  type Off,
  type OrderId,
  type Packet,
  type Scene,
  type Scenario,
  type SlotId,
  type State,
  type Who,
} from "./steps";

type Broken = "none" | "auth-after" | "no-next";

const WHO_OPTIONS: { value: Who; label: string }[] = [
  { value: "signed-in", label: "Signed in" },
  { value: "no-token", label: "No token" },
  { value: "too-many", label: "Too many" },
];

const ORDER_OPTIONS: { value: OrderId; label: string }[] = [
  { value: "usual", label: "Usual" },
  { value: "logger-last", label: "Logger last" },
  { value: "limiter-last", label: "Rate limiter last" },
];

const OFF_OPTIONS: { value: Off; label: string }[] = [
  { value: "none", label: "None" },
  { value: "logger", label: "Logger" },
  { value: "limiter", label: "Rate limiter" },
  { value: "parser", label: "Body parser" },
  { value: "auth", label: "Auth" },
];

const BAY_TITLE: Record<SlotId, string> = {
  logger: "LOGGER",
  limiter: "RATE LIMIT",
  parser: "PARSER",
  auth: "AUTH",
  controller: "CONTROLLER",
};

const BAY_SUB: Record<SlotId, string> = {
  logger: "LOG",
  limiter: "100/MIN",
  parser: "JSON",
  auth: "TOKEN",
  controller: "ORDER 7",
};

function nearestBayIndex(px: number): number {
  let best = 0;
  let bestDist = Infinity;
  for (let i = 1; i <= 5; i++) {
    const d = Math.abs(px - POSITION_X[i]);
    if (d < bestDist) {
      bestDist = d;
      best = i - 1;
    }
  }
  return best;
}

function mapRequestPath3(state: State): Point3[] {
  return state.request.path.map(([px, py]) => {
    if (Math.abs(px - POSITION_X[0]) < 20) {
      const x = py === ROW ? CLIENT_X_3D + 16 : CLIENT_X_3D + 24;
      return [x, CONVEYOR_Y, CONVEYOR_Z];
    }
    const bayIdx = nearestBayIndex(px);
    const y = py === ROW ? CONVEYOR_Y + 6 : CONVEYOR_Y;
    return [BAY_X[bayIdx], y, CONVEYOR_Z];
  });
}

function mapResponsePath3(state: State): Point3[] {
  const isError = state.response.tone === "failure";
  const path = state.response.path;
  if (path.length === 0) return [[CLIENT_X_3D, RETURN_Y, RETURN_Z]];

  // Answer step: emerging from responder bay
  if (
    path.length >= 2 &&
    state.rungsBottom.length === 1 &&
    state.rungsBottom[0] > 0
  ) {
    const bayIdx = state.rungsBottom[0] - 1;
    const cx = BAY_X[bayIdx];
    if (isError) {
      return [
        [cx, CONVEYOR_Y + 14, RETURN_Z],
        [cx, RETURN_Y, RETURN_Z],
        [ERROR_DESK_X, RETURN_Y, RETURN_Z],
        [ERROR_DESK_X, ERROR_DESK_Y, ERROR_PAD_Z],
      ];
    }
    return [
      [cx, CONVEYOR_Y + 14, RETURN_Z],
      [cx, RETURN_Y, RETURN_Z],
    ];
  }

  // Return step: travelling back to Client Console
  if (path.length >= 2 && state.rungsBottom.includes(0)) {
    const startBay =
      state.bottom.length > 0
        ? Math.max(...state.bottom) - 1
        : nearestBayIndex(path[0][0]);
    if (isError) {
      return [
        [ERROR_DESK_X, ERROR_DESK_Y, ERROR_PAD_Z],
        [174, ERROR_DESK_Y, ERROR_PAD_Z],
        [158, RETURN_Y, RETURN_Z],
        [CLIENT_X_3D, RETURN_Y, RETURN_Z],
        [CLIENT_X_3D, 66, RETURN_Z],
      ];
    }
    return [
      [BAY_X[startBay], RETURN_Y, RETURN_Z],
      [CLIENT_X_3D, RETURN_Y, RETURN_Z],
      [CLIENT_X_3D, 66, RETURN_Z],
    ];
  }

  // Sitting still
  const last = path[path.length - 1];
  if (last[0] <= POSITION_X[0] + 100) {
    return [[CLIENT_X_3D, 66, RETURN_Z]];
  }
  if (isError) {
    return [[ERROR_DESK_X, ERROR_DESK_Y, ERROR_PAD_Z]];
  }
  return [[BAY_X[nearestBayIndex(last[0])], RETURN_Y, RETURN_Z]];
}

function packetOpacity(
  packet: Packet,
  prevVisible: boolean,
  progress: number,
): { visible: boolean; opacity: number } {
  if (packet.visible) {
    if (prevVisible || packet.fadeAt <= 0) {
      return { visible: true, opacity: 1 };
    }
    if (progress < packet.fadeAt) {
      return { visible: false, opacity: 0 };
    }
    const alpha = Math.min(1, (progress - packet.fadeAt) / 0.12);
    return { visible: true, opacity: alpha };
  }
  if (packet.fadeAt > 0) {
    if (progress >= packet.fadeAt) {
      return { visible: false, opacity: 0 };
    }
    const fadeStart = Math.max(0, packet.fadeAt - 0.08);
    if (progress <= fadeStart) {
      return { visible: true, opacity: 1 };
    }
    const alpha = Math.max(
      0,
      1 - (progress - fadeStart) / (packet.fadeAt - fadeStart),
    );
    return { visible: alpha > 0, opacity: alpha };
  }
  return { visible: false, opacity: 0 };
}

function shortResponseLabel(label: string): string {
  const code = label.slice(0, 3);
  return code === "200" ? "200 OK" : code;
}

function lineToneFor(tone: Tone, fallback: LineTone = "blue"): LineTone {
  if (tone === "failure") return "red";
  if (tone === "success") return "green";
  if (tone === "active") return "blue";
  return fallback;
}

const LABELS: Record<SlotId, string> = {
  logger: "Logger",
  limiter: "Limit",
  parser: "Parser",
  auth: "Auth",
  controller: "Controller",
};

function pipelineView(state: State, scene: Scene) {
  const position = state.rungsTop[0];
  const current = position ? scene.slots[position - 1] : undefined;
  const returning = state.response.visible && !current;
  const stalled =
    state.nodes.logger.outcome?.tone === "failure" && !state.response.visible;
  const focus: Focus = {
    heading: "Which checks will run before the controller?",
    cells: [
      ["Client", scene.client.label],
      ["Request", state.request.label],
      ["Body", "JSON text"],
    ],
  };
  if (current) {
    const node = state.nodes[current];
    focus.heading =
      current === "limiter"
        ? "Rate limiter"
        : current === "parser"
          ? "Body parser"
          : LABELS[current];
    focus.cells = [
      ["Input", state.request.label],
      ["Action", node.detail?.text ?? "Waiting"],
      ["Decision", node.outcome?.text ?? "Waiting"],
    ];
  } else if (stalled) {
    focus.heading = "The request stops at the logger";
    focus.cells = [
      ["Logger", "No next()"],
      ["Controller", "Skipped"],
      ["App", "Still waiting"],
    ];
  } else if (state.response.visible) {
    focus.heading = state.response.label;
    focus.cells = [
      ["Controller", state.nodes.controller.detail?.text ?? "Skipped"],
      ["Response", state.response.label.slice(0, 3)],
      ["App", state.clientNote?.text ?? "Request rejected"],
    ];
  } else if (state.request.visible) {
    const next =
      scene.slots[
        nearestBayIndex(state.request.path[state.request.path.length - 1][0])
      ];
    focus.heading = "The request enters the pipeline";
    focus.cells = [
      ["Client", scene.client.label],
      ["Request", state.request.label],
      ["Next", LABELS[next]],
    ];
  }
  const readings = scene.slots.map((id) => {
    const node = state.nodes[id];
    const skipped = node.outcome && !node.detail;
    let value = node.outcome?.text.replace("sends ", "") ?? "Wait";
    if (id === scene.off) value = "Off";
    else if (skipped) value = "Skipped";
    else if (value === "next()") value = "Next";
    else if (stalled && id === "logger") value = "Stuck";
    return { label: LABELS[id], value, tone: node.outcome?.tone ?? node.tone };
  });
  const rows: [string, string][] = scene.slots.map((id) => {
    const { detail, outcome } = state.nodes[id];
    return [
      LABELS[id],
      id === scene.off
        ? "Turned off"
        : [detail?.text, outcome?.text].filter(Boolean).join(" · ") ||
          "Waiting",
    ];
  });
  rows.push(
    ["Server log", state.log?.text ?? "Nothing written"],
    ["Client", state.clientNote?.text ?? scene.client.sublabel],
  );
  return {
    focus,
    readings,
    rows,
    activity: returning
      ? "Reply to app"
      : stalled
        ? "No response"
        : current
          ? LABELS[current]
          : state.request.visible
            ? "Request in transit"
            : "Order 7",
  };
}

export default function Middleware() {
  const [who, setWho] = useState<Who>("signed-in");
  const [order, setOrder] = useState<OrderId>("usual");
  const [off, setOff] = useState<Off>("none");
  const [broken, setBroken] = useState<Broken>("none");

  const scenario = useMemo<Scenario>(
    () =>
      broken === "none"
        ? { kind: "pipeline", who, order, off }
        : { kind: broken },
    [broken, who, order, off],
  );
  const steps = useMemo(() => buildSteps(scenario), [scenario]);
  const scene = useMemo(() => sceneFor(scenario), [scenario]);
  const sim = useSimulation(steps);
  const { state, move } = sim;

  const view = pipelineView(state, scene);
  const geo = useMemo(() => buildBenchGeometry(), []);
  const reqPuckRef = useRef<SVGGElement>(null);
  const resPuckRef = useRef<SVGGElement>(null);

  const prevStep = steps[Math.max(0, sim.index - 1)];
  const prevReqVisible =
    sim.index === 0 ? false : prevStep.state.request.visible;
  const prevResVisible =
    sim.index === 0 ? false : prevStep.state.response.visible;

  const reqPath3 = useMemo(() => mapRequestPath3(state), [state]);
  const resPath3 = useMemo(() => mapResponsePath3(state), [state]);

  const moveSeconds = typeof move.duration === "number" ? move.duration : 0;
  const { cameraRef, look } = useStageCamera(
    STAGE_W,
    STAGE_H,
    moveSeconds === 0,
    8,
  );
  const scenarioKey = broken === "none" ? `${who}:${order}:${off}` : broken;
  const stepKey = `${scenarioKey}:${sim.index}:${sim.speed}:${sim.atStart}`;

  useStepAnimation(stepKey, moveSeconds, (progress) => {
    const [r0, r1] = state.request.span;
    const reqU =
      r1 > r0 ? Math.min(1, Math.max(0, (progress - r0) / (r1 - r0))) : 1;
    const reqPos = samplePath3(reqPath3, easeInOut(reqU));
    const reqVis = packetOpacity(state.request, prevReqVisible, progress);
    moveGroupTo(
      reqPuckRef.current,
      geo.requestPuck.origin,
      reqPos,
      geo.P,
      reqVis.visible,
      reqVis.opacity,
    );

    const [s0, s1] = state.response.span;
    const resU =
      s1 > s0 ? Math.min(1, Math.max(0, (progress - s0) / (s1 - s0))) : 1;
    const resPos = samplePath3(resPath3, easeInOut(resU));
    const resVis = packetOpacity(state.response, prevResVisible, progress);
    if (sim.atStart) {
      look(null);
    } else {
      const returning = state.response.visible && progress >= s0;
      const [x, y] = iso(returning ? resPos : reqPos, geo.P);
      look([x, y - (returning ? 12 : 35)], 3);
    }
    moveGroupTo(
      resPuckRef.current,
      geo.responsePuck.origin,
      resPos,
      geo.P,
      resVis.visible,
      resVis.opacity,
    );
  });

  const pipeline = broken === "none";

  // Picking any option leaves a "Break it" scenario.
  const choose =
    <T,>(set: (value: T) => void) =>
    (value: T | "") => {
      if (value === "") return;
      set(value);
      setBroken("none");
    };

  const toggle = (next: Exclude<Broken, "none">) =>
    setBroken((current) => (current === next ? "none" : next));

  const isErrorActive =
    state.response.visible && state.response.tone === "failure";
  const errorDeskTone: Tone = isErrorActive ? "failure" : "neutral";
  const errorCode = state.response.label.slice(0, 3);
  const answeringBayIdx =
    isErrorActive && state.rungsBottom.length === 1 && state.rungsBottom[0] > 0
      ? state.rungsBottom[0] - 1
      : -1;
  const returningFromError = isErrorActive && state.rungsBottom.includes(0);

  const forwardTone: LineTone =
    state.request.tone === "failure" ? "red" : "blue";
  const returnTone: LineTone =
    isErrorActive || state.clientTone === "failure" ? "red" : "green";

  return (
    <SimulationFrame
      sim={sim}
      focus={(i) => pipelineView(steps[i].state, scene).focus}
      chapter={state.response.visible ? "Response" : "Pipeline"}
      detailsLabel="Middleware decisions and server log"
      panel={<StepDetails rows={view.rows} />}
      title="Send a request through the middleware"
      options={
        <>
          {/* During a "Break it" scenario nothing is selected here. */}
          <OptionGroup<Who | "">
            label="Request"
            value={pipeline ? who : ""}
            options={WHO_OPTIONS}
            onChange={choose(setWho)}
          />
          <OptionGroup<OrderId | "">
            label="Order"
            value={pipeline ? order : ""}
            options={ORDER_OPTIONS}
            onChange={choose(setOrder)}
          />
          <OptionGroup<Off | "">
            label="Turn off"
            value={pipeline ? off : ""}
            options={OFF_OPTIONS}
            onChange={choose(setOff)}
          />
        </>
      }
      breakIt={
        <>
          <BreakItButton
            active={broken === "auth-after"}
            onClick={() => toggle("auth-after")}
          >
            Auth after the controller
          </BreakItButton>
          <BreakItButton
            active={broken === "no-next"}
            onClick={() => toggle("no-next")}
          >
            Forget to call next()
          </BreakItButton>
        </>
      }
    >
      <GuidedStage
        request={state.request.label}
        response={
          state.response.visible
            ? errorCode
            : state.clientNote
              ? "No reply"
              : "Waiting"
        }
        activity={view.activity}
        readings={view.readings}
      >
        <IsoSimulationStage
          cameraRef={cameraRef}
          width={STAGE_W}
          height={STAGE_H}
          label="Configurable Express middleware pipeline bench with client console, five modular cartridge bays on a conveyor belt, response return track, and shared error handler desk."
        >
          {/* 1. Heavy beveled bench plinth */}
          <path className="iso-halo" d={geo.base.halo} />
          {geo.base.feet.map((foot, idx) => (
            <g key={`foot-${idx}`}>
              {foot.map((cyl, j) => (
                <Solid key={j} paths={cyl} tone="mid" crease="faint" />
              ))}
            </g>
          ))}
          <Solid paths={geo.base.slab} tone="hi" crease="lo" />
          <Line d={geo.base.groove} tone="faint" />
          <Line d={geo.base.screwRings} tone="lo" />
          <Dots points={geo.base.screws} size={0.8} tone="mid" />

          {/* Engraved nameplate */}
          <Solid paths={geo.base.label} tone="mid" crease="faint" />
          <Line d={geo.base.labelLine} tone="faint" />
          <Line d={geo.base.labelRule} tone="lo" />
          <Dots points={geo.base.labelScrews} size={0.6} tone="mid" />

          <FaceText transform={geo.benchTitleTransform} size={4.6} tone="mid">
            EXPRESS PIPELINE BENCH
          </FaceText>

          {/* 2. Server Log telemetry plate */}
          <Solid paths={geo.logPlate.plate} tone="mid" crease="faint" />
          <Line d={geo.logPlate.screen} tone="lo" />
          <FaceText
            transform={geo.logPlate.titleTransform}
            size={4.0}
            tone="mid"
          >
            SERVER LOG
          </FaceText>
          {/* 3. Conveyor bed, return bed, tracks, drop chutes, and error ramps */}
          <Solid paths={geo.conveyorBed} tone="mid" crease="faint" />
          {geo.rollers.map((roller, idx) => (
            <Solid
              key={`roller-${idx}`}
              paths={roller}
              tone="lo"
              crease="faint"
            />
          ))}
          <Line d={geo.conveyorTrack.ties} tone="faint" />
          <Line d={geo.conveyorTrack.railA} tone="lo" />
          <Line d={geo.conveyorTrack.railB} tone="lo" />
          <Line
            d={geo.clientLaunchRail}
            tone={state.rungsTop.includes(0) ? forwardTone : "lo"}
          />

          {/* Active forward conveyor highlights */}
          {geo.conveyorSegments.map((d, idx) => {
            const active = state.top.includes(idx + 1);
            return active ? (
              <Line key={`fwd-${idx}`} d={d} tone={forwardTone} flow />
            ) : null;
          })}

          {/* Main response return track */}
          <Solid paths={geo.returnBed} tone="mid" crease="faint" />
          <Line d={geo.returnTrack.ties} tone="faint" />
          <Line d={geo.returnTrack.railA} tone="lo" />
          <Line d={geo.returnTrack.railB} tone="lo" />
          <Line
            d={geo.clientIntakeRail}
            tone={state.rungsBottom.includes(0) ? returnTone : "lo"}
          />

          {geo.returnSegments.map((d, idx) => {
            const active = state.bottom.includes(idx + 1) && !isErrorActive;
            return active ? (
              <Line key={`ret-${idx}`} d={d} tone={returnTone} flow />
            ) : null;
          })}

          {/* Bay base plates, bay numbers, and drop rails */}
          {geo.bays.map((bay) => {
            const slotId = scene.slots[bay.index];
            const isOff = scene.off === slotId;
            const dropActive = state.rungsBottom.includes(bay.index + 1);
            return (
              <g key={`bay-base-${bay.index}`}>
                <Solid paths={bay.pad} tone="mid" crease="faint" />
                <Line d={bay.padGroove} tone="faint" />
                {isOff ? <Line d={bay.bypassLine} tone="mid" dashed /> : null}
                <Line
                  d={bay.dropRail}
                  tone={
                    dropActive ? (isErrorActive ? "red" : "green") : "faint"
                  }
                />
                <FaceText transform={bay.bayNumTransform} size={3.6} tone="lo">
                  {`0${bay.index + 1}`}
                </FaceText>
              </g>
            );
          })}

          {/* Side error return chute ramps */}
          <Line
            d={geo.errorDesk.inRamp}
            tone={answeringBayIdx >= 0 ? "red" : "lo"}
          />
          <Line
            d={geo.errorDesk.outRamp}
            tone={returningFromError ? "red" : "lo"}
          />
          {answeringBayIdx >= 0 ? (
            <Line d={geo.errorChuteToDesk[answeringBayIdx]} tone="red" flow />
          ) : null}
          {returningFromError ? (
            <Line d={geo.errorChuteFromDesk} tone="red" flow />
          ) : null}

          {/* 4. Client Console (left) */}
          <Solid paths={geo.clientPad} tone="mid" crease="faint" />
          <Solid paths={geo.client.body} tone="hi" crease="lo" />
          <Line d={geo.client.seam} tone="faint" />
          <Solid paths={geo.client.cap} tone="hi" crease="lo" />
          <Line d={geo.client.groove} tone="faint" />
          <Line d={geo.client.vents} tone="lo" />
          <Dots points={geo.client.screws} size={0.6} tone="mid" />
          <g className="iso-sim-lamp" data-tone={state.clientTone}>
            <Solid paths={geo.client.lamp} tone="mid" crease="faint" />
          </g>
          <FaceText transform={geo.clientTitleTransform} size={4.4} tone="hi">
            {scene.client.label.toUpperCase()}
          </FaceText>
          <FaceText transform={geo.clientSubTransform} size={3.3} tone="mid">
            {scene.client.sublabel.toUpperCase()}
          </FaceText>

          {/* 5. Back pillars of all 5 bays (behind the forward request puck) */}
          {geo.bays.map((bay) => {
            const slotId = scene.slots[bay.index];
            const isOff = scene.off === slotId;
            return (
              <g
                key={`back-${bay.index}`}
                className={isOff ? "iso-sim-dim" : "iso-sim-live"}
                transform={isOff ? geo.liftedOffset : undefined}
              >
                <Solid paths={bay.backPillar} tone="mid" crease="faint" />
              </g>
            );
          })}

          {/* 6. Moving Request Puck (ref-driven, glides through bay tunnels) */}
          <g ref={reqPuckRef} opacity={0}>
            <path className="iso-halo" d={geo.requestPuck.halo} />
            <g className="iso-sim-puck" data-tone={state.request.tone}>
              <Solid paths={geo.requestPuck.box} tone="hi" crease="lo" />
              <Line
                d={geo.requestPuck.stripe}
                tone={lineToneFor(state.request.tone)}
              />
              <Line d={geo.requestPuck.label} tone="lo" />
            </g>
            <text
              x={geo.P.origin[0]}
              y={geo.P.origin[1] - 18}
              textAnchor="middle"
              className={`iso-sim-text ${styles.note}`}
              data-tone={state.request.tone}
            >
              PATCH
            </text>
          </g>

          {/* 7. Front pedestals & straddling cartridge heads (occlude puck in tunnel) */}
          {geo.bays.map((bay) => {
            const slotId = scene.slots[bay.index];
            const node = state.nodes[slotId];
            const isOff = scene.off === slotId;
            const sub = isOff
              ? "BYPASSED"
              : broken === "no-next" && slotId === "logger"
                ? "NO NEXT()"
                : BAY_SUB[slotId];
            const isLit = node.tone === "active";

            return (
              <g
                key={`front-${bay.index}`}
                className={isOff ? "iso-sim-dim" : "iso-sim-live"}
                transform={isOff ? geo.liftedOffset : undefined}
              >
                <Solid paths={bay.frontPillar} tone="hi" crease="lo" />
                <Solid paths={bay.bridge} tone="hi" crease="lo" lit={isLit} />
                <Line d={bay.bridgeSeam} tone="faint" />
                <Line d={bay.bridgeGroove} tone="faint" />
                <Line d={bay.bridgeVents} tone="lo" />
                <Dots points={bay.screws} size={0.55} tone="mid" />
                <g className="iso-sim-lamp" data-tone={node.tone}>
                  <Solid paths={bay.lamp} tone="mid" crease="faint" />
                </g>
                <FaceText transform={bay.labelTransform} size={4.2} tone="hi">
                  {BAY_TITLE[slotId]}
                </FaceText>
                <FaceText
                  transform={bay.sublabelTransform}
                  size={3.2}
                  tone="mid"
                >
                  {sub}
                </FaceText>
              </g>
            );
          })}

          {/* 8. Shared Error Handler Desk on front side-rail */}
          <Solid paths={geo.errorDesk.pad} tone="mid" crease="faint" />
          <Solid paths={geo.errorDesk.body} tone="hi" crease="lo" />
          <Line d={geo.errorDesk.seam} tone="faint" />
          <Solid
            paths={geo.errorDesk.cap}
            tone="hi"
            crease="lo"
            lit={isErrorActive}
          />
          <Line d={geo.errorDesk.groove} tone="faint" />
          <Line
            d={geo.errorDesk.catchPad}
            tone={isErrorActive ? "red" : "lo"}
          />
          <Dots points={geo.errorDesk.screws} size={0.55} tone="mid" />
          <g className="iso-sim-lamp" data-tone={errorDeskTone}>
            <Solid paths={geo.errorDesk.lamp} tone="mid" crease="faint" />
          </g>
          <FaceText
            transform={geo.errorDesk.titleTransform}
            size={4.0}
            tone="hi"
          >
            ERROR HANDLER
          </FaceText>
          <FaceText
            transform={geo.errorDesk.statusTransform}
            size={3.2}
            tone={isErrorActive ? "hi" : "mid"}
          >
            {isErrorActive ? `CAUGHT ${errorCode}` : "STANDBY"}
          </FaceText>

          {/* 9. Moving Response Puck (ref-driven, glides on return rail / error desk) */}
          <g ref={resPuckRef} opacity={0}>
            <path className="iso-halo" d={geo.responsePuck.halo} />
            <g className="iso-sim-puck" data-tone={state.response.tone}>
              <Solid paths={geo.responsePuck.box} tone="hi" crease="lo" />
              <Line
                d={geo.responsePuck.stripe}
                tone={lineToneFor(state.response.tone, "green")}
              />
              <Line d={geo.responsePuck.label} tone="lo" />
            </g>
            <text
              x={geo.P.origin[0]}
              y={geo.P.origin[1] - 18}
              textAnchor="middle"
              className={`iso-sim-text ${styles.note}`}
              data-tone={state.response.tone}
            >
              {shortResponseLabel(state.response.label)}
            </text>
          </g>
        </IsoSimulationStage>
      </GuidedStage>
    </SimulationFrame>
  );
}
