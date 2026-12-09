"use client";

import { useCallback, useState } from "react";
import { Icon } from "@/components/Icon";
import styles from "./lesson-frame.module.css";

type Section = { id: string; title: string };
type OutlineData = { sections: Section[]; minutes: number };

export function LessonOutline() {
  const [data, setData] = useState<OutlineData | null>(null);
  const [reading, setReading] = useState({ currentId: "", progress: 0 });
  const bindOutline = useCallback((outline: HTMLDivElement | null) => {
    if (!outline) return;

    const content = outline
      .closest("article")
      ?.querySelector<HTMLElement>("[data-lesson-content]");
    const headings = content?.querySelectorAll<HTMLHeadingElement>(
      ":scope > h2[id], :scope > section > h2[id]",
    );
    if (!content || !headings?.length) return;

    const prose = Array.from(
      content.querySelectorAll(":scope > :is(p, ul, ol, blockquote)"),
      (block) => block.textContent,
    ).join(" ");
    const wordCount = prose.match(/\S+/g)?.length ?? 0;

    setData({
      sections: Array.from(headings, (heading) => ({
        id: heading.id,
        title: heading.textContent ?? "",
      })),
      minutes: Math.max(1, Math.ceil(wordCount / 200)),
    });

    let frame = 0;
    const scheduleUpdate = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const readingLine = parseFloat(
          getComputedStyle(headings[0]).scrollMarginTop,
        );
        const { top, height } = content.getBoundingClientRect();
        const range = Math.max(1, height - (window.innerHeight - readingLine));
        const fraction = (readingLine - top) / range;
        const progress = Math.round(Math.min(1, Math.max(0, fraction)) * 100);

        let currentId = headings[0].id;
        for (const heading of headings) {
          if (heading.getBoundingClientRect().top > readingLine + 1) break;
          currentId = heading.id;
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
    observer.observe(outline);
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    scheduleUpdate();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, []);

  const outlineContent = data && (
    <>
      <nav aria-label="On this page">
        <ul className={styles.outlineList}>
          {data.sections.map(({ id, title }) => (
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
        <p className={styles.readingTime}>{data.minutes} min read</p>
      </div>
    </>
  );

  return (
    <div ref={bindOutline} className={styles.outline} hidden={!data}>
      {data && (
        <>
          <div className={styles.desktopOutline}>
            <p className={styles.outlineLabel}>On this page</p>
            {outlineContent}
          </div>
          <details className={styles.mobileOutline}>
            <summary className={styles.outlineLabel}>
              On this page <Icon name="chevron-down" size={16} />
            </summary>
            {outlineContent}
          </details>
        </>
      )}
    </div>
  );
}
