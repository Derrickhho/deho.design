"use client"

import { useEffect, useState } from "react"
import styles from "./portfolio-page.module.css"

/** Author name at the top of the page; it gives way to a back chevron once the reader scrolls. */
export function LeftRail({ name, href }: { name: string; href: string }) {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 40)
    update()
    window.addEventListener("scroll", update, { passive: true })
    return () => window.removeEventListener("scroll", update)
  }, [])

  return (
    <nav className={styles.rail} aria-label="Site">
      <a href={href} className={`${styles.railName} ${scrolled ? styles.railHidden : ""}`} tabIndex={scrolled ? -1 : 0}>
        {name}
      </a>
      <a
        href={href}
        className={`${styles.railBack} ${scrolled ? "" : styles.railHidden}`}
        aria-label={`Back to ${name}`}
        tabIndex={scrolled ? 0 : -1}
      >
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M10 3.5 5.5 8l4.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </a>
    </nav>
  )
}
