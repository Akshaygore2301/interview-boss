import * as React from "react";
import "@/components/analogy/iso/iso.css";
import "./iso-stage.css";
import {
  translateAlong,
  type Point3,
  type Projection,
} from "@/components/analogy/iso/iso-kit";

export function easeInOut(t: number): number {
  const c = Math.min(1, Math.max(0, t));
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

export function easeOut(t: number): number {
  const c = Math.min(1, Math.max(0, t));
  return 1 - Math.pow(1 - c, 3);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Sample a 3D polyline at normalized progress `t` in [0, 1], weighted by
 * segment length so a puck travels at uniform speed across bends.
 */
export function samplePath3(points: readonly Point3[], t: number): Point3 {
  if (points.length === 0) return [0, 0, 0];
  if (points.length === 1 || t <= 0) return points[0];
  if (t >= 1) return points[points.length - 1];

  let total = 0;
  const lengths: number[] = [];
  for (let i = 1; i < points.length; i++) {
    const dx = points[i][0] - points[i - 1][0];
    const dy = points[i][1] - points[i - 1][1];
    const dz = points[i][2] - points[i - 1][2];
    const len = Math.hypot(dx, dy, dz);
    lengths.push(len);
    total += len;
  }
  if (total === 0) return points[points.length - 1];

  let target = total * t;
  for (let i = 0; i < lengths.length; i++) {
    const len = lengths[i];
    if (target <= len || i === lengths.length - 1) {
      const local = len > 0 ? target / len : 1;
      const a = points[i];
      const b = points[i + 1];
      return [
        lerp(a[0], b[0], local),
        lerp(a[1], b[1], local),
        lerp(a[2], b[2], local),
      ];
    }
    target -= len;
  }
  return points[points.length - 1];
}

/**
 * Position a ref-held SVG `<g>` built at `origin` to world point `at`.
 */
export function moveGroupTo(
  el: SVGGElement | null,
  origin: Point3,
  at: Point3,
  projection: Projection,
  visible = true,
  opacity = 1,
) {
  if (!el) return;
  if (!visible) {
    el.setAttribute("opacity", "0");
    return;
  }
  const dx = at[0] - origin[0];
  const dy = at[1] - origin[1];
  const dz = at[2] - origin[2];
  el.setAttribute("transform", translateAlong(projection, [dx, dy, dz]));
  el.setAttribute("opacity", String(opacity));
}

/**
 * Drive a ref-only animation from 0 → 1 whenever `stepKey` changes,
 * matching `useSimulation`'s duration, speed, instant jump, and reduced-motion
 * settings with zero React re-renders per frame.
 */
export function useStepAnimation(
  stepKey: string,
  durationSeconds: number,
  onFrame: (progress: number) => void,
) {
  const latest = React.useRef(onFrame);
  React.useEffect(() => {
    latest.current = onFrame;
  });

  React.useEffect(() => {
    if (durationSeconds <= 0) {
      latest.current(1);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const durationMs = durationSeconds * 1000;

    latest.current(0);
    const tick = (now: number) => {
      const raw = Math.min(1, (now - start) / durationMs);
      latest.current(raw);
      if (raw < 1) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [stepKey, durationSeconds]);
}

/**
 * A stage camera: pass `svgRef` to IsoSimulationStage, then call `look` from
 * the animation frame with a flat point and zoom, or `null` for the whole
 * bench. The viewBox eases toward it and stays inside the drawing. The loop
 * runs only while the view is still moving.
 */
export function useStageCamera(
  width: number,
  height: number,
  reduceMotion: boolean,
  trackingRate = 3.5,
) {
  const svgRef = React.useRef<SVGSVGElement>(null);
  const manual = React.useRef(false);
  const target = React.useRef({ x: 0, y: 0, w: width, h: height });
  const view = React.useRef({ x: 0, y: 0, w: width, h: height });
  const raf = React.useRef(0);
  const reduce = React.useRef(reduceMotion);
  React.useEffect(() => {
    reduce.current = reduceMotion;
  });

  React.useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const look = React.useCallback(
    (at: readonly [number, number] | null, zoom = 1) => {
      const w = width / zoom;
      const h = height / zoom;
      const next = at
        ? {
            x: Math.min(width - w, Math.max(0, at[0] - w / 2)),
            y: Math.min(height - h, Math.max(0, at[1] - h / 2)),
            w,
            h,
          }
        : { x: 0, y: 0, w: width, h: height };
      const t = target.current;
      if (
        next.x === t.x &&
        next.y === t.y &&
        next.w === t.w &&
        next.h === t.h
      ) {
        return;
      }
      target.current = next;
      if (manual.current || raf.current) return;

      let last = performance.now();
      const tick = (now: number) => {
        const svg = svgRef.current;
        if (!svg) {
          raf.current = 0;
          return;
        }
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const t = target.current;
        const v = view.current;
        const k = reduce.current ? 1 : 1 - Math.exp(-dt * trackingRate);
        v.x += (t.x - v.x) * k;
        v.y += (t.y - v.y) * k;
        v.w += (t.w - v.w) * k;
        v.h += (t.h - v.h) * k;
        const settled =
          Math.abs(t.x - v.x) < 0.05 &&
          Math.abs(t.y - v.y) < 0.05 &&
          Math.abs(t.w - v.w) < 0.05 &&
          Math.abs(t.h - v.h) < 0.05;
        if (settled) Object.assign(v, t);
        svg.setAttribute(
          "viewBox",
          `${v.x.toFixed(2)} ${v.y.toFixed(2)} ${v.w.toFixed(2)} ${v.h.toFixed(2)}`,
        );
        raf.current = settled ? 0 : requestAnimationFrame(tick);
      };
      raf.current = requestAnimationFrame(tick);
    },
    [width, height, trackingRate],
  );

  function inspect(zoom?: number, dx = 0, dy = 0) {
    if (zoom === undefined) return width / view.current.w;
    const svg = svgRef.current;
    if (!svg) return 1;
    cancelAnimationFrame(raf.current);
    raf.current = 0;
    manual.current = zoom > 0;
    const v = view.current;
    if (zoom === 0) {
      Object.assign(v, target.current);
    } else {
      const w = width / zoom;
      const h = height / zoom;
      const scale = Math.max(v.w / svg.clientWidth, v.h / svg.clientHeight);
      v.x = Math.max(0, Math.min(width - w, v.x + (v.w - w) / 2 - dx * scale));
      v.y = Math.max(0, Math.min(height - h, v.y + (v.h - h) / 2 - dy * scale));
      v.w = w;
      v.h = h;
    }
    svg.setAttribute("viewBox", `${v.x} ${v.y} ${v.w} ${v.h}`);
    return width / v.w;
  }

  return { svgRef, look, inspect };
}

export function IsoSimulationStage({
  width = 900,
  height = 420,
  label,
  svgRef,
  children,
}: {
  width?: number;
  height?: number;
  label: string;
  /** Pass a ref to drive the viewBox (camera pan and zoom); the svg then clips to it. */
  svgRef?: React.Ref<SVGSVGElement>;
  children: React.ReactNode;
}) {
  return (
    <div className="iso iso-sim-stage" data-theme="light">
      <svg
        ref={svgRef}
        className="iso-svg"
        style={svgRef ? { overflow: "hidden" } : undefined}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={label}
        focusable="false"
      >
        {children}
      </svg>
    </div>
  );
}
