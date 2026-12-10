import type React from "react"
import { Placeholder } from "./article"
import styles from "./portfolio-page.module.css"

/*
 * Slide layouts for the overview deck. Each lays out on a 1920 × 1080 canvas, so positions and sizes are
 * the pixel values from the Figma frames; the canvas scales with the stage.
 */

export type Rect = { x: number; y: number; w: number; h: number }

/**
 * A hand-drawn mark from `public/portfolio/overview`, placed at its rendered size. With `boil`, its brush
 * edges jitter like a redrawn animation frame. With `draw`, the mark's centerline (in its own viewBox), it
 * draws itself in along that line when the slide loads.
 */
export type Doodle = Rect & { src: string; rotate?: number; boil?: boolean; draw?: string }

function box({ x, y, w, h }: Rect, extra?: React.CSSProperties) {
  return { "--x": x, "--y": y, "--w": w, "--h": h, ...extra } as React.CSSProperties
}

function Canvas({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.ov}>
      <div className={styles.ovCanvas}>{children}</div>
    </div>
  )
}

function DoodleMark({ doodle }: { doodle: Doodle }) {
  const style = box(doodle, doodle.rotate ? { transform: `rotate(${doodle.rotate}deg)` } : undefined)
  if (!doodle.boil && !doodle.draw) {
    return <img src={doodle.src} alt="" aria-hidden className={styles.ovBox} style={style} />
  }
  // Drawn inline so filters and masks work everywhere; Safari is unreliable with SVG filters on <img>.
  // Each doodle file is one path with the id "mark", and its viewBox is the doodle's size.
  const maskId = doodle.draw ? `doodle-draw-${doodle.src.replace(/\W/g, "-")}` : undefined
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${doodle.w} ${doodle.h}`}
      overflow="visible"
      className={`${styles.ovBox} ${styles.ovDoodle}`}
      style={style}
    >
      {doodle.boil && <BoilFilter />}
      {doodle.draw && (
        <mask id={maskId} maskUnits="userSpaceOnUse" x={-10} y={-10} width={doodle.w + 20} height={doodle.h + 20}>
          {/*
           * Wider than the 10px brush plus its jitter, with round caps to uncover the brush's ends. The dash
           * starts just past the line's start so its cap stays hidden until the draw begins.
           */}
          <path
            d={doodle.draw}
            pathLength={1}
            fill="none"
            stroke="white"
            strokeWidth={18}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="1 2"
            className="animate-doodle-draw motion-reduce:animate-none"
          />
        </mask>
      )}
      <use
        href={`${doodle.src}#mark`}
        className={doodle.boil ? styles.ovBoil : undefined}
        mask={maskId && `url(#${maskId})`}
      />
    </svg>
  )
}

/**
 * Nudges edges by a few units of noise and swaps the noise three times a step, about 8 frames a second.
 * Stepping, not easing, is what makes it read as hand-drawn. Every boiling doodle defines the same filter
 * under the same id, so duplicates are harmless.
 */
function BoilFilter() {
  return (
    <filter id="doodle-boil" x="-20%" y="-20%" width="140%" height="140%">
      <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves={1} seed={1} result="noise">
        <animate attributeName="seed" values="1;4;7" dur="0.375s" calcMode="discrete" repeatCount="indefinite" />
      </feTurbulence>
      <feDisplacementMap in="SourceGraphic" in2="noise" scale={3} xChannelSelector="R" yChannelSelector="G" />
    </filter>
  )
}

function Photo({ rect, label, ghost }: { rect: Rect; label?: string; ghost?: boolean }) {
  return (
    <div className={`${styles.ovBox} ${styles.ovPhoto}`} style={box(rect, ghost ? { opacity: 0.1 } : undefined)}>
      <Placeholder height="100%" label={ghost ? undefined : label} />
    </div>
  )
}

/** A big title at the left edge, with a doodle and an optional dashed rule. Opens the deck and each part. */
export function TitleCardSlide({ title, doodle, rule }: { title: string; doodle: Doodle; rule?: number }) {
  return (
    <Canvas>
      {rule !== undefined && <div className={styles.ovRule} style={{ "--x": rule } as React.CSSProperties} />}
      <h2 className={styles.ovTitle}>{title}</h2>
      <DoodleMark doodle={doodle} />
    </Canvas>
  )
}

/** One photo, with the previous one faded behind it, and a doodle drawn on top. */
export function PhotoSlide({
  photo,
  previous,
  label,
  doodle,
}: {
  photo: Rect
  previous?: Rect
  label?: string
  doodle?: Doodle
}) {
  return (
    <Canvas>
      {previous && <Photo rect={previous} ghost />}
      <Photo rect={photo} label={label} />
      {doodle && <DoodleMark doodle={doodle} />}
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
}: {
  name: string
  description: string
  tint: string
  visual?: Rect
  label?: string
}) {
  return (
    <Canvas>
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

export type Principle = { title: string; icon: React.ReactNode; illustration?: React.ReactNode }

/** The principles as rows on the right. With `active`, that row opens to show its illustration. */
export function PrinciplesSlide({
  title,
  description,
  principles,
  active,
}: {
  title: string
  description: string
  principles: Principle[]
  active?: number
}) {
  const expanded = active !== undefined
  return (
    <Canvas>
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
