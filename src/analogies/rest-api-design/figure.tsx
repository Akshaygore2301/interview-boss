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
  BOWLS_ART,
  CARRIAGE_ART,
  MENU_ART,
  PASS_ART,
  STAMP_ART,
  TOWER_ART,
  TRAY_ART,
  WINDOW_ART,
} from "./geometry";
import { METHODS, RESOURCES, STATUS_CODES, readoutOf } from "./model";
import { KitchenPassLive } from "./live";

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

const MENU = (
  <g key="menu">
    {MENU_ART.brackets.map((paths, i) => (
      <Solid key={`bracket-${i}`} paths={paths} tone="lo" crease="faint" />
    ))}
    <Solid
      paths={MENU_ART.panel}
      tone="mid"
      crease="faint"
      inner={<Line d={MENU_ART.seam} tone="faint" />}
    />
    <Solid paths={MENU_ART.cap} tone="mid" crease="faint" />
    <Line d={MENU_ART.rows} tone="faint" />
    {RESOURCES.map((resource, row) => (
      <FaceText
        key={resource}
        transform={MENU_ART.rowText[row]}
        size={6.5}
        tone="hi"
      >
        {resource}
      </FaceText>
    ))}
    <Dots points={MENU_ART.screws} size={0.5} tone="mid" />
  </g>
);

const TOWER = (
  <g key="tower">
    <Solid paths={TOWER_ART.plinth} tone="lo" crease="faint" />
    <Solid
      paths={TOWER_ART.body}
      tone="mid"
      crease="faint"
      inner={<Line d={TOWER_ART.seam} tone="faint" />}
    />
    <Solid paths={TOWER_ART.cap} tone="mid" crease="faint" />
    <Line d={TOWER_ART.capGroove} tone="lo" />
    <Dots points={TOWER_ART.capScrews} size={0.5} tone="mid" />
    <Line d={TOWER_ART.rows} tone="faint" />
    {STATUS_CODES.map((code, row) => (
      <FaceText
        key={code}
        transform={TOWER_ART.rowText[row]}
        size={7}
        tone="hi"
      >
        {String(code)}
      </FaceText>
    ))}
    <Dots points={TOWER_ART.faceScrews} size={0.5} tone="mid" />
  </g>
);

const PASS_BACK = (
  <g key="pass-back">
    <Solid paths={PASS_ART.stop} tone="lo" crease="faint" />
    <Solid paths={PASS_ART.railBack} tone="mid" crease="faint" />
    <Solid paths={PASS_ART.bed} tone="mid" crease="faint" />
    <Line d={PASS_ART.slot} tone="lo" />
    <Line d={PASS_ART.slats} tone="faint" />
    <Line d={PASS_ART.minorTicks} tone="lo" />
    <Line d={PASS_ART.majorTicks} tone="mid" />
  </g>
);

const STAMP_BACK_POSTS = (
  <g key="stamp-back-posts">
    {STAMP_ART.backPosts.map((paths, i) => (
      <Solid key={`back-post-${i}`} paths={paths} tone="mid" crease="faint" />
    ))}
  </g>
);

const WINDOW_BACK_POST = (
  <g key="window-back-post">
    <Solid paths={WINDOW_ART.postBack} tone="mid" crease="faint" />
  </g>
);

const CARRIAGE = (
  <g key="carriage">
    <path className="iso-halo" d={CARRIAGE_ART.halo} />
    <Solid paths={CARRIAGE_ART.sled} tone="mid" crease="faint" />
    <Dots points={CARRIAGE_ART.wheels} size={0.45} tone="lo" />
    <Solid
      paths={CARRIAGE_ART.ticket}
      tone="hi"
      crease="faint"
      className="rest-ticket"
    />
    <Line d={CARRIAGE_ART.ticketFrame} tone="lo" />
    <Line d={CARRIAGE_ART.ticketRules} tone="lo" free />
  </g>
);

const PLUNGERS = STAMP_ART.plungers.map((plunger, i) => ({
  lower: (
    <g key={`lower-${i}`}>
      <Solid paths={plunger.head} tone="hi" crease="faint" />
      <Solid paths={plunger.lowerRod} tone="mid" crease="faint" />
    </g>
  ),
  upper: (
    <g key={`upper-${i}`}>
      <Solid paths={plunger.upperRod} tone="mid" crease="faint" />
      <Solid
        paths={plunger.cap}
        tone="hi"
        crease="faint"
        className="rest-stamp-cap"
        inner={<Line d={plunger.capKnurl} tone="lo" />}
      />
      <Line d={plunger.capRing} tone="lo" />
    </g>
  ),
}));

