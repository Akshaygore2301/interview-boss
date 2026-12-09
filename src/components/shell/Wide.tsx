import styles from "./lesson-frame.module.css";

/** Breaks out of the reading column to the wider Simulation width. */
export function Wide({ children }: { children: React.ReactNode }) {
  return <div className={styles.wide}>{children}</div>;
}
