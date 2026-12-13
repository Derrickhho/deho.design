"use client"

import { useEffect, useState } from "react"
import { Placeholder } from "./article"
import styles from "./portfolio-page.module.css"

const AUTO_ADVANCE_MS = 3500

/** A figure that walks through numbered stages. It advances on its own until a step is picked. */
export function SteppedFigure({
  steps,
  ratio = "16 / 9",
}: {
  steps: { label: string; caption: string }[]
  ratio?: string
}) {
  const [active, setActive] = useState(0)
  const [auto, setAuto] = useState(true)

  useEffect(() => {
    if (!auto) return
    const id = window.setInterval(() => setActive((i) => (i + 1) % steps.length), AUTO_ADVANCE_MS)
    return () => window.clearInterval(id)
  }, [auto, steps.length])

  return (
    <figure className={styles.figure}>
      <div key={active} className={styles.stepFrame}>
        <Placeholder ratio={ratio} label={`${active + 1}. ${steps[active].label}`} />
      </div>
      <div className={styles.steps} role="tablist">
        {steps.map((step, i) => (
          <button
            key={step.label}
            type="button"
            role="tab"
            aria-selected={i === active}
            className={`${styles.step} ${i === active ? styles.stepActive : ""}`}
            onClick={() => {
              setAuto(false)
              setActive(i)
            }}
          >
            <span className={styles.stepNumber}>{i + 1}</span>
            {step.label}
          </button>
        ))}
      </div>
      <figcaption className={`${styles.caption} ${styles.stepCaption}`} aria-live="polite">
        {steps[active].caption}
      </figcaption>
    </figure>
  )
}
