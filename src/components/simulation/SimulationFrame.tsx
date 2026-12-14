import { useEffect, useRef } from "react";
import { Icon } from "@/components/Icon";
import { Wide } from "@/components/shell/Wide";
import {
  ChevronLeft,
  ChevronRight,
  StepBack,
  StepForward,
  RotateCcw,
  Pause,
  Play,
} from "lucide-react";
import { ZoomStage, type Inspect } from "./ZoomStage";
import styles from "./simulation.module.css";
import { SPEEDS, type SimulationApi } from "./useSimulation";

export type Focus = {
  heading: string;
  cells: [string, string][];
  parallel?: boolean;
};

type Props = {
  inspect?: Inspect;
  focus?: Focus;
  chapter?: string;
  meter?: string;
  summary?: React.ReactNode;
  sim: SimulationApi;
  /** What the learner is about to watch, e.g. "Follow one request across the internet". */
  title: string;
  /** "Break it" controls, built with BreakItButton. */
  breakIt?: React.ReactNode;
  /** Other controls that change the scenario, built with OptionGroup. */
  options?: React.ReactNode;
  /** The data behind the stage, usually a StoryPanel. Shown under the stage. */
  panel?: React.ReactNode;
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
  inspect,
  focus,
  chapter,
  meter,
  summary,
  panel,
  detailsLabel = "Step details",
  children,
}: Props) {
  const { step, isPlaying, pause } = sim;
  const playLabel = isPlaying
    ? "Pause"
    : sim.atEnd
      ? "Replay"
      : sim.atStart
        ? "Play"
        : "Resume";
  const tone = step.tone ?? "neutral";
  const frameRef = useRef<HTMLElement>(null);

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

  const Container = focus ? "div" : Wide;
  return (
    <Container>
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

        {inspect ? (
          <ZoomStage inspect={inspect} pause={pause}>
            {children}
          </ZoomStage>
        ) : (
          <div className={styles.stage}>{children}</div>
        )}

        {focus ? (
          <section className={styles.focus} data-tone={tone}>
            <h4>{focus.heading}</h4>
            <dl data-parallel={focus.parallel || undefined}>
              {focus.cells.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        ) : (
          panel
        )}

        <div className={styles.caption} data-tone={tone}>
          <p className={styles.stepCount}>
            {sim.atStart ? "Ready" : (chapter ?? `Step ${sim.index}`)}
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

        <div className={styles.transport}>
          <div className={styles.buttons}>
            <button
              type="button"
              aria-label="First step"
              title="First step"
              disabled={sim.atStart}
              onClick={sim.reset}
            >
              <StepBack />
            </button>
            <button
              type="button"
              aria-label="Previous"
              title="Previous"
              disabled={sim.atStart}
              onClick={() => sim.seek(sim.index - 1)}
            >
              <ChevronLeft />
            </button>
            <button
              type="button"
              className={styles.toggle}
              aria-label={playLabel}
              title={playLabel}
              onClick={isPlaying ? sim.pause : sim.play}
            >
              {isPlaying ? <Pause /> : <Play />}
            </button>
            <button
              type="button"
              aria-label="Step"
              title="Next step"
              disabled={sim.atEnd}
              onClick={sim.next}
            >
              <ChevronRight />
            </button>
            <button
              type="button"
              aria-label="Last step"
              title="Last step"
              disabled={sim.atEnd}
              onClick={() => sim.seek(sim.total - 1)}
            >
              <StepForward />
            </button>
            <button
              type="button"
              aria-label="Reset"
              title="Reset"
              disabled={sim.atStart}
              onClick={sim.reset}
            >
              <RotateCcw />
            </button>
          </div>
          <div role="group" aria-label="Speed" className={styles.speeds}>
            {SPEEDS.map((speed) => (
              <button
                key={speed}
                type="button"
                aria-pressed={speed === sim.speed}
                onClick={() => sim.setSpeed(speed)}
              >
                {speed}×
              </button>
            ))}
          </div>
          <div className={styles.timeline}>
            <div className={styles.segmentsBar}>
              {sim.steps.slice(1).map((_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Go to step ${i + 1}`}
                  title={`Step ${i + 1}`}
                  aria-current={sim.index === i + 1 ? "step" : undefined}
                  data-filled={i < sim.index}
                  onClick={() => sim.seek(i + 1)}
                />
              ))}
            </div>
            <span>
              Step {sim.index} / {sim.total - 1}
            </span>
          </div>
        </div>
        {summary && <div className={styles.summary}>{summary}</div>}
        {focus && panel && (
          <details className={styles.details}>
            <summary>{detailsLabel}</summary>
            {panel}
          </details>
        )}
      </figure>
    </Container>
  );
}
