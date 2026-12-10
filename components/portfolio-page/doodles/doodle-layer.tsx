import type React from "react"
import { useId } from "react"
import styles from "./doodles.module.css"
import { bounds, pathLength, segmentLengths } from "./geometry"
import type { Doodle, Motion } from "./kit"

const COLOR = "#F2C94C"
/** Close to the average width of the hand-drawn brush; the fray widens it in places */
const BRUSH_WIDTH = 6.5

const DELAY = 0.15
/** Slide pixels per second, kept within a range so short doodles don't flash and long ones don't drag */
const SPEED = 450
const DURATION = [0.3, 0.8]
/** Flicked and stuttered lines take the same time however long they are */
const FIXED_DURATION: Partial<Record<Motion, number>> = { flick: 0.14, stutter: 0.4 }
const ANIMATION: Record<Motion, string> = {
  draw: "animate-doodle-draw",
  flick: "animate-doodle-flick",
  stutter: "animate-doodle-stutter",
}

/** When each line enters: lines run back to back, drawn ones sharing the doodle's duration by length. */
function timings({ lines, motion, delay = DELAY }: Doodle) {
  const motions = lines.map((_, i): Motion => (Array.isArray(motion) ? motion[i] : motion) ?? "draw")
  const lengths = lines.map(pathLength)
  const drawn = lengths.reduce((sum, length, i) => (motions[i] === "draw" ? sum + length : sum), 0)
  const pace = Math.min(DURATION[1], Math.max(DURATION[0], drawn / SPEED)) / drawn
  let start = delay
  return motions.map((motion, i) => {
    const timing = { motion, duration: FIXED_DURATION[motion] ?? lengths[i] * pace, delay: start }
    start += timing.duration
    return timing
  })
}

/** How far a stuttered line's dash is from done while it catches at its corner */
function catchOffset(d: string) {
  const lengths = segmentLengths(d)
  return 1 - lengths[0] / lengths.reduce((sum, length) => sum + length, 0)
}

/** Doodles over a 1920 × 1080 slide canvas. */
export function DoodleLayer({ doodles }: { doodles: Doodle[] }) {
  if (!doodles.length) return null
  return (
    <svg
      aria-hidden
      viewBox="0 0 1920 1080"
      overflow="visible"
      className="pointer-events-none absolute inset-0 size-full"
    >
      {doodles.map((doodle, i) => (
        <BrushStrokes key={i} doodle={doodle} />
      ))}
    </svg>
  )
}

function BrushStrokes({ doodle }: { doodle: Doodle }) {
  const id = useId().replace(/:/g, "")
  // Sized to the doodle in slide pixels: a box relative to a thin mark would clip its brush
  const box = bounds(doodle.lines)
  const margin = 24 + Math.max(box.w, box.h) * 0.15
  const region = { x: box.x - margin, y: box.y - margin, width: box.w + margin * 2, height: box.h + margin * 2 }
  return (
    <>
      <BrushFilter id={`${id}-boil`} region={region} boil />
      <BrushFilter id={`${id}-still`} region={region} />
      <g
        className={styles.brush}
        style={{ "--brush": `url(#${id}-boil)`, "--brush-still": `url(#${id}-still)` } as React.CSSProperties}
        fill="none"
        stroke={COLOR}
        strokeWidth={BRUSH_WIDTH}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {timings(doodle).map(({ motion, duration, delay }, i) => (
          <path
            key={i}
            d={doodle.lines[i]}
            pathLength={1}
            strokeDasharray="1 2"
            className={`${ANIMATION[motion]} motion-reduce:animate-none`}
            style={
              {
                "--doodle-duration": `${duration}s`,
                "--doodle-delay": `${delay}s`,
                "--doodle-catch": motion === "stutter" ? catchOffset(doodle.lines[i]) : undefined,
              } as React.CSSProperties
            }
          />
        ))}
      </g>
    </>
  )
}

/**
 * A slow wobble that bends the stroke, then a fine grain that frays its edges. With `boil`, the noise is
 * redrawn three times a step, about 8 frames a second; stepping, not easing, is what reads as hand-drawn.
 */
function BrushFilter({
  id,
  region,
  boil,
}: {
  id: string
  region: { x: number; y: number; width: number; height: number }
  boil?: boolean
}) {
  return (
    <filter id={id} filterUnits="userSpaceOnUse" {...region}>
      <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves={1} seed={1} result="wobble">
        {boil && <animate attributeName="seed" values="1;4;7" dur="0.375s" calcMode="discrete" repeatCount="indefinite" />}
      </feTurbulence>
      <feDisplacementMap in="SourceGraphic" in2="wobble" scale={3} xChannelSelector="R" yChannelSelector="G" result="bent" />
      <feTurbulence type="fractalNoise" baseFrequency="0.22" numOctaves={2} seed={2} result="grain">
        {boil && <animate attributeName="seed" values="2;5;8" dur="0.375s" calcMode="discrete" repeatCount="indefinite" />}
      </feTurbulence>
      <feDisplacementMap in="bent" in2="grain" scale={3} xChannelSelector="R" yChannelSelector="G" />
    </filter>
  )
}
