import { JetBrains_Mono } from "next/font/google"
import { activeRing, cursor, cursorFill, grabbedHandle, handle, hoverRing, icons, selection, sparkle } from "./craft-paths"
import styles from "./craft.module.css"

const mono = JetBrains_Mono({ subsets: ["latin"], weight: "700" })

const GREEN_LIGHT = "#6FCF97"
const GREEN = "#27AE60"
const GREEN_DARK = "#219653"
const YELLOW = "#F2C94C"

const swatches = [
  { x: 226, w: 52, opacity: 1 },
  { x: 300, w: 51, opacity: 0.4 },
  { x: 373, w: 52, opacity: 0.2 },
  { x: 447, w: 51, opacity: 0.1 },
  { x: 520, w: 52, opacity: 0.1 },
]

const type = [
  { x: 683, size: 40, text: "Aa" },
  { x: 750.5, size: 24, text: "Aa" },
  { x: 804, size: 16, text: "aa" },
]

const buttons = [
  { x: 223, fill: GREEN_LIGHT, label: "default" },
  { x: 438.9, fill: GREEN, label: "hover" },
  { x: 654.8, fill: GREEN_DARK, label: "active" },
]

/**
 * "Craft and attention to details": a component set (color swatches, a type scale, a button's three states
 * and a toolbar) selected with hand-drawn handles, one of them grabbed by the cursor. Drawn on the
 * 1136 × 484 frame from Figma; it scales to whatever box it's given.
 */
export function CraftIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1136 484"
      className={className}
      role="img"
      aria-label="A component set of color swatches, a type scale and button states, selected and resized with the cursor"
    >
      <defs>
        <path id="craft-handle" d={handle} fill={YELLOW} />
      </defs>
      <rect width="1136" height="484" rx="8" fill="#F3F3F3" />

      <rect x="204" y="75" width="390" height="108" rx="16" fill="white" />
      {swatches.map((s) => (
        <rect key={s.x} x={s.x} y="103" width={s.w} height="52" rx="12" fill={GREEN_LIGHT} opacity={s.opacity} />
      ))}

      <rect x="609" y="75" width="256" height="108" rx="16" fill="white" />
      <g fontFamily={mono.style.fontFamily} fontWeight="700" textAnchor="middle" fill={GREEN_DARK}>
        {type.map((t) => (
          <text key={t.size} x={t.x} y="142" fontSize={t.size}>
            {t.text}
          </text>
        ))}
      </g>

      <rect x="204" y="200" width="661" height="116" rx="16" fill="white" />
      {buttons.map((b) => (
        <g key={b.label}>
          <rect x={b.x} y="221" width="191.2" height="74" rx="12" fill={b.fill} />
          <text
            x={b.x + 95.6}
            y="267"
            fontFamily={mono.style.fontFamily}
            fontWeight="700"
            fontSize="24"
            textAnchor="middle"
            fill="white"
            opacity="0.4"
          >
            {b.label}
          </text>
        </g>
      ))}
      <path d={hoverRing} fill={GREEN_LIGHT} />
      <path d={activeRing} fill={GREEN} />

      <g opacity="0.4">
        <rect x="204" y="356" width="661" height="79" rx="16" fill="white" />
        {Object.entries(icons).map(([name, d]) => (
          <path key={name} d={d} fill={GREEN} />
        ))}
      </g>

      <path d={selection} fill={YELLOW} opacity="0.2" />
      {[
        [0, 0],
        [724, 0],
        [0, 285],
      ].map(([dx, dy]) => (
        <g key={`${dx},${dy}`} transform={`translate(${dx} ${dy})`}>
          <circle cx="173" cy="50" r="9" fill="white" />
          <use href="#craft-handle" />
        </g>
      ))}
      <circle cx="895" cy="335" r="13" fill={YELLOW} />
      <path d={grabbedHandle} fill={YELLOW} />
      <path d={cursorFill} fill="white" />
      <path d={cursor} fill={YELLOW} />
      <path d={sparkle} fill={YELLOW} className={styles.sparkle} />
    </svg>
  )
}
