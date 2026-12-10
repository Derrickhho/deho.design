import type React from "react"
import { Placeholder } from "./article"
import { pathLength } from "./path-length"
import styles from "./portfolio-page.module.css"

/*
 * Slide layouts for the overview deck. Each lays out on a 1920 × 1080 canvas, so positions and sizes are
 * the pixel values from the Figma frames; the canvas scales with the stage.
 */

export type Rect = { x: number; y: number; w: number; h: number }

/**
 * How a doodle enters. A line draws along its centerline at an even pace, so longer lines take longer; a
 * circle draws in one gesture of fixed length; an arrow draws its shaft, then its head; a pop springs up from
 * its center. Every typed doodle also boils, its brush edges jittering like redrawn animation frames.
 */
export type DoodleType = "line" | "circle" | "arrow" | "pop"

/**
 * A hand-drawn mark from `public/portfolio/overview`: one filled path with the id "mark", in a viewBox the
 * mark's size in slide pixels. Drawn types carry their centerlines in that viewBox, in drawing order (an
 * arrow's shaft first). Without a type, the mark sits still.
 */
export type DoodleArt = { w: number; h: number; type?: DoodleType; strokes?: string[] }

/** A doodle placed on a slide. `delay` is when its entrance starts, in seconds after the slide loads. */
export type Doodle = DoodleArt & { src: string; x: number; y: number; rotate?: number; delay?: number }

const DOODLE_DELAY = 0.15
/** Slide pixels per second for lines, kept within a range so short marks don't flash and long ones don't drag */
const LINE_SPEED = 450
const LINE_DURATION = [0.3, 0.8]
const CIRCLE_DURATION = 0.55
const ARROW_SHAFT_DURATION = [0.25, 0.6]
const ARROW_HEAD_DURATION = 0.15

const clamp = (value: number, [min, max]: number[]) => Math.min(max, Math.max(min, value))

/** When each centerline draws: strokes run back to back, sharing their type's duration by length. */
function strokeTimings({ type, strokes = [], delay = DOODLE_DELAY }: Doodle) {
  const lengths = strokes.map(pathLength)
  const total = lengths.reduce((sum, length) => sum + length, 0)
  const durations =
    type === "arrow"
      ? lengths.map((length, i) => (i === 0 ? clamp(length / LINE_SPEED, ARROW_SHAFT_DURATION) : ARROW_HEAD_DURATION))
      : lengths.map(
          (length) => ((type === "circle" ? CIRCLE_DURATION : clamp(total / LINE_SPEED, LINE_DURATION)) * length) / total,
        )
  let start = delay
  return strokes.map((d, i) => {
    const timing = { d, duration: durations[i], delay: start }
    start += durations[i]
    return timing
  })
}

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
  const style = box(
    { x: doodle.x, y: doodle.y, w: doodle.w, h: doodle.h },
    doodle.rotate ? { transform: `rotate(${doodle.rotate}deg)` } : undefined,
  )
  if (!doodle.type) {
    return <img src={doodle.src} alt="" aria-hidden className={styles.ovBox} style={style} />
  }
  // Drawn inline so filters and masks work everywhere; Safari is unreliable with SVG filters on <img>.
  const drawn = doodle.type !== "pop" && !!doodle.strokes?.length
  const maskId = drawn ? `doodle-draw-${doodle.src.replace(/\W/g, "-")}` : undefined
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${doodle.w} ${doodle.h}`}
      overflow="visible"
      className={`${styles.ovBox} ${styles.ovDoodle}`}
      style={style}
    >
      <BoilFilter />
      {drawn && (
        <mask id={maskId} maskUnits="userSpaceOnUse" x={-10} y={-10} width={doodle.w + 20} height={doodle.h + 20}>
          {/*
           * Wider than the 10px brush plus its jitter, with round caps to uncover the brush's ends. Each dash
           * starts just past its line's start so the cap stays hidden until that stroke begins.
           */}
          {strokeTimings(doodle).map(({ d, duration, delay }, i) => (
            <path
              key={i}
              d={d}
              pathLength={1}
              fill="none"
              stroke="white"
              strokeWidth={18}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="1 2"
              className="animate-doodle-draw motion-reduce:animate-none"
              style={{ "--doodle-duration": `${duration}s`, "--doodle-delay": `${delay}s` } as React.CSSProperties}
            />
          ))}
        </mask>
      )}
      <g
        className={
          doodle.type === "pop"
            ? "origin-center animate-doodle-pop [transform-box:fill-box] motion-reduce:animate-none"
            : undefined
        }
        style={{ "--doodle-delay": `${doodle.delay ?? DOODLE_DELAY}s` } as React.CSSProperties}
      >
        <use href={`${doodle.src}#mark`} className={styles.ovBoil} mask={maskId && `url(#${maskId})`} />
      </g>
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
