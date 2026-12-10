"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { lessons, parts } from "@/curriculum";
import styles from "./shell.module.css";

export function CurriculumList({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname();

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
                      href={href}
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
