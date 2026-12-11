"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import type { Tone } from "./useSimulation";
import styles from "./story-panel.module.css";

/** `held`: arrived, but kept back until something earlier arrives. */
export type ItemState = "idle" | "active" | "held" | "done" | "failed";

export type StoryCard =
  | {
      kind: "rows";
      title: string;
      rows: [string, string][];
      tone?: Tone;
      empty?: string;
    }
  | {
      kind: "checklist";
      title: string;
      items: { label: string; state: ItemState; note?: string }[];
    }
  | { kind: "text"; title: string; text: string; tone?: Tone }
  | {
      /** An address bar, the address it resolved to, and what the page shows. */
      kind: "browser";
      title: string;
      url: string;
      /** Types the address out, once, when the step starts. */
      typing?: boolean;
      secure?: boolean;
      ip?: string;
      status: "idle" | "loading" | "error" | "loaded";
      message?: string;
    }
  | {
      /** A row of numbered places; an empty string is an empty place. */
      kind: "slots";
      title: string;
      slots: string[];
    };

/** A running count beside the chapters, such as round trips so far. */
export type StoryMeter = { label: string; value: string; detail?: string };

export type StoryData = {
  /** Index into the chapters, or -1 before the story starts. */
  chapter: number;
  cards: StoryCard[];
  meter?: StoryMeter;
};

const MARKS: Record<ItemState, string> = {
  idle: "",
  active: "…",
  held: "‖",
  done: "✓",
  failed: "✕",
};

function TypedText({ text, runKey }: { text: string; runKey: string }) {
  const reduce = useReducedMotion() ?? false;
  const [typed, setTyped] = useState(0);

  useEffect(() => {
    if (reduce) return;
    let i = 0;
    const id = setInterval(() => {
      i += 1;
      setTyped(i);
      if (i >= text.length) clearInterval(id);
    }, 90);
    return () => {
      clearInterval(id);
      setTyped(0);
    };
  }, [reduce, text, runKey]);

  return <>{text.slice(0, reduce ? text.length : typed)}</>;
}

function Card({
  card,
  ghost,
  runKey,
}: {
  card: StoryCard;
  ghost?: boolean;
  runKey: string;
}) {
  return (
    <section
      className={styles.card}
      data-ghost={ghost ? "" : undefined}
      aria-hidden={ghost || undefined}
    >
      <h4 className={styles.cardTitle}>{card.title}</h4>
      {card.kind === "rows" ? (
        card.rows.length ? (
          <dl className={styles.rows} data-tone={card.tone}>
            {card.rows.map(([k, v]) => (
              <div key={k} className={styles.row}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className={styles.empty}>{card.empty ?? "Nothing yet"}</p>
        )
      ) : card.kind === "checklist" ? (
        <ul className={styles.list}>
          {card.items.map((item) => (
            <li
              key={item.label}
              className={styles.item}
              data-state={item.state}
            >
              <span className={styles.mark}>{MARKS[item.state]}</span>
              <span>
                {item.label}
                {item.note ? (
                  <span className={styles.note}> {item.note}</span>
                ) : null}
              </span>
            </li>
          ))}
        </ul>
      ) : card.kind === "browser" ? (
        <>
          <div className={styles.bar} data-status={card.status}>
            <span className={styles.lock}>
              {card.secure ? <Icon name="lock" size={12} /> : null}
            </span>
            <span className={styles.url}>
              {card.typing && !ghost ? (
                <TypedText text={card.url} runKey={runKey} />
              ) : (
                card.url
              )}
              {card.typing && !ghost ? (
                <span className={styles.caret} />
              ) : null}
            </span>
          </div>
          <p
            className={styles.resolved}
            data-tone={card.ip ? "success" : undefined}
          >
            {card.ip ? `${card.url} = ${card.ip}` : " "}
          </p>
          <p className={styles.page} data-status={card.status}>
            {card.message ?? " "}
          </p>
        </>
      ) : card.kind === "slots" ? (
        <ul className={styles.slots}>
          {card.slots.map((label, i) => (
            <li key={i} className={styles.slot} data-filled={label !== ""}>
              {label || "empty"}
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.text} data-tone={card.tone}>
          {card.text}
        </p>
      )}
    </section>
  );
}

/**
 * The real data behind a Simulation, shown under the stage: a chapter trail,
 * an optional meter, and a row of cards. Pass every step's story as `all`:
 * each card then keeps the height of its tallest version, so nothing below
 * the panel moves while a scenario plays.
 */
export function StoryPanel({
  chapters,
  story,
  all = [],
  runKey = "",
}: {
  chapters: string[];
  story: StoryData;
  all?: StoryData[];
  /** Changes on every step, to restart typing in a browser card. */
  runKey?: string;
}) {
  const others = all.filter((s) => s !== story);
  const cols = Math.max(story.cards.length, ...all.map((s) => s.cards.length));
  const meters = others.flatMap((s) => (s.meter ? [s.meter] : []));

  return (
    <div className={styles.panel}>
      <div className={styles.head}>
        <ol className={styles.chapters} aria-label="Chapters">
          {chapters.map((name, i) => (
            <li
              key={name}
              className={styles.chapter}
              data-state={
                i < story.chapter
                  ? "done"
                  : i === story.chapter
                    ? "now"
                    : "next"
              }
            >
              <span className={styles.chapterNumber}>{i + 1}</span>
              {name}
            </li>
          ))}
        </ol>
        {story.meter || meters.length ? (
          <div className={styles.stack}>
            {[story.meter, ...meters].map((meter, i) =>
              meter ? (
                <p
                  key={i}
                  className={styles.meter}
                  data-ghost={i ? "" : undefined}
                  aria-hidden={i ? true : undefined}
                >
                  <span className={styles.meterLabel}>{meter.label}</span>
                  <span className={styles.meterValue}>{meter.value}</span>
                  {meter.detail ? (
                    <span className={styles.meterDetail}>{meter.detail}</span>
                  ) : null}
                </p>
              ) : null,
            )}
          </div>
        ) : null}
      </div>

      <div
        className={styles.cards}
        style={{ "--cols": cols } as React.CSSProperties}
      >
        {Array.from({ length: cols }, (_, i) => (
          <div key={i} className={styles.stack}>
            {story.cards[i] ? (
              <Card card={story.cards[i]} runKey={runKey} />
            ) : null}
            {others.map((s, k) =>
              s.cards[i] ? (
                <Card key={k} card={s.cards[i]} runKey={runKey} ghost />
              ) : null,
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
