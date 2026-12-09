import Link from "next/link";
import { Icon } from "@/components/Icon";
import type { LessonEntry } from "@/curriculum";
import { LessonOutline } from "./LessonOutline";
import styles from "./lesson-frame.module.css";

type Props = {
  lesson: LessonEntry;
  previous?: LessonEntry;
  next?: LessonEntry;
  children: React.ReactNode;
};

export function LessonFrame({ lesson, previous, next, children }: Props) {
  return (
    <article>
      <header className={styles.header}>
        <div className={styles.readerGrid}>
          <div className={styles.intro}>
            <p className={styles.eyebrow}>
              {lesson.part} / Lesson {lesson.number}
            </p>
            <h1 className={styles.title}>{lesson.title}</h1>
            <p className={styles.summary}>{lesson.summary}</p>
          </div>
        </div>
      </header>

      <div className={`${styles.readerGrid} ${styles.body}`}>
        <LessonOutline key={lesson.slug} />
        <div className={styles.content} data-lesson-content>
          {children}

          <nav className={styles.pager} aria-label="Previous and next Lesson">
            {previous ? (
              <Link
                href={`/lessons/${previous.slug}`}
                className={styles.pagerLink}
              >
                <span className={styles.pagerLabel}>
                  <Icon name="arrow-left" size={14} /> Previous
                </span>
                {previous.title}
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link
                href={`/lessons/${next.slug}`}
                className={`${styles.pagerLink} ${styles.pagerNext}`}
              >
                <span className={styles.pagerLabel}>
                  Next <Icon name="arrow-right" size={14} />
                </span>
                {next.title}
              </Link>
            ) : (
              <span />
            )}
          </nav>
        </div>
      </div>
    </article>
  );
}
