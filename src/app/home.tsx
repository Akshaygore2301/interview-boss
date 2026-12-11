import { Link } from "react-router";
import { lessons, parts } from "@/curriculum";
import styles from "./home.module.css";

export default function Home() {
  return (
    <div className={styles.home}>
      <title>Interview Boss</title>
      <meta
        name="description"
        content="Backend engineering and system design from first principles, for interviews."
      />
      <header className={styles.intro}>
        <h1 className={styles.title}>Interview Boss</h1>
        <p className={styles.lead}>
          Backend engineering and system design, explained from the very
          beginning. No jargon until you need it.
        </p>
        <p className={styles.lead}>
          Every Lesson starts with a real problem, lets you break things in a
          Simulation to see why the idea exists, and ends with the questions
          interviewers actually ask. Start at Lesson 1, or jump to the one your
          interview needs.
        </p>
      </header>

      {parts.map((part, i) => (
        <section key={part.title} className={styles.part}>
          <h2 className={styles.partTitle}>
            <span className={styles.partNumber}>Part {i + 1}</span>
            {part.title}
          </h2>
          <ol className={styles.lessonList}>
            {lessons
              .filter((lesson) => lesson.part === part.title)
              .map((lesson) => (
                <li key={lesson.slug}>
                  <Link
                    to={`/lessons/${lesson.slug}`}
                    className={styles.lessonLink}
                  >
                    <span className={styles.lessonNumber}>{lesson.number}</span>
                    <span>
                      <span className={styles.lessonTitle}>{lesson.title}</span>
                      <span className={styles.lessonSummary}>
                        {lesson.summary}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
