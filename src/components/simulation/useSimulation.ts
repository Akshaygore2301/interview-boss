import { useReducedMotion, type Transition } from "motion/react";
import { useCallback, useEffect, useState } from "react";

export type Tone = "neutral" | "active" | "success" | "failure";

export type Step<S> = {
  /** What is happening, in plain words. Shown under the stage. */
  caption: string;
  /** Everything the stage needs to draw this moment. */
  state: S;
  /** How long this step's movement takes at 1x speed, in ms. */
  duration?: number;
  tone?: Tone;
};

export const SPEEDS = [0.5, 1, 2] as const;
export type Speed = (typeof SPEEDS)[number];

const DEFAULT_DURATION = 900;
const START_DELAY = 250;
// --ease-in-out from the design tokens: things moving across the stage.
const EASE_IN_OUT = [0.77, 0, 0.175, 1] as const;
// --ease-out: things appearing or changing state.
const EASE_OUT = [0.23, 1, 0.32, 1] as const;

/** Time to read a caption before the next step starts, in ms at 1x. */
function readingTime(caption: string) {
  const words = caption.trim().split(/\s+/).length;
  return Math.min(4500, Math.max(1400, words * 230));
}

/**
 * Playback for a Simulation: a list of steps walked by Play, Previous, Step and Reset.
 * Pass a new `steps` array (from useMemo) to load a new scenario; it starts
 * again from the first step.
 */
export function useSimulation<S>(steps: Step<S>[]) {
  const reduceMotion = useReducedMotion() ?? false;
  const [loadedSteps, setLoadedSteps] = useState(steps);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);
  // True when the next render should jump without animating (reset, new scenario).
  const [instant, setInstant] = useState(true);

  if (steps !== loadedSteps) {
    setLoadedSteps(steps);
    setIndex(0);
    setPlaying(false);
    setInstant(true);
  }

  const last = steps.length - 1;
  const current = Math.min(index, last);
  const step = steps[current];
  const isPlaying = playing && current < last;

  useEffect(() => {
    if (!isPlaying) return;
    const delay =
      current === 0
        ? START_DELAY
        : ((step.duration ?? DEFAULT_DURATION) + readingTime(step.caption)) /
          speed;
    const timer = setTimeout(() => {
      setInstant(false);
      setIndex((i) => i + 1);
    }, delay);
    return () => clearTimeout(timer);
  }, [isPlaying, current, step, speed]);

  const play = useCallback(() => {
    setPlaying(true);
    if (current >= last) {
      setInstant(true);
      setIndex(0);
    } else if (current === 0) {
      setInstant(false);
      setIndex(1);
    }
  }, [current, last]);

  const pause = useCallback(() => setPlaying(false), []);

  const next = useCallback(() => {
    setPlaying(false);
    setInstant(false);
    setIndex((i) => Math.min(i + 1, last));
  }, [last]);

  /** Jumps back to the end of the previous step; movement never plays in reverse. */
  const previous = useCallback(() => {
    setPlaying(false);
    setInstant(true);
    setIndex((i) => Math.max(Math.min(i, last) - 1, 0));
  }, [last]);

  const reset = useCallback(() => {
    setPlaying(false);
    setInstant(true);
    setIndex(0);
  }, []);

  const moveSeconds =
    instant || reduceMotion
      ? 0
      : (step.duration ?? DEFAULT_DURATION) / 1000 / speed;

  /** Transition for things travelling across the stage. */
  const move: Transition = { duration: moveSeconds, ease: EASE_IN_OUT };
  /** Transition for things appearing, fading or changing state. Kept under reduced motion. */
  const fade: Transition = {
    duration: instant ? 0 : 0.2,
    ease: EASE_OUT,
  };

  return {
    steps,
    step,
    state: step.state,
    index: current,
    total: steps.length,
    isPlaying,
    atStart: current === 0,
    atEnd: current >= last,
    speed,
    setSpeed,
    play,
    pause,
    next,
    previous,
    reset,
    move,
    fade,
    reduceMotion,
  };
}

export type SimulationApi = ReturnType<typeof useSimulation>;
