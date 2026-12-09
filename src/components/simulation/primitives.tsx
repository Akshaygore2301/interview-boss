"use client";

import { motion, type Transition } from "motion/react";
import type { Tone } from "./useSimulation";
import styles from "./primitives.module.css";

export type Point = readonly [number, number];

/**
 * The drawing area. Coordinates are in px at full width (960 wide), so a
 * font size of 13 renders at 13px on desktop.
 */
export function Stage({
  height,
  children,
}: {
  height: number;
  children: React.ReactNode;
}) {
  return (
    <svg
      viewBox={`0 0 960 ${height}`}
      className={styles.stage}
      aria-hidden
      focusable="false"
    >
      {children}
    </svg>
  );
}

/** A machine or actor: a computer, a router, a server, a database. */
export function SimNode({
  at,
  label,
  sublabel,
  width = 128,
  height = 52,
  tone = "neutral",
  dim = false,
  fade,
}: {
  at: Point;
  label: string;
  sublabel?: string;
  width?: number;
  height?: number;
  tone?: Tone;
  dim?: boolean;
  fade: Transition;
}) {
  const [x, y] = at;
  return (
    <motion.g
      className={styles.node}
      data-tone={tone}
      initial={false}
      animate={{ opacity: dim ? 0.35 : 1 }}
      transition={fade}
    >
      <rect
        x={x - width / 2}
        y={y - height / 2}
        width={width}
        height={height}
        rx={8}
      />
      <text
        x={x}
        y={sublabel ? y - 3 : y + 4.5}
        textAnchor="middle"
        className={styles.nodeLabel}
      >
        {label}
      </text>
      {sublabel && (
        <text
          x={x}
          y={y + 14}
          textAnchor="middle"
          className={styles.nodeSublabel}
        >
          {sublabel}
        </text>
      )}
    </motion.g>
  );
}

/** A connection between two points: a cable, a network hop. */
export function SimLink({
  from,
  to,
  state = "idle",
}: {
  from: Point;
  to: Point;
  state?: "idle" | "active" | "broken";
}) {
  const mid: Point = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
  return (
    <g className={styles.link} data-state={state}>
      <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} />
      {state === "broken" && (
        <g
          className={styles.break}
          transform={`translate(${mid[0]} ${mid[1]})`}
        >
          <circle r={9} />
          <path d="M -3.5 -3.5 L 3.5 3.5 M 3.5 -3.5 L -3.5 3.5" />
        </g>
      )}
    </g>
  );
}

/**
 * Something travelling: a packet, a request, a message. Give it the points to
 * pass through for this step; it moves through them in order, pausing at each
 * one. A single point means it sits still there.
 */
export function SimPacket({
  path,
  label,
  tone = "active",
  visible = true,
  move,
  fade,
}: {
  path: readonly Point[];
  label?: string;
  tone?: Tone;
  visible?: boolean;
  move: Transition;
  fade: Transition;
}) {
  // A null first keyframe means "from wherever it is now", so pressing Step
  // mid-move carries on smoothly instead of jumping back to the start.
  const xs = path.map((p, i) => (i === 0 ? null : p[0]));
  const ys = path.map((p, i) => (i === 0 ? null : p[1]));
  const width = label ? Math.max(28, label.length * 7 + 16) : 14;
  return (
    <motion.g
      initial={false}
      animate={{
        x: path.length === 1 ? path[0][0] : xs,
        y: path.length === 1 ? path[0][1] : ys,
        opacity: visible ? 1 : 0,
      }}
      transition={{ default: move, opacity: fade }}
    >
      <g className={styles.packet} data-tone={tone}>
        <rect x={-width / 2} y={-10} width={width} height={20} rx={10} />
        {label && (
          <text y={4} textAnchor="middle" className={styles.packetLabel}>
            {label}
          </text>
        )}
      </g>
    </motion.g>
  );
}

/** A short piece of text on the stage, such as an address or a readout. */
export function SimLabel({
  at,
  children,
  tone = "neutral",
  anchor = "middle",
  visible = true,
  fade,
}: {
  at: Point;
  children: React.ReactNode;
  tone?: Tone;
  anchor?: "start" | "middle" | "end";
  visible?: boolean;
  fade: Transition;
}) {
  return (
    <motion.text
      x={at[0]}
      y={at[1]}
      textAnchor={anchor}
      className={styles.label}
      data-tone={tone}
      initial={false}
      animate={{ opacity: visible ? 1 : 0 }}
      transition={fade}
    >
      {children}
    </motion.text>
  );
}
