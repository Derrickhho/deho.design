"use client"

import styles from "./portfolio-page.module.css"
import { scrollToSection, useSections } from "./use-sections"

/** Author name with the case study's table of contents beneath it. */
export function LeftRail({ name, href }: { name: string; href: string }) {
  const { entries, current } = useSections()

  return (
    <nav className={styles.rail} aria-label="Contents">
      <a href={href} className={styles.railName}>
        {name}
      </a>
      <ol className={styles.railToc}>
        {entries.map((entry, i) => (
          <li key={entry.id}>
            <a
              href={`#${entry.id}`}
              className={`${styles.railTocItem} ${i === current ? styles.railTocItemActive : ""}`}
              aria-current={i === current ? "location" : undefined}
              onClick={(e) => {
                e.preventDefault()
                scrollToSection(entry.id)
                history.replaceState(null, "", `#${entry.id}`)
              }}
            >
              {entry.title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  )
}
