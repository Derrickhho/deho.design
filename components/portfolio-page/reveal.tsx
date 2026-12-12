"use client"

import { type ReactNode, useEffect, useRef, useState } from "react"
import styles from "./portfolio-page.module.css"

/**
 * Holds a slide visual's place in the article and mounts it once it scrolls into view, so its entrance
 * plays when the reader gets there rather than on page load.
 */
export function Reveal({ ratio, children }: { ratio: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el || shown) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setShown(true)
      },
      { threshold: 0.35 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [shown])

  return (
    <div ref={ref} className={styles.reveal} style={{ aspectRatio: ratio }}>
      <div className={styles.revealInner}>{shown && children}</div>
    </div>
  )
}
