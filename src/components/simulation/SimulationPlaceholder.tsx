import { Wide } from "@/components/shell/Wide";
import styles from "./simulation.module.css";

/** Stands in for a Simulation that has not been built yet. */
export function SimulationPlaceholder() {
  return (
    <Wide>
      <div className={`${styles.frame} ${styles.placeholder}`}>
        <span className={styles.badge}>Simulation</span>
        <p>This Simulation is coming soon.</p>
      </div>
    </Wide>
  );
}
