import { useRef, useState } from "react";
import { Minus, Plus, Scan } from "lucide-react";
import styles from "./simulation.module.css";

export type Inspect = (zoom?: number, dx?: number, dy?: number) => number;
const levels = [0, 1, 1.5, 2, 3, 4, 6, 8, 12, 16];

export function ZoomStage({
  inspect,
  pause,
  children,
}: {
  inspect: Inspect;
  pause: () => void;
  children: React.ReactNode;
}) {
  const [zoom, setZoom] = useState(0);
  const tap = useRef<{ time: number; x: number; y: number } | null>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);

  function change(next: number, dx = 0, dy = 0) {
    if (next) pause();
    inspect(next, dx, dy);
    setZoom(next);
  }

  return (
    <div className={styles.zoomFrame}>
      <div
        className={styles.viewport}
        data-manual={zoom || undefined}
        role="group"
        aria-label="Diagram. Zoom in and drag or use arrow keys to pan."
        title="Double-click or double-tap a label to zoom. Drag to pan."
        tabIndex={zoom ? 0 : undefined}
        onClick={(event) => {
          const { clientX: x, clientY: y, timeStamp: time } = event;
          const previous = tap.current;
          if (
            !previous ||
            time - previous.time > 350 ||
            Math.hypot(x - previous.x, y - previous.y) > 18
          ) {
            tap.current = { time, x, y };
            return;
          }
          tap.current = null;
          const rect = event.currentTarget.getBoundingClientRect();
          const target = rect.width < 500 ? 12 : 6;
          if (zoom >= target) change(0);
          else
            change(
              target,
              rect.left + rect.width / 2 - x,
              rect.top + rect.height / 2 - y,
            );
        }}
        onKeyDown={(event) => {
          if (!zoom) return;
          if (event.key === "Escape") change(0);
          const dx =
            event.key === "ArrowLeft"
              ? 60
              : event.key === "ArrowRight"
                ? -60
                : 0;
          const dy =
            event.key === "ArrowUp" ? 60 : event.key === "ArrowDown" ? -60 : 0;
          if (dx || dy) {
            event.preventDefault();
            inspect(zoom, dx, dy);
          }
        }}
        onPointerDown={(event) => {
          if (!zoom || !event.isPrimary) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = { x: event.clientX, y: event.clientY };
        }}
        onPointerMove={(event) => {
          const point = drag.current;
          if (!point || !event.currentTarget.hasPointerCapture(event.pointerId))
            return;
          inspect(zoom, event.clientX - point.x, event.clientY - point.y);
          point.x = event.clientX;
          point.y = event.clientY;
        }}
        onLostPointerCapture={() => {
          drag.current = null;
        }}
      >
        {children}
      </div>
      <div className={styles.zoomTools} role="group" aria-label="Diagram zoom">
        <button
          type="button"
          aria-label="Zoom out"
          title="Zoom out"
          disabled={zoom === 1}
          onClick={() => change(zoom ? levels[levels.indexOf(zoom) - 1] : 1)}
        >
          <Minus />
        </button>
        <span aria-live="polite">{zoom ? `${zoom}×` : "Auto"}</span>
        <button
          type="button"
          aria-label="Zoom in"
          title="Zoom in and drag to pan"
          disabled={zoom === levels[levels.length - 1]}
          onClick={() =>
            change(
              levels.find(
                (level) => level > (zoom || Math.max(2, inspect())),
              ) ?? 16,
            )
          }
        >
          <Plus />
        </button>
        <button
          type="button"
          aria-label="Restore automatic view"
          title="Restore automatic view"
          onClick={() => change(0)}
        >
          <Scan />
        </button>
      </div>
    </div>
  );
}
