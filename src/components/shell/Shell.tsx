"use client";

import Link from "next/link";
import { useRef } from "react";
import { Icon } from "@/components/Icon";
import { CurriculumList } from "./CurriculumList";
import styles from "./shell.module.css";

export function Shell({ children }: { children: React.ReactNode }) {
  const curriculumDialog = useRef<HTMLDialogElement>(null);

  function closeCurriculum() {
    curriculumDialog.current?.close();
  }

  return (
    <div className={styles.shell}>
      <header className={styles.topbar}>
        <div className={styles.topbarInner}>
          <Link href="/" className={styles.brand}>
            Interview Boss
          </Link>
          <button
            type="button"
            className={styles.menuButton}
            aria-haspopup="dialog"
            aria-controls="curriculum"
            onClick={() => curriculumDialog.current?.showModal()}
          >
            <Icon name="menu" size={16} />
            Curriculum
          </button>
        </div>
      </header>

      <dialog
        ref={curriculumDialog}
        id="curriculum"
        className={styles.drawer}
        aria-labelledby="curriculum-title"
        onClick={(event) => {
          // The nav fills the dialog, so only backdrop clicks reach it.
          if (event.target === event.currentTarget) closeCurriculum();
        }}
      >
        <nav className={styles.drawerNav} aria-label="Lessons">
          <div className={styles.drawerHeader}>
            <h2 id="curriculum-title">Curriculum</h2>
            <button
              type="button"
              className={styles.closeButton}
              aria-label="Close curriculum"
              onClick={closeCurriculum}
            >
              <Icon name="close" size={18} />
            </button>
          </div>
          <CurriculumList onNavigate={closeCurriculum} />
        </nav>
      </dialog>

      <main>{children}</main>
    </div>
  );
}
