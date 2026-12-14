import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { Wide } from "@/components/shell/Wide";
import { OptionGroup } from "./controls";
import styles from "./simulation.module.css";
import { SPEEDS, type SimulationApi } from "./useSimulation";

/** The focal label: what changes in one step, readable without the stage. */
export type Focus = {
  heading: string;
  /** Three label and value pairs, usually who sends, what happens and who receives. */
  cells: [string, string][];
  /** Side-by-side facts, not a left-to-right flow, so no arrows between cells. */
  parallel?: boolean;
};

type Props = {
  sim: SimulationApi;
  /** What the learner is about to watch, e.g. "Follow one request across the internet". */
  title: string;
  /** "Break it" controls, built with BreakItButton. */
  breakIt?: React.ReactNode;
  /** Other controls that change the scenario, built with OptionGroup. */
  options?: React.ReactNode;
  /**
   * The focal label for each step index. With it, the panel moves into a
   * collapsed details row under the controls, and on narrow screens the
   * focal label stands in for the stage, which becomes an optional full map.
   */
  focus?: (step: number) => Focus;
  /** The name of the current chapter, shown before the step count. */
  chapter?: string;
  /** A running total for the scenario, e.g. "3 round trips". */
  meter?: string;
  /** A short result under the controls, e.g. a comparison with the last run. */
  summary?: React.ReactNode;
  /** The data behind the stage, usually a StoryPanel. */
  panel?: React.ReactNode;
  /** The label of the details row that holds the panel when `focus` is set. */
  detailsLabel?: string;
  /** The stage: usually one Stage with primitives inside. */
  children: React.ReactNode;
};

/**
 * Scenario controls sit above the stage and playback below it. Everything
 * between them keeps the height of its tallest step, so no control moves
 * while a scenario plays.
 */
export function SimulationFrame({
  sim,
  title,
  breakIt,
  options,
  focus,
  chapter,
  meter,
  summary,
  panel,
  detailsLabel = "Step details",
  children,
}: Props) {
  const { step, isPlaying, pause } = sim;
  const tone = step.tone ?? "neutral";
  const frameRef = useRef<HTMLElement>(null);
  const stageId = useId();
  const [showMap, setShowMap] = useState(false);

  // Pause when the Simulation scrolls out of view.
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame || !isPlaying) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) pause();
    });
    observer.observe(frame);
    return () => observer.disconnect();
  }, [isPlaying, pause]);

  const count = `Step ${sim.index} of ${sim.total - 1}`;

  return (
    <Wide>
      <figure
        className={styles.frame}
        ref={frameRef}
        data-guided={focus ? "" : undefined}
      >
        <figcaption className={styles.title}>
          <span className={styles.badge}>Simulation</span>
          {title}
        </figcaption>

        {(options || breakIt) && (
          <div className={styles.setup}>
            {options}
            {breakIt && (
              <div className={styles.breakIt}>
                <span className={styles.breakItLabel}>
                  <Icon name="zap" size={14} />
                  Break it
                </span>
                {breakIt}
              </div>
            )}
          </div>
        )}

        {focus && (
          <div className={styles.mapToggle}>
            <button
              type="button"
              className={styles.button}
              aria-expanded={showMap}
              aria-controls={stageId}
              onClick={() => setShowMap(!showMap)}
            >
              {showMap ? "Hide full map" : "Show full map"}
            </button>
          </div>
        )}

        <div
          className={styles.stage}
          id={stageId}
          data-open={showMap || undefined}
        >
          {children}
        </div>

        {focus ? (
          <section className={styles.focus} data-tone={tone}>
            {sim.steps.map((_, i) => (
              <FocusLabel
                key={i}
                focus={focus(i)}
                ghost={i !== sim.index}
              />
            ))}
          </section>
        ) : (
          panel
        )}

        <div className={styles.caption} data-tone={tone}>
          <p className={styles.stepCount}>
            {sim.atStart ? "Ready" : chapter ? `${chapter} · ${count}` : count}
            {meter && <span className={styles.meter}>{meter}</span>}
          </p>
          <div className={styles.captionStack}>
            <p className={styles.captionText} aria-live="polite">
              {step.caption}
            </p>
            {sim.steps.map((s, i) =>
              i === sim.index ? null : (
                <p
                  key={i}
                  className={styles.captionText}
                  data-ghost=""
                  aria-hidden
                >
                  {s.caption}
                </p>
              ),
            )}
          </div>
        </div>

        <div className={styles.controls}>
          <div className={styles.playback}>
            {sim.isPlaying ? (
              <button
                type="button"
                className={styles.primary}
                onClick={sim.pause}
              >
                <Icon name="pause" size={14} />
                Pause
              </button>
            ) : (
              <button
                type="button"
                className={styles.primary}
                onClick={sim.play}
              >
                <Icon name="play" size={14} />
                {sim.atEnd ? "Replay" : sim.atStart ? "Play" : "Resume"}
              </button>
            )}
            <button
              type="button"
              className={styles.button}
              onClick={sim.previous}
              disabled={sim.atStart}
            >
              <Icon name="step-back" size={14} />
              Previous
            </button>
            <button
              type="button"
              className={styles.button}
              onClick={sim.next}
              disabled={sim.atEnd}
            >
              <Icon name="step" size={14} />
              Step
            </button>
            <button
              type="button"
              className={styles.button}
              onClick={sim.reset}
              disabled={sim.atStart}
            >
              <Icon name="reset" size={14} />
              Reset
            </button>
          </div>
          <OptionGroup
            label="Speed"
            value={sim.speed}
            options={SPEEDS.map((speed) => ({
              value: speed,
              label: `${speed}×`,
            }))}
            onChange={sim.setSpeed}
          />
        </div>

        {summary && <div className={styles.summary}>{summary}</div>}
        {focus && panel && (
          <details className={styles.details}>
            <summary>{detailsLabel}</summary>
            {panel}
          </details>
        )}
      </figure>
    </Wide>
  );
}

/** One step's focal label. Every step's label shares one cell, so the box keeps the height of the tallest. */
function FocusLabel({ focus, ghost }: { focus: Focus; ghost: boolean }) {
  return (
    <div
      className={styles.focusLabel}
      data-ghost={ghost || undefined}
      aria-hidden={ghost || undefined}
    >
      <p className={styles.focusHeading}>{focus.heading}</p>
      <dl data-parallel={focus.parallel || undefined}>
        {focus.cells.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
