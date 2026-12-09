import { Icon } from "@/components/Icon";
import styles from "./go-deeper.module.css";

export function GoDeeper({ children }: { children: React.ReactNode }) {
  return (
    <section className={styles.section} aria-labelledby="go-deeper">
      <h2 id="go-deeper" className={styles.heading}>
        Go deeper
      </h2>
      <ul className={styles.list}>{children}</ul>
    </section>
  );
}

type ResourceProps = {
  href: string;
  kind: "video" | "article";
  /** Who made it, e.g. "ByteByteGo on YouTube". */
  source: string;
  /** Watch or reading time, e.g. "12 min". */
  length: string;
  children: React.ReactNode;
};

export function Resource({
  href,
  kind,
  source,
  length,
  children,
}: ResourceProps) {
  return (
    <li>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={styles.link}
      >
        <Icon
          name={kind === "video" ? "video" : "article"}
          size={16}
          className={styles.kind}
          label={kind === "video" ? "Video" : "Article"}
        />
        <span className={styles.text}>
          <span className={styles.title}>{children}</span>
          <span className={styles.meta}>
            {source} · {length}
          </span>
        </span>
        <Icon name="arrow-up-right" size={14} className={styles.external} />
      </a>
    </li>
  );
}
