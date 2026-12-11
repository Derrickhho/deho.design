import type React from "react"
import { Placeholder } from "./article"
import { DoodleLayer } from "./doodles/doodle-layer"
import type { Doodle } from "./doodles/kit"
import styles from "./portfolio-page.module.css"

/*
 * Slide layouts for the overview deck. Each lays out on a 1920 × 1080 canvas, so positions and sizes are
 * the pixel values from the Figma frames; the canvas scales with the stage.
 */

export type Rect = { x: number; y: number; w: number; h: number }

function box({ x, y, w, h }: Rect, extra?: React.CSSProperties) {
  return { "--x": x, "--y": y, "--w": w, "--h": h, ...extra } as React.CSSProperties
}

/** Every layout's canvas, with any annotation doodles drawn over it. */
function Canvas({ annotations = [], children }: { annotations?: Doodle[]; children: React.ReactNode }) {
  return (
    <div className={styles.ov}>
      <div className={styles.ovCanvas}>
        {children}
        <DoodleLayer doodles={annotations} />
      </div>
    </div>
  )
}

function Photo({ rect, label, ghost }: { rect: Rect; label?: string; ghost?: boolean }) {
  return (
    <div className={`${styles.ovBox} ${styles.ovPhoto}`} style={box(rect, ghost ? { opacity: 0.1 } : undefined)}>
      <Placeholder height="100%" label={ghost ? undefined : label} />
    </div>
  )
}

/** Annotation doodles, drawn over any layout, in slide pixels. */
type Annotated = { annotations?: Doodle[] }

/** A big title at the left edge, with an optional dashed rule. Opens the deck and each part. */
export function TitleCardSlide({ title, rule, annotations }: { title: string; rule?: number } & Annotated) {
  return (
    <Canvas annotations={annotations}>
      {rule !== undefined && <div className={styles.ovRule} style={{ "--x": rule } as React.CSSProperties} />}
      <h2 className={styles.ovTitle}>{title}</h2>
    </Canvas>
  )
}

/** One photo, with the previous one faded behind it. */
export function PhotoSlide({
  photo,
  previous,
  label,
  annotations,
}: {
  photo: Rect
  previous?: Rect
  label?: string
} & Annotated) {
  return (
    <Canvas annotations={annotations}>
      {previous && <Photo rect={previous} ghost />}
      <Photo rect={photo} label={label} />
    </Canvas>
  )
}

function SideText({ title, body }: { title: string; body: string }) {
  return (
    <div className={styles.ovSideText}>
      <h2 className={styles.ovHeading}>{title}</h2>
      <p className={styles.ovBody}>{body}</p>
    </div>
  )
}

/** A company on the left; on the right, a tinted, hatched panel holding a product visual. */
export function CompanySlide({
  name,
  description,
  tint,
  visual = { x: 773, y: 167, w: 1014, h: 747 },
  label,
  annotations,
}: {
  name: string
  description: string
  tint: string
  visual?: Rect
  label?: string
} & Annotated) {
  return (
    <Canvas annotations={annotations}>
      <div className={styles.ovSide}>
        <SideText title={name} body={description} />
        <div className={styles.ovLogo}>
          <Placeholder height="100%" />
        </div>
      </div>
      <div className={styles.ovPanel} style={{ backgroundColor: tint }} />
      <Photo rect={visual} label={label} />
    </Canvas>
  )
}

export type Principle = {
  title: string
  /** A word or two for the contents */
  label: string
  icon: React.ReactNode
  illustration?: React.ReactNode
}

/** The principles as rows on the right. With `active`, that row opens to show its illustration. */
export function PrinciplesSlide({
  title,
  description,
  principles,
  active,
  annotations,
}: {
  title: string
  description: string
  principles: Principle[]
  active?: number
} & Annotated) {
  const expanded = active !== undefined
  return (
    <Canvas annotations={annotations}>
      <div className={styles.ovSide}>
        <SideText title={title} body={description} />
      </div>
      <div className={styles.ovRule} style={{ "--x": 640 } as React.CSSProperties} />
      <ol className={styles.ovRows}>
        {principles.map((p, i) => {
          const state = !expanded ? "" : i === active ? styles.ovRowActive : styles.ovRowMuted
          return (
            <li key={p.title} className={`${styles.ovRow} ${state}`}>
              <div className={styles.ovRowTitle}>
                <span className={styles.ovRowIcon}>{p.icon}</span>
                {p.title}
              </div>
              {i === active && (
                <div className={styles.ovIllustration}>
                  {p.illustration ?? <Placeholder height="100%" label="Illustration" />}
                </div>
              )}
            </li>
          )
        })}
      </ol>
    </Canvas>
  )
}