const STAMP_BRIDGE = (
  <g key="stamp-bridge">
    {STAMP_ART.yokes.map((paths, i) => (
      <Solid key={`yoke-${i}`} paths={paths} tone="mid" crease="faint" />
    ))}
    <Solid paths={STAMP_ART.bridge} tone="mid" crease="faint" />
    <Line d={STAMP_ART.bridgeGroove} tone="faint" />
    <Dots points={STAMP_ART.bridgeScrews} size={0.5} tone="mid" />
    {STAMP_ART.bushings.map((paths, i) => (
      <Solid key={`bushing-${i}`} paths={paths} tone="lo" crease="faint" />
    ))}
    {METHODS.map((method, i) => (
      <FaceText
        key={method}
        transform={STAMP_ART.labels[i]}
        size={4.4}
        tone="hi"
        anchor="middle"
      >
        {method}
      </FaceText>
    ))}
  </g>
);

const STAMP_FRONT_POSTS = (
  <g key="stamp-front-posts">
    {STAMP_ART.frontPosts.map((paths, i) => (
      <Solid key={`front-post-${i}`} paths={paths} tone="mid" crease="faint" />
    ))}
  </g>
);

const PASS_FRONT = (
  <g key="pass-front">
    <Solid paths={PASS_ART.railFront} tone="mid" crease="faint" />
    <Dots points={PASS_ART.railScrews} size={0.45} tone="mid" />
  </g>
);

const WINDOW_FRONT = (
  <g key="window-front">
    <Solid paths={WINDOW_ART.lintel} tone="mid" crease="faint" />
    <Dots points={WINDOW_ART.lintelScrews} size={0.5} tone="mid" />
    <Solid paths={WINDOW_ART.bellBase} tone="lo" crease="faint" />
    <Solid paths={WINDOW_ART.bellDome} tone="hi" crease="faint" />
    <Dots points={[WINDOW_ART.bellButton]} size={0.6} tone="hi" />
    <Solid paths={WINDOW_ART.postFront} tone="mid" crease="faint" />
  </g>
);

const TRAY_BACK = (
  <g key="tray-back">
    <Solid paths={TRAY_ART.handleLeft} tone="lo" crease="faint" />
    <Solid paths={TRAY_ART.base} tone="mid" crease="faint" />
    <Line d={TRAY_ART.mat} tone="lo" />
    <Line d={TRAY_ART.coasters} tone="faint" />
    <Dots points={TRAY_ART.screws} size={0.5} tone="mid" />
    <Solid paths={TRAY_ART.rimBack} tone="mid" crease="faint" />
  </g>
);

const BOWLS = BOWLS_ART.map((bowl, i) => (
  <g key={`bowl-art-${i}`}>
    <path className="iso-halo" d={bowl.halo} />
    <Solid paths={bowl.foot} tone="lo" crease="faint" />
    <Solid paths={bowl.body} tone="hi" crease="faint" />
    <Solid paths={bowl.broth} tone="mid" crease="faint" />
    <Line d={bowl.rim} tone="lo" />
  </g>
));

const TRAY_FRONT = (
  <g key="tray-front">
    <Solid paths={TRAY_ART.rimFront} tone="mid" crease="faint" />
    <Solid paths={TRAY_ART.handleRight} tone="lo" crease="faint" />
  </g>
);

/** Lesson 3 analogy: a kitchen pass as a REST API. */
export function Figure() {
  return (
    <Plate
      fig="Fig 3"
      title="A kitchen pass as a REST API"
      hint="Click or press Enter for the next order"
      readout={readoutOf(0, 0)}
      keys={[
        { mark: "raised", label: "An order ticket or served bowl" },
        { mark: "lit", label: "Active resource, stamp, and status code" },
      ]}
      caption="The menu board lists each resource path, and four method stamps mark the action on every ticket. The kitchen answers with a status code on the tower and updates the tray: GET leaves it unchanged, two POST orders add two bowls, and DELETE clears the tray."
    >
      <KitchenPassLive
        base={BASE}
        menu={MENU}
        tower={TOWER}
        passBack={PASS_BACK}
        stampBackPosts={STAMP_BACK_POSTS}
        windowBackPost={WINDOW_BACK_POST}
        carriage={CARRIAGE}
        plungers={PLUNGERS}
        stampBridge={STAMP_BRIDGE}
        stampFrontPosts={STAMP_FRONT_POSTS}
        passFront={PASS_FRONT}
        windowFront={WINDOW_FRONT}
        trayBack={TRAY_BACK}
        bowls={BOWLS}
        trayFront={TRAY_FRONT}
      />
    </Plate>
  );
}
