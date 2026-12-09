"use client";

import { useEffect, useRef } from "react";
import { Icon } from "@/components/Icon";
import { Wide } from "@/components/shell/Wide";
import { OptionGroup } from "./controls";
import styles from "./simulation.module.css";
import { SPEEDS, type SimulationApi } from "./useSimulation";

type Props = {
  sim: SimulationApi;
  /** What the learner is about to watch, e.g. "Follow one request across the internet". */
  title: string;
  /** "Break it" controls, built with BreakItButton. */
  breakIt?: React.ReactNode;
  /** Other controls that change the scenario, built with OptionGroup. */
  options?: React.ReactNode;
  /** The stage: usually one Stage with primitives inside. */
  children: React.ReactNode;
};

export function SimulationFrame({
  sim,
  title,
  breakIt,
  options,
  children,
}: Props) {
  const { step, isPlaying, pause } = sim;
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

  return (
    <Wide>
      <figure className={styles.frame} ref={frameRef}>
        <figcaption className={styles.title}>
          <span className={styles.badge}>Simulation</span>
          {title}
        </figcaption>

        {options && <div className={styles.options}>{options}</div>}

        <div className={styles.stage}>{children}</div>

        <div className={styles.caption} data-tone={tone}>
          <p className={styles.stepCount}>
            {sim.atStart ? "Ready" : `Step ${sim.index} of ${sim.total - 1}`}
          </p>
          <p className={styles.captionText} aria-live="polite">
            {step.caption}
          </p>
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

        {breakIt && (
          <div className={styles.breakIt}>
            <span className={styles.breakItLabel}>
              <Icon name="zap" size={14} />
              Break it
            </span>
            {breakIt}
          </div>
        )}
      </figure>
    </Wide>
  );
}
