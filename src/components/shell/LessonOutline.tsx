"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import styles from "./lesson-frame.module.css";

/** Built at compile time by `src/remark-lesson-outline.mjs`. */
export type Outline = {
  sections: { id: string; title: string }[];
  minutes: number;
};

type Props = {
  outline: Outline;
  /** The element that holds the Lesson body, for reading progress. */
  contentId: string;
};

export function LessonOutline({ outline, contentId }: Props) {
  const [reading, setReading] = useState({ currentId: "", progress: 0 });
  const mobileOutline = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const content = document.getElementById(contentId);
    const headings = outline.sections
      .map(({ id }) => document.getElementById(id))
      .filter((heading) => heading !== null);
    if (!content || !headings.length) return;

    let frame = 0;
    const scheduleUpdate = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const readingLine = parseFloat(
          getComputedStyle(headings[0]).scrollMarginTop,
        );
        const atPageEnd =
          window.innerHeight + window.scrollY >=
          document.documentElement.scrollHeight - 2;

        const { top, height } = content.getBoundingClientRect();
        const range = Math.max(1, height - (window.innerHeight - readingLine));
        const fraction = atPageEnd ? 1 : (readingLine - top) / range;
        const progress = Math.round(Math.min(1, Math.max(0, fraction)) * 100);

        // Short last sections never reach the reading line, so the page end
        // marks the last section as current.
        let currentId = headings[0].id;
        if (atPageEnd) {
          currentId = headings[headings.length - 1].id;
        } else {
          for (const heading of headings) {
            if (heading.getBoundingClientRect().top > readingLine + 1) break;
            currentId = heading.id;
          }
        }

        setReading((previous) =>
          previous.currentId === currentId && previous.progress === progress
            ? previous
            : { currentId, progress },
        );
      });
    };

    const observer = new ResizeObserver(scheduleUpdate);
    observer.observe(content);
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    scheduleUpdate();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, [outline, contentId]);

  const currentTitle = outline.sections.find(
    ({ id }) => id === reading.currentId,
  )?.title;

  const outlineContent = (
    <>
      <nav aria-label="On this page">
        <ul className={styles.outlineList}>
          {outline.sections.map(({ id, title }) => (
            <li key={id}>
              <a
                href={`#${id}`}
                aria-current={reading.currentId === id ? "location" : undefined}
              >
                <span className={styles.outlineBranch} aria-hidden="true" />
                <span>{title}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className={styles.readingMeta}>
        <div className={styles.readingProgress}>
          <progress
            aria-label="Lesson reading progress"
            value={reading.progress}
            max={100}
          />
          <span aria-hidden="true">{reading.progress}%</span>
        </div>
        <p className={styles.readingTime}>{outline.minutes} min read</p>
      </div>
    </>
  );

  return (
    <div className={styles.outline}>
      <div className={styles.desktopOutline}>
        <p className={styles.outlineLabel}>On this page</p>
        {outlineContent}
      </div>
      <details
        ref={mobileOutline}
        className={styles.mobileOutline}
        style={{ "--progress": reading.progress / 100 } as React.CSSProperties}
        onClick={(event) => {
          if ((event.target as Element).closest("a") && mobileOutline.current)
            mobileOutline.current.open = false;
        }}
      >
        <summary>
          <span className={styles.outlineLabel}>On this page</span>
          <span className={styles.currentSection}>{currentTitle}</span>
          <Icon name="chevron-down" size={16} />
        </summary>
        {outlineContent}
      </details>
    </div>
  );
}
