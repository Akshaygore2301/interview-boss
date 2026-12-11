"use client";

import styles from "./simulation.module.css";

type Option<T> = { value: T; label: string };

/**
 * A small segmented control, for modes like "HTTP/1.1 or HTTP/2" or speed.
 * Pass `value={null}` when no option applies to the current scenario.
 */
export function OptionGroup<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T | null;
  options: Option<T>[];
  onChange: (value: T) => void;
}) {
  return (
    <div className={styles.optionGroup} role="group" aria-label={label}>
      <span className={styles.optionLabel}>{label}</span>
      <div className={styles.segments}>
        {options.map((option) => (
          <button
            key={String(option.value)}
            type="button"
            className={styles.segment}
            aria-pressed={option.value === value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** A toggle that switches the Simulation into a broken scenario. */
export function BreakItButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className={styles.breakItButton}
      aria-pressed={active}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
