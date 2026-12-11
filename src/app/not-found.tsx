import { Link } from "react-router";
import styles from "./home.module.css";

export default function NotFound() {
  return (
    <div className={styles.home}>
      <title>Page not found · Interview Boss</title>
      <header className={styles.intro}>
        <h1 className={styles.title}>Page not found</h1>
        <p className={styles.lead}>
          This page does not exist. <Link to="/">See every Lesson</Link>.
        </p>
      </header>
    </div>
  );
}
