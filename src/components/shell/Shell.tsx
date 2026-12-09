"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { Sidebar } from "./Sidebar";
import styles from "./shell.module.css";

export function Shell({ children }: { children: React.ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  return (
    <div className={styles.shell}>
      <header className={styles.topbar}>
        <Link href="/" className={styles.brand}>
          Interview Boss
        </Link>
        <button
          type="button"
          className={styles.menuButton}
          aria-label="Open the Lesson list"
          aria-expanded={menuOpen}
          aria-controls="sidebar"
          onClick={() => setMenuOpen(true)}
        >
          <Icon name="menu" size={18} />
        </button>
      </header>

      <div
        className={styles.backdrop}
        data-open={menuOpen}
        onClick={() => setMenuOpen(false)}
        aria-hidden
      />

      <nav
        id="sidebar"
        className={styles.sidebar}
        data-open={menuOpen}
        aria-label="Lessons"
      >
        <div className={styles.sidebarHeader}>
          <Link
            href="/"
            className={styles.brand}
            onClick={() => setMenuOpen(false)}
          >
            Interview Boss
          </Link>
          <button
            type="button"
            className={styles.closeButton}
            aria-label="Close the Lesson list"
            onClick={() => setMenuOpen(false)}
          >
            <Icon name="close" size={18} />
          </button>
        </div>
        <Sidebar onNavigate={() => setMenuOpen(false)} />
      </nav>

      <main className={styles.main}>{children}</main>
    </div>
  );
}
