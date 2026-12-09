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
  CAMERA_ART,
  CHUTE_ART,
  CONVEYOR_ART,
  DIVERTER_ART,
  GATE_ART,
  HELP_ART,
  PASSPORT_ART,
  SIZER_ART,
  SPUR_ART,
  TRAY_ART,
  TURNSTILE_ART,
} from "./geometry";
import { readoutOf } from "./model";
import { SecurityLaneLive } from "./live";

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

const CONVEYOR_BACK = (
  <g key="conveyor-back">
    {DIVERTER_ART.map((div, i) => (
      <g key={`div-housing-${i}`}>
        <Solid paths={div.housing} tone="lo" crease="faint" />
        <Dots points={[div.screw]} size={0.45} tone="mid" />
      </g>
    ))}
    <Solid paths={CONVEYOR_ART.railBack} tone="mid" crease="faint" />
    <Solid paths={CONVEYOR_ART.bed} tone="mid" crease="faint" />
    <Line d={CONVEYOR_ART.slats} tone="faint" />
  </g>
);

const ARCHES_BACK = (
  <g key="arches-back">
    <Solid paths={CAMERA_ART.postBack} tone="mid" crease="faint" />
    <Solid
      paths={TURNSTILE_ART.postBack}
      tone="mid"
      crease="faint"
      inner={<Line d={TURNSTILE_ART.postBackSeam} tone="faint" />}
    />
    <Solid paths={SIZER_ART.postBack} tone="mid" crease="faint" />
    <Solid paths={SIZER_ART.guideBack} tone="lo" crease="faint" />
    <Solid
      paths={PASSPORT_ART.postBack}
      tone="mid"
      crease="faint"
      inner={<Line d={PASSPORT_ART.postBackSeam} tone="faint" />}
    />
  </g>
);

const GATE_BACK = (
  <g key="gate-back">
    <Solid paths={GATE_ART.backWall} tone="mid" crease="faint" />
    <Solid paths={GATE_ART.floor} tone="mid" crease="faint" />
    <Line d={GATE_ART.floorGroove} tone="lo" />
    <Solid paths={GATE_ART.endWall} tone="mid" crease="faint" />
  </g>
);

const CONVEYOR_FRONT = (
  <g key="conveyor-front">
    {CONVEYOR_ART.frontRails.map((paths, i) => (
      <Solid key={`front-rail-${i}`} paths={paths} tone="mid" crease="faint" />
    ))}
    <Dots points={CONVEYOR_ART.frontScrews} size={0.45} tone="mid" />
  </g>
);

const CAMERA_FRONT = (
  <g key="camera-front">
    <Solid paths={CAMERA_ART.postFront} tone="mid" crease="faint" />
    <Solid
      paths={CAMERA_ART.beam}
      tone="mid"
      crease="faint"
      inner={<Line d={CAMERA_ART.beamSeam} tone="faint" />}
    />
    <Solid paths={CAMERA_ART.body} tone="hi" crease="faint" />
    <Solid paths={CAMERA_ART.lens} tone="lo" crease="faint" />
    <Dots points={CAMERA_ART.beamScrews} size={0.5} tone="mid" />
    <FaceText transform={CAMERA_ART.label} size={5.2} tone="hi" anchor="middle">
      LOG
    </FaceText>
  </g>
);

const TURNSTILE_ARM = (
  <g key="turnstile-arm">
    <Solid paths={TURNSTILE_ART.arm} tone="hi" crease="faint" />
    <Line d={TURNSTILE_ART.armStripe} tone="lo" />
  </g>
);

const TURNSTILE_FRONT = (
  <g key="turnstile-front">
    <Solid
      paths={TURNSTILE_ART.postFront}
      tone="mid"
      crease="faint"
      inner={<Line d={TURNSTILE_ART.postFrontSeam} tone="faint" />}
    />
    <Solid paths={TURNSTILE_ART.beam} tone="mid" crease="faint" />
    <Dots points={TURNSTILE_ART.screws} size={0.5} tone="mid" />
    <FaceText transform={TURNSTILE_ART.label} size={5.2} tone="hi" anchor="middle">
      429
    </FaceText>
  </g>
);

const SIZER_FRONT = (
  <g key="sizer-front">
    <Solid paths={SIZER_ART.guideFront} tone="lo" crease="faint" />
    <Solid paths={SIZER_ART.postFront} tone="mid" crease="faint" />
    <Solid
      paths={SIZER_ART.header}
      tone="mid"
      crease="faint"
      inner={<Line d={SIZER_ART.headerSeam} tone="faint" />}
    />
    <Line d={SIZER_ART.gaugeTicks} tone="lo" />
    <Dots points={SIZER_ART.screws} size={0.5} tone="mid" />
    <FaceText transform={SIZER_ART.label} size={5.2} tone="hi" anchor="middle">
      413
    </FaceText>
  </g>
);

const STAMP_PRESS = (
  <g key="stamp-press">
    <Solid paths={PASSPORT_ART.stampRod} tone="lo" crease="faint" />
    <Solid paths={PASSPORT_ART.stampHead} tone="hi" crease="faint" />
  </g>
);

