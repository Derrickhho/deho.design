"use client"

import { useEffect, useState } from "react"

/**
 * A section, or with `depth: 1` a part of the section before it. `heading` is the heading's own text when the
 * contents show a shorter `title`.
 */
export type TocEntry = { id: string; title: string; depth?: number; heading?: string }

/**
 * Sections are discovered from `[data-toc-title]` inside `[data-view={view}]`, so adding a <Section>
 * is enough to list it. `current` is the last section whose top has passed 40% of the viewport, or -1
 * above the first. Pass `null` to pause tracking while no scrolling view is shown, and change
 * `refresh` when the view's content changes after mount.
 */
export function useSections(view: string | null, refresh?: unknown) {
  const [entries, setEntries] = useState<TocEntry[]>([])
  const [current, setCurrent] = useState(-1)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    if (!view) return
    const sections = Array.from(document.querySelectorAll<HTMLElement>(`[data-view="${view}"] [data-toc-title]`))
    setEntries(
      sections.map((el) => ({ id: el.id, title: el.dataset.tocTitle ?? "", depth: Number(el.dataset.tocDepth ?? 0) })),
    )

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
  }, [view, refresh])

  return { entries, current, progress }
}

export function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" })
  history.replaceState(null, "", `#${id}`)
}
