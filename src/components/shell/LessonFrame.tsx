import { Link } from "react-router";
import { Icon } from "@/components/Icon";
import type { LessonEntry } from "@/curriculum";
import { LessonOutline, type Outline } from "./LessonOutline";
import styles from "./lesson-frame.module.css";

type Props = {
  lesson: LessonEntry;
  previous?: LessonEntry;
  next?: LessonEntry;
  outline: Outline;
  children: React.ReactNode;
};

const contentId = "lesson-content";

export function LessonFrame({
  lesson,
  previous,
  next,
  outline,
  children,
}: Props) {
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
        {outline.sections.length > 0 && (
          <LessonOutline
            key={lesson.slug}
            outline={outline}
            contentId={contentId}
          />
        )}
        <div className={styles.content} id={contentId}>
          {children}

          <nav className={styles.pager} aria-label="Previous and next Lesson">
            {previous ? (
              <Link
                to={`/lessons/${previous.slug}`}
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
                to={`/lessons/${next.slug}`}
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
