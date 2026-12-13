import type React from "react"
import { Placeholder } from "./article"
import styles from "./portfolio-page.module.css"

/*
 * Slide layouts for presentation mode. Each fills the 16:9 stage, and type is sized
 * in container units so a slide looks the same inline and fullscreen.
 */

function Label({ children }: { children: React.ReactNode }) {
  return <div className={styles.slideLabel}>{children}</div>
}

function Visual({ label, strong }: { label?: string; strong?: boolean }) {
  return (
    <div className={styles.slideVisual}>
      <Placeholder height="100%" label={label} strong={strong} />
    </div>
  )
}

export function TitleSlide({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle?: string }) {
  return (
    <div className={`${styles.slide} ${styles.slideSplit}`}>
      <div className={styles.slideColumn}>
        <Label>{eyebrow}</Label>
        <h2 className={styles.slideTitle}>{title}</h2>
        {subtitle && <p className={styles.slideSubtitle}>{subtitle}</p>}
      </div>
      <Visual label="Hero" />
    </div>
  )
}

/** One large sentence, sitting low on the slide. */
export function StatementSlide({ label, statement, quote }: { label: string; statement: string; quote?: boolean }) {
  return (
    <div className={styles.slide}>
      <Label>{label}</Label>
      <p className={`${styles.slideStatement} ${styles.slideStatementLarge}`}>
        {quote ? <>&ldquo;{statement}&rdquo;</> : statement}
      </p>
    </div>
  )
}

/** A statement on the left, a visual on the right. */
export function SplitSlide({ label, statement, body }: { label: string; statement: string; body?: string }) {
  return (
    <div className={`${styles.slide} ${styles.slideSplit}`}>
      <div className={styles.slideColumn}>
        <Label>{label}</Label>
        <p className={styles.slideStatement}>{statement}</p>
        {body && <p className={styles.slideBody}>{body}</p>}
      </div>
      <Visual />
    </div>
  )
}

/** A single visual taking most of the slide. */
export function VisualSlide({ label, caption }: { label: string; caption?: string }) {
  return (
    <div className={styles.slide}>
      <Label>{label}</Label>
      <Visual />
      {caption && <p className={styles.slideCaption}>{caption}</p>}
    </div>
  )
}

export function CompareSlide({ label, left = "Before", right = "After" }: { label: string; left?: string; right?: string }) {
  return (
    <div className={styles.slide}>
      <Label>{label}</Label>
      <div className={styles.slideCompare}>
        <div className={styles.slideCompareItem}>
          <Visual />
          <p className={styles.slideCaption}>{left}</p>
        </div>
        <div className={styles.slideCompareItem}>
          <Visual strong />
          <p className={styles.slideCaption}>{right}</p>
        </div>
      </div>
    </div>
  )
}

export function ListSlide({ label, items }: { label: string; items: string[] }) {
  return (
    <div className={styles.slide}>
      <Label>{label}</Label>
      <ol className={styles.slideList}>
        {items.map((item, i) => (
          <li key={item}>
            <span className={styles.slideListNumber}>{String(i + 1).padStart(2, "0")}</span>
            {item}
          </li>
        ))}
      </ol>
    </div>
  )
}

export function MetricsSlide({ label, metrics }: { label: string; metrics: { value: string; label: string }[] }) {
  return (
    <div className={styles.slide}>
      <Label>{label}</Label>
      <div className={styles.slideMetrics} style={{ gridTemplateColumns: `repeat(${metrics.length}, 1fr)` }}>
        {metrics.map((m) => (
          <div key={m.label}>
            <div className={styles.slideMetricValue}>{m.value}</div>
            <div className={styles.slideMetricLabel}>{m.label}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
