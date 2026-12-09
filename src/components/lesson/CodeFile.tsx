import styles from "./code.module.css";

/** Labels the code block inside it with a file name. */
export function CodeFile({
  name,
  children,
}: {
  name: string;
  children: React.ReactNode;
}) {
  return (
    <figure className={styles.file}>
      <figcaption className={styles.name}>{name}</figcaption>
      {children}
    </figure>
  );
}