const PASSPORT_FRONT = (
  <g key="passport-front">
    <Solid
      paths={PASSPORT_ART.postFront}
      tone="mid"
      crease="faint"
      inner={<Line d={PASSPORT_ART.postFrontSeam} tone="faint" />}
    />
    <Solid
      paths={PASSPORT_ART.arch}
      tone="mid"
      crease="faint"
      inner={<Line d={PASSPORT_ART.archSeam} tone="faint" />}
    />
    <Dots points={PASSPORT_ART.screws} size={0.5} tone="mid" />
    <FaceText transform={PASSPORT_ART.label} size={5.2} tone="hi" anchor="middle">
      401
    </FaceText>
  </g>
);

const GATE_FRONT = (
  <g key="gate-front">
    <Solid paths={GATE_ART.frontPost} tone="mid" crease="faint" />
    <Solid
      paths={GATE_ART.canopy}
      tone="mid"
      crease="faint"
      inner={<Line d={GATE_ART.canopySeam} tone="faint" />}
    />
    <Line d={GATE_ART.canopyGroove} tone="lo" />
    <Dots points={GATE_ART.screws} size={0.5} tone="mid" />
    <FaceText transform={GATE_ART.sign} size={7.5} tone="hi" anchor="middle">
      200
    </FaceText>
  </g>
);

const SPURS = (
  <g key="spurs">
    {SPUR_ART.map((spur, i) => (
      <g key={`spur-${i}`}>
        <Solid paths={spur.bed} tone="mid" crease="faint" />
        <Line d={spur.slats} tone="faint" />
        <Solid paths={spur.curbRight} tone="lo" crease="faint" />
      </g>
    ))}
  </g>
);

const CHUTE_BACK = (
  <g key="chute-back">
    {CHUTE_ART.backRails.map((paths, i) => (
      <Solid key={`chute-back-${i}`} paths={paths} tone="mid" crease="faint" />
    ))}
    <Solid paths={CHUTE_ART.bed} tone="mid" crease="faint" />
    <Line d={CHUTE_ART.slats} tone="faint" />
  </g>
);

const HELP_BACK = (
  <g key="help-back">
    <Solid paths={HELP_ART.backWall} tone="mid" crease="faint" />
    <Solid paths={HELP_ART.floor} tone="mid" crease="faint" />
    <Line d={HELP_ART.floorGroove} tone="lo" />
    <Solid paths={HELP_ART.endWall} tone="mid" crease="faint" />
  </g>
);

const CHUTE_FRONT = (
  <g key="chute-front">
    <Solid paths={CHUTE_ART.frontRail} tone="mid" crease="faint" />
    <Dots points={CHUTE_ART.frontScrews} size={0.45} tone="mid" />
  </g>
);

const HELP_FRONT = (
  <g key="help-front">
    <Solid
      paths={HELP_ART.counter}
      tone="mid"
      crease="faint"
      inner={<Line d={HELP_ART.counterSeam} tone="faint" />}
    />
    <Dots points={HELP_ART.screws} size={0.5} tone="mid" />
    <FaceText transform={HELP_ART.sign} size={6.5} tone="hi" anchor="middle">
      ERR
    </FaceText>
  </g>
);

const TRAY = (
  <g key="tray">
    <path className="iso-halo" d={TRAY_ART.halo} />
    <Solid paths={TRAY_ART.base} tone="mid" crease="faint" />
    <Solid paths={TRAY_ART.bag} tone="hi" crease="faint" />
    <Line d={TRAY_ART.strap} tone="mid" />
    <Line d={TRAY_ART.stampMark} tone="lo" />
  </g>
);

/** Lesson 5 analogy: an airport security lane as a middleware pipeline. */
export function Figure() {
  return (
    <Plate
      fig="Fig 5"
      title="An airport security lane as a middleware pipeline"
      hint="Click or press Enter for the next tray"
      readout={readoutOf(0, 0)}
      keys={[
        { mark: "raised", label: "A tray: one HTTP request (req)" },
        { mark: "lit", label: "Active checkpoint or response lamp" },
      ]}
      caption="Every tray rides the belt through four checkpoints in order: camera (logger), turnstile (rate limiter), bag sizer (body parser), and passport booth (auth). A valid tray gets stamped with req.user and reaches the boarding gate (200). Any rejected tray (429, 413, or 401) is diverted onto the front chute to one shared help desk."
    >
      <SecurityLaneLive
        base={BASE}
        conveyorBack={CONVEYOR_BACK}
        archesBack={ARCHES_BACK}
        gateBack={GATE_BACK}
        conveyorFront={CONVEYOR_FRONT}
        cameraFront={CAMERA_FRONT}
        turnstileArm={TURNSTILE_ARM}
        turnstileFront={TURNSTILE_FRONT}
        sizerFront={SIZER_FRONT}
        stampPress={STAMP_PRESS}
        passportFront={PASSPORT_FRONT}
        gateFront={GATE_FRONT}
        spurs={SPURS}
        chuteBack={CHUTE_BACK}
        helpBack={HELP_BACK}
        chuteFront={CHUTE_FRONT}
        helpFront={HELP_FRONT}
        tray={TRAY}
      />
    </Plate>
  );
}
