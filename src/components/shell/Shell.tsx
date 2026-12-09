"use client";

import Link from "next/link";
import { useRef } from "react";
import { Icon } from "@/components/Icon";
import { Sidebar } from "./Sidebar";
import styles from "./shell.module.css";

export function Shell({ children }: { children: React.ReactNode }) {
  const curriculum = useRef<HTMLDialogElement>(null);

  function closeCurriculum() {
    curriculum.current?.close();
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
            onClick={() => curriculum.current?.showModal()}
          >
            <Icon name="menu" size={16} />
            Curriculum
          </button>
        </div>
      </header>

      <dialog
        ref={curriculum}
        id="curriculum"
        className={styles.drawer}
        aria-labelledby="curriculum-title"
        onClick={(event) => {
          if (event.target === event.currentTarget) closeCurriculum();
        }}
      >
        <nav className={styles.sidebar} aria-label="Lessons">
          <div className={styles.sidebarHeader}>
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
          <Sidebar onNavigate={closeCurriculum} />
        </nav>
      </dialog>

      <main>{children}</main>
    </div>
  );
}
