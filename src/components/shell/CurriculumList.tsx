import { Link, useLocation } from "react-router";
import { lessons, parts } from "@/curriculum";
import styles from "./shell.module.css";

export function CurriculumList({ onNavigate }: { onNavigate: () => void }) {
  // Prerendering and static hosts can add a trailing slash to a Lesson's path.
  const pathname = useLocation().pathname.replace(/\/$/, "");

  return (
    <>
      {parts.map((part) => (
        <section key={part.title}>
          <h3 className={styles.partTitle}>{part.title}</h3>
          <ol className={styles.lessonList}>
            {lessons
              .filter((lesson) => lesson.part === part.title)
              .map((lesson) => {
                const href = `/lessons/${lesson.slug}`;
                return (
                  <li key={lesson.slug}>
                    <Link
                      to={href}
                      className={styles.lessonLink}
                      aria-current={pathname === href ? "page" : undefined}
                      onClick={onNavigate}
                    >
                      <span className={styles.lessonNumber}>
                        {lesson.number}
                      </span>
                      {lesson.title}
                    </Link>
                  </li>
                );
              })}
          </ol>
        </section>
      ))}
    </>
  );
}
