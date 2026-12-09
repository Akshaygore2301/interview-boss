import { Icon } from "@/components/Icon";
import styles from "./interview-corner.module.css";

export function InterviewCorner({ children }: { children: React.ReactNode }) {
  return (
    <section className={styles.corner} aria-labelledby="interview-corner">
      <h2 id="interview-corner" className={styles.heading}>
        Interview corner
      </h2>
      <p className={styles.hint}>
        Try answering out loud first, then open the model answer.
      </p>
      {children}
    </section>
  );
}

export function Question({
  q,
  children,
}: {
  q: string;
  children: React.ReactNode;
}) {
  return (
    <details className={styles.question}>
      <summary className={styles.summary}>
        <span>{q}</span>
        <Icon name="chevron-down" size={16} className={styles.chevron} />
      </summary>
      <div className={styles.answer}>{children}</div>
    </details>
  );
}

export function InThirtySeconds({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.thirty}>
      <p className={styles.thirtyLabel}>The whole Lesson in 30 seconds</p>
      {children}
    </div>
  );
}
