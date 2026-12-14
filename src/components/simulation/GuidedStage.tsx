import type { ReactNode } from "react";
import type { Tone } from "./useSimulation";
import styles from "./guided-stage.module.css";

type Reading = { label: string; value: string; tone?: Tone };

export function GuidedStage({
  request,
  response,
  readings,
  activity,
  children,
}: {
  request: string;
  response: string;
  readings: Reading[];
  activity: string;
  children: ReactNode;
}) {
  return (
    <div className={styles.diagram}>
      <div className={styles.header}>
        <div>
          Request<strong>{request}</strong>
        </div>
        <div>
          Response<strong>{response}</strong>
        </div>
      </div>
      {children}
      <div className={styles.readings}>
        {readings.map(({ label, value, tone }) => (
          <div key={label} data-tone={tone}>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <div className={styles.activity}>{activity}</div>
    </div>
  );
}

export function StepDetails({ rows }: { rows: [string, string][] }) {
  return (
    <dl className={styles.details}>
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
