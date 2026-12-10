"use client"

import { useEffect, useState } from "react"

export type TocEntry = { id: string; title: string }

/**
 * Sections are discovered from `[data-toc-title]`, so adding a <Section> is enough to list it.
 * `current` is the last section whose top has passed 40% of the viewport, or -1 above the first.
 * Tracking pauses while `enabled` is false, since hidden sections have no layout to measure.
 */
export function useSections(enabled = true) {
  const [entries, setEntries] = useState<TocEntry[]>([])
  const [current, setCurrent] = useState(-1)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    if (!enabled) return
    const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-toc-title]"))
    setEntries(sections.map((el) => ({ id: el.id, title: el.dataset.tocTitle ?? "" })))

    const update = () => {
      const line = window.innerHeight * 0.4
      let index = -1
      sections.forEach((el, i) => {
        if (el.getBoundingClientRect().top <= line) index = i
      })
      setCurrent(index)
      const max = document.documentElement.scrollHeight - window.innerHeight
      setProgress(max > 0 ? Math.min(1, window.scrollY / max) : 0)
    }

    update()
    window.addEventListener("scroll", update, { passive: true })
    window.addEventListener("resize", update)
    return () => {
      window.removeEventListener("scroll", update)
      window.removeEventListener("resize", update)
    }
  }, [enabled])

  return { entries, current, progress }
}

export function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" })
  history.replaceState(null, "", `#${id}`)
}
